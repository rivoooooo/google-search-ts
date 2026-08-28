import { DocumentData, Posting } from "./types";
import { Tokenizer } from "./tokenizer";
import { Trie } from "./trie";

export class InvertedIndex {
  // term -> (docId -> Posting)
  private index: Map<string, Map<number, Posting>> = new Map();
  private documents: Map<number, DocumentData> = new Map();
  private docLengths: Map<number, number> = new Map();
  private trie = new Trie();
  private totalLengthSum = 0;

  get totalDocs(): number {
    return this.documents.size;
  }

  get avgDocLength(): number {
    return this.totalDocs > 0 ? this.totalLengthSum / this.totalDocs : 0;
  }

  getDocument(docId: number): DocumentData | undefined {
    return this.documents.get(docId);
  }

  getAllDocuments(): DocumentData[] {
    return Array.from(this.documents.values());
  }

  getDocLength(docId: number): number {
    return this.docLengths.get(docId) ?? this.avgDocLength;
  }

  getPostings(term: string): Map<number, Posting> | undefined {
    return this.index.get(term.toLowerCase());
  }

  getDocumentFrequency(term: string): number {
    const postings = this.index.get(term.toLowerCase());
    return postings ? postings.size : 0;
  }

  getSuggestions(prefix: string, limit = 8): string[] {
    return this.trie.suggest(prefix, limit);
  }

  /**
   * Adds or updates a document in the index
   */
  addDocument(doc: DocumentData): void {
    if (this.documents.has(doc.id)) {
      this.removeDocument(doc.id);
    }

    this.documents.set(doc.id, doc);

    // Title words given higher initial priority in autocomplete
    const titleTokens = Tokenizer.tokenizeWithPositions(doc.title, false);
    for (const t of titleTokens) {
      this.trie.insert(t.term, 3);
    }

    // Index title and content combined
    const fullText = `${doc.title} ${doc.content}`;
    const tokenPositions = Tokenizer.tokenizeWithPositions(fullText, true);

    const docLen = tokenPositions.length;
    this.docLengths.set(doc.id, docLen);
    this.totalLengthSum += docLen;

    const termMap: Map<string, { count: number; positions: number[] }> = new Map();
    for (const tp of tokenPositions) {
      let entry = termMap.get(tp.term);
      if (!entry) {
        entry = { count: 0, positions: [] };
        termMap.set(tp.term, entry);
      }
      entry.count++;
      entry.positions.push(tp.position);
      this.trie.insert(tp.term, 1);
    }

    for (const [term, data] of termMap.entries()) {
      let postings = this.index.get(term);
      if (!postings) {
        postings = new Map();
        this.index.set(term, postings);
      }
      postings.set(doc.id, {
        docId: doc.id,
        termFrequency: data.count,
        positions: data.positions
      });
    }
  }

  /**
   * Removes a document from the index
   */
  removeDocument(docId: number): void {
    if (!this.documents.has(docId)) return;

    const docLen = this.docLengths.get(docId) ?? 0;
    this.totalLengthSum -= docLen;
    this.docLengths.delete(docId);
    this.documents.delete(docId);

    for (const postings of this.index.values()) {
      postings.delete(docId);
    }
  }

  /**
   * Verifies if a sequence of terms appears consecutively in a document
   */
  matchesPhrase(docId: number, phraseTerms: string[]): boolean {
    if (phraseTerms.length === 0) return true;
    if (phraseTerms.length === 1) {
      const postings = this.index.get(phraseTerms[0].toLowerCase());
      return !!(postings && postings.has(docId));
    }

    const postingLists: Posting[] = [];
    for (const term of phraseTerms) {
      const postings = this.index.get(term.toLowerCase());
      if (!postings) return false;
      const p = postings.get(docId);
      if (!p) return false;
      postingLists.push(p);
    }

    // Check if there is an occurrence where pos[i+1] == pos[i] + 1
    const firstPositions = postingLists[0].positions;
    for (const pos of firstPositions) {
      let matches = true;
      for (let i = 1; i < postingLists.length; i++) {
        const expectedPos = pos + i;
        if (!postingLists[i].positions.includes(expectedPos)) {
          matches = false;
          break;
        }
      }
      if (matches) return true;
    }

    return false;
  }
}
