import { InvertedIndex } from "./indexer";
import { Ranker } from "./ranker";
import { Crawler } from "./crawler";
import { Storage } from "./db";
import { DocumentData, SearchResponse, ParsedQuery } from "./types";
import { Tokenizer } from "./tokenizer";
import { INITIAL_DOCUMENTS } from "./seed-data";

export class SearchEngine {
  private index = new InvertedIndex();
  private ranker = new Ranker();
  private storage: Storage;

  constructor(dbPath?: string) {
    this.storage = new Storage(dbPath);
    this.initDatabaseAndIndex();
  }

  private initDatabaseAndIndex(): void {
    // 1. If database is completely empty, populate initial documents into SQLite
    if (this.storage.getCount() === 0) {
      this.storage.saveDocuments(INITIAL_DOCUMENTS);
    }

    // 2. Load all documents from SQLite into inverted index
    const storedDocs = this.storage.getAllDocuments();
    for (const doc of storedDocs) {
      this.index.addDocument(doc);
    }

    // 3. Compute PageRank
    this.ranker.computePageRank(this.index);
  }

  /**
   * Parses raw query string into terms, phrases, exclusions, and filters
   */
  parseQuery(rawQuery: string): ParsedQuery {
    let text = rawQuery.trim();
    let siteFilter: string | undefined;

    // 1. Extract site: filter (e.g. site:wikipedia.org)
    const siteMatch = text.match(/\bsite:([^\s]+)/i);
    if (siteMatch) {
      siteFilter = siteMatch[1].toLowerCase();
      text = text.replace(siteMatch[0], " ").trim();
    }

    // 2. Extract exact phrases in quotes (e.g. "search engine")
    const phrases: string[][] = [];
    const phraseRegex = /"([^"]+)"/g;
    let pMatch: RegExpExecArray | null;
    while ((pMatch = phraseRegex.exec(text)) !== null) {
      const phraseTokens = Tokenizer.tokenizeWithPositions(pMatch[1], false).map(t => t.term);
      if (phraseTokens.length > 0) {
        phrases.push(phraseTokens);
      }
    }
    text = text.replace(phraseRegex, " ").trim();

    // 3. Extract exclusions (e.g. -python)
    const excludeTerms: string[] = [];
    const excludeRegex = /(?:^|\s)-([a-zA-Z0-9_\u4e00-\u9fa5]+)/g;
    let exMatch: RegExpExecArray | null;
    while ((exMatch = excludeRegex.exec(text)) !== null) {
      excludeTerms.push(exMatch[1].toLowerCase());
    }
    text = text.replace(excludeRegex, " ").trim();

    // 4. Remaining standard terms
    const terms = Tokenizer.tokenizeWithPositions(text, true).map(t => t.term);

    return { terms, phrases, excludeTerms, siteFilter };
  }

  /**
   * Executes search query with ranking and pagination
   */
  search(rawQuery: string, page = 1, pageSize = 10, category?: string): SearchResponse {
    const startTime = performance.now();
    const parsed = this.parseQuery(rawQuery);

    const allSearchTerms = [...parsed.terms];
    for (const phrase of parsed.phrases) {
      for (const t of phrase) {
        if (!allSearchTerms.includes(t)) {
          allSearchTerms.push(t);
        }
      }
    }

    let candidateDocIds = new Set<number>();

    if (allSearchTerms.length === 0 && parsed.phrases.length === 0) {
      // Empty query: return all documents
      for (const doc of this.index.getAllDocuments()) {
        candidateDocIds.add(doc.id);
      }
    } else {
      // Find union of candidate documents matching search terms
      for (const term of allSearchTerms) {
        const postings = this.index.getPostings(term);
        if (postings) {
          for (const docId of postings.keys()) {
            candidateDocIds.add(docId);
          }
        }
      }
    }

    // Filter 1: Exact phrase constraint
    if (parsed.phrases.length > 0) {
      candidateDocIds = new Set(
        Array.from(candidateDocIds).filter(docId => {
          return parsed.phrases.every(p => this.index.matchesPhrase(docId, p));
        })
      );
    }

    // Filter 2: Negative/exclusion terms
    if (parsed.excludeTerms.length > 0) {
      candidateDocIds = new Set(
        Array.from(candidateDocIds).filter(docId => {
          const doc = this.index.getDocument(docId);
          if (!doc) return false;
          const full = `${doc.title} ${doc.content}`.toLowerCase();
          return !parsed.excludeTerms.some(ex => full.includes(ex));
        })
      );
    }

    // Filter 3: Site filter
    if (parsed.siteFilter) {
      const sf = parsed.siteFilter;
      candidateDocIds = new Set(
        Array.from(candidateDocIds).filter(docId => {
          const doc = this.index.getDocument(docId);
          return doc ? doc.url.toLowerCase().includes(sf) : false;
        })
      );
    }

    // Filter 4: Category filter (tabs)
    if (category && category !== "all") {
      candidateDocIds = new Set(
        Array.from(candidateDocIds).filter(docId => {
          const doc = this.index.getDocument(docId);
          return doc && doc.category ? doc.category.toLowerCase().includes(category.toLowerCase()) : true;
        })
      );
    }

    // Score and Rank
    const rankedResults = this.ranker.rank(this.index, allSearchTerms, candidateDocIds);

    // Pagination
    const total = rankedResults.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.max(1, Math.min(page, totalPages));
    const startIndex = (currentPage - 1) * pageSize;
    const paginatedResults = rankedResults.slice(startIndex, startIndex + pageSize);

    const elapsedSeconds = Math.round((performance.now() - startTime) * 10) / 10000;

    return {
      query: rawQuery,
      total,
      time: elapsedSeconds,
      page: currentPage,
      pageSize,
      totalPages,
      results: paginatedResults
    };
  }

  getSuggestions(prefix: string, limit = 8): string[] {
    return this.index.getSuggestions(prefix, limit);
  }

  /**
   * Adds or updates a document, persisting it to SQLite
   */
  addDocument(doc: DocumentData): DocumentData {
    const savedId = this.storage.saveDocument(doc);
    const persistedDoc: DocumentData = { ...doc, id: savedId };
    this.index.addDocument(persistedDoc);
    this.ranker.computePageRank(this.index);
    return persistedDoc;
  }

  /**
   * Crawls target website, saves discovered pages into SQLite, and updates the index
   */
  async crawlAndIndex(url: string, maxPages = 5, maxDepth = 2): Promise<DocumentData[]> {
    const rawCrawledDocs = await Crawler.crawlSite(url, maxPages, maxDepth);
    const savedDocs = this.storage.saveDocuments(rawCrawledDocs);
    for (const doc of savedDocs) {
      this.index.addDocument(doc);
    }
    this.ranker.computePageRank(this.index);
    return savedDocs;
  }

  getStats(): { totalDocs: number; avgDocLength: number } {
    return {
      totalDocs: this.index.totalDocs,
      avgDocLength: Math.round(this.index.avgDocLength)
    };
  }
}
