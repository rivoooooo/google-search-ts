export interface DocumentData {
  id: number;
  url: string;
  title: string;
  content: string;
  links: string[]; // Outbound target URLs or doc IDs
  category?: string;
  favicon?: string;
  createdAt?: string;
}

export interface Posting {
  docId: number;
  termFrequency: number;
  positions: number[];
}

export interface SearchResult {
  id: number;
  url: string;
  title: string;
  snippet: string;
  score: number;
  bm25Score: number;
  pageRank: number;
  category?: string;
  favicon?: string;
}

export interface SearchResponse {
  query: string;
  total: number;
  time: number;
  page: number;
  pageSize: number;
  totalPages: number;
  results: SearchResult[];
  correction?: string;
}

export interface ParsedQuery {
  terms: string[];
  phrases: string[][];
  excludeTerms: string[];
  siteFilter?: string;
}

export interface CrawlRequest {
  url: string;
  maxDepth?: number;
  maxPages?: number;
}
