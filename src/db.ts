import { Database } from "bun:sqlite";
import { DocumentData } from "./types";
import { join } from "path";
import { mkdirSync } from "fs";

export class Storage {
  private db: Database;

  constructor(dbPath?: string) {
    const defaultPath = join(import.meta.dir, "../data/search.sqlite");
    const finalPath = dbPath || defaultPath;
    
    // Ensure parent directory exists
    const dir = join(finalPath, "..");
    mkdirSync(dir, { recursive: true });

    this.db = new Database(finalPath);
    this.initSchema();
  }

  private initSchema(): void {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS documents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        url TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        links TEXT NOT NULL,
        category TEXT,
        favicon TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_docs_url ON documents(url)
    `);
  }

  /**
   * Loads all stored documents from SQLite
   */
  getAllDocuments(): DocumentData[] {
    const query = this.db.query(`
      SELECT id, url, title, content, links, category, favicon, created_at as createdAt
      FROM documents
      ORDER BY id ASC
    `);

    const rows = query.all() as Array<{
      id: number;
      url: string;
      title: string;
      content: string;
      links: string;
      category: string | null;
      favicon: string | null;
      createdAt: string | null;
    }>;

    return rows.map(r => ({
      id: r.id,
      url: r.url,
      title: r.title,
      content: r.content,
      links: this.safeParseJson(r.links, []),
      category: r.category || "General",
      favicon: r.favicon || undefined,
      createdAt: r.createdAt || undefined
    }));
  }

  /**
   * Inserts or replaces a document in SQLite, returns the row id
   */
  saveDocument(doc: DocumentData): number {
    const stmt = this.db.prepare(`
      INSERT INTO documents (url, title, content, links, category, favicon, created_at)
      VALUES ($url, $title, $content, $links, $category, $favicon, $createdAt)
      ON CONFLICT(url) DO UPDATE SET
        title = excluded.title,
        content = excluded.content,
        links = excluded.links,
        category = excluded.category,
        favicon = excluded.favicon,
        created_at = excluded.created_at
      RETURNING id
    `);

    const linksJson = JSON.stringify(doc.links || []);
    const result = stmt.get({
      $url: doc.url,
      $title: doc.title,
      $content: doc.content,
      $links: linksJson,
      $category: doc.category || null,
      $favicon: doc.favicon || null,
      $createdAt: doc.createdAt || new Date().toISOString()
    }) as { id: number } | null;

    return result ? result.id : doc.id;
  }

  /**
   * Batch inserts multiple documents inside a transaction
   */
  saveDocuments(docs: DocumentData[]): DocumentData[] {
    const insertTransaction = this.db.transaction((items: DocumentData[]) => {
      const savedList: DocumentData[] = [];
      for (const item of items) {
        const id = this.saveDocument(item);
        savedList.push({ ...item, id });
      }
      return savedList;
    });

    return insertTransaction(docs);
  }

  getCount(): number {
    const row = this.db.query(`SELECT COUNT(*) as count FROM documents`).get() as { count: number } | null;
    return row ? row.count : 0;
  }

  close(): void {
    this.db.close();
  }

  private safeParseJson(str: string, fallback: string[]): string[] {
    try {
      const parsed = JSON.parse(str);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }
}
