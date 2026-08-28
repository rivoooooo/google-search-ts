import { InvertedIndex } from "./indexer";
import { DocumentData, SearchResult } from "./types";
import { Tokenizer } from "./tokenizer";

export class Ranker {
  private k1 = 1.5;
  private b = 0.75;
  private pageRankMap: Map<number, number> = new Map();

  /**
   * Computes PageRank across the entire document graph
   */
  computePageRank(index: InvertedIndex, damping = 0.85, maxIter = 30): void {
    const docs = index.getAllDocuments();
    const N = docs.length;
    if (N === 0) return;

    // Create lookup by URL and docId
    const urlToId = new Map<string, number>();
    for (const doc of docs) {
      urlToId.set(doc.url, doc.id);
      urlToId.set(String(doc.id), doc.id);
    }

    // Build directed graph: outgoing edges (docId -> Set of target docIds)
    const outEdges = new Map<number, Set<number>>();
    for (const doc of docs) {
      const targets = new Set<number>();
      for (const link of doc.links) {
        const targetId = urlToId.get(link);
        if (targetId !== undefined && targetId !== doc.id) {
          targets.add(targetId);
        }
      }
      outEdges.set(doc.id, targets);
    }

    // Initialize initial PR vector evenly
    let pr = new Map<number, number>();
    for (const doc of docs) {
      pr.set(doc.id, 1.0 / N);
    }

    // Iterative power calculation
    for (let iter = 0; iter < maxIter; iter++) {
      const nextPr = new Map<number, number>();
      let sinkPrSum = 0;

      for (const doc of docs) {
        const targets = outEdges.get(doc.id);
        if (!targets || targets.size === 0) {
          sinkPrSum += pr.get(doc.id) ?? 0;
        }
      }

      for (const doc of docs) {
        let incomingPrSum = 0;

        for (const [srcId, targets] of outEdges.entries()) {
          if (targets.has(doc.id)) {
            const srcPr = pr.get(srcId) ?? 0;
            incomingPrSum += srcPr / targets.size;
          }
        }

        // Standard PageRank formula with sink redistribution
        const basePr = (1 - damping) / N + (damping * sinkPrSum) / N;
        const newScore = basePr + damping * incomingPrSum;
        nextPr.set(doc.id, newScore);
      }

      pr = nextPr;
    }

    // Normalize PageRank scores for balanced combination
    let maxPr = 0;
    for (const score of pr.values()) {
      if (score > maxPr) maxPr = score;
    }

    this.pageRankMap.clear();
    for (const [docId, score] of pr.entries()) {
      this.pageRankMap.set(docId, maxPr > 0 ? score / maxPr : 1);
    }
  }

  getPageRank(docId: number): number {
    return this.pageRankMap.get(docId) ?? 0.1;
  }

  /**
   * Scores matching documents using BM25, PageRank, and Title boosts
   */
  rank(
    index: InvertedIndex,
    queryTerms: string[],
    candidateDocIds: Set<number>
  ): SearchResult[] {
    const N = index.totalDocs;
    const avgdl = index.avgDocLength;
    const results: SearchResult[] = [];

    for (const docId of candidateDocIds) {
      const doc = index.getDocument(docId);
      if (!doc) continue;

      const docLen = index.getDocLength(docId);
      let bm25 = 0;
      let titleMatches = 0;

      const titleLower = doc.title.toLowerCase();

      for (const term of queryTerms) {
        const postings = index.getPostings(term);
        if (!postings) continue;

        const df = postings.size;
        const posting = postings.get(docId);
        const tf = posting ? posting.termFrequency : 0;

        if (titleLower.includes(term.toLowerCase())) {
          titleMatches++;
        }

        // BM25 calculation
        const idf = Math.log((N - df + 0.5) / (df + 0.5) + 1.0);
        const numerator = tf * (this.k1 + 1);
        const denominator = tf + this.k1 * (1 - this.b + this.b * (docLen / avgdl));
        bm25 += idf * (numerator / denominator);
      }

      const pr = this.getPageRank(docId);
      const titleBoost = titleMatches * 1.5;

      // Composite hybrid ranking score
      const finalScore = bm25 * 0.7 + pr * 3.0 + titleBoost;

      const snippet = this.generateSnippet(doc.content, queryTerms);

      results.push({
        id: doc.id,
        url: doc.url,
        title: doc.title,
        snippet,
        score: Math.round(finalScore * 1000) / 1000,
        bm25Score: Math.round(bm25 * 1000) / 1000,
        pageRank: Math.round(pr * 1000) / 1000,
        category: doc.category,
        favicon: doc.favicon
      });
    }

    // Sort by composite score descending
    results.sort((a, b) => b.score - a.score);
    return results;
  }

  /**
   * Generates a context-aware snippet with query term highlighting
   */
  private generateSnippet(content: string, queryTerms: string[], maxLen = 170): string {
    if (!content) return "";
    const cleanContent = content.replace(/\s+/g, " ").trim();
    if (queryTerms.length === 0) {
      return cleanContent.slice(0, maxLen) + (cleanContent.length > maxLen ? "..." : "");
    }

    const pattern = new RegExp(`(${queryTerms.map(t => escapeRegExp(t)).join("|")})`, "gi");
    const match = pattern.exec(cleanContent);

    let start = 0;
    if (match) {
      start = Math.max(0, match.index - 45);
    }

    let snippet = cleanContent.slice(start, start + maxLen);
    if (start > 0) snippet = "..." + snippet;
    if (start + maxLen < cleanContent.length) snippet = snippet + "...";

    // Wrap query matches in bold tag
    return snippet.replace(pattern, "<b>$1</b>");
  }
}

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
