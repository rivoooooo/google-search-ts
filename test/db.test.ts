import { describe, expect, it } from "bun:test";
import { Storage } from "../src/db";
import { SearchEngine } from "../src/engine";
import { unlinkSync, existsSync } from "fs";

describe("6. SQLite Local Persistence with bun:sqlite", () => {
  const testDbPath1 = "./data/test_search_basic.sqlite";
  const testDbPath2 = "./data/test_search_engine.sqlite";

  if (existsSync(testDbPath1)) unlinkSync(testDbPath1);
  if (existsSync(testDbPath2)) unlinkSync(testDbPath2);

  it("initializes SQLite table schema and persists documents", () => {
    const storage = new Storage(testDbPath1);
    expect(storage.getCount()).toBe(0);

    const docId = storage.saveDocument({
      id: 1,
      url: "https://example.com/sqlite-test",
      title: "SQLite Fast Storage",
      content: "Bun includes native support for SQLite3 with zero external dependencies.",
      links: ["https://bun.sh"],
      category: "Database"
    });

    expect(docId).toBeGreaterThan(0);
    expect(storage.getCount()).toBe(1);

    const docs = storage.getAllDocuments();
    expect(docs.length).toBe(1);
    expect(docs[0].title).toBe("SQLite Fast Storage");
    expect(docs[0].links).toContain("https://bun.sh");
    storage.close();
  });

  it("supports ON CONFLICT update on duplicate URL", () => {
    const storage = new Storage(testDbPath1);
    storage.saveDocument({
      id: 1,
      url: "https://example.com/sqlite-test",
      title: "SQLite Fast Storage Updated",
      content: "Updated content for Bun SQLite.",
      links: ["https://bun.sh", "https://sqlite.org"],
      category: "Database"
    });

    expect(storage.getCount()).toBe(1);
    const docs = storage.getAllDocuments();
    expect(docs[0].title).toBe("SQLite Fast Storage Updated");
    expect(docs[0].links.length).toBe(2);
    storage.close();
  });

  it("SearchEngine loads from SQLite and persists crawls across reboots", () => {
    // 1st boot: populate initial seeds into fresh test DB
    const engine1 = new SearchEngine(testDbPath2);
    const initialCount = engine1.getStats().totalDocs;
    expect(initialCount).toBeGreaterThanOrEqual(12);

    // Add a custom document
    engine1.addDocument({
      id: 0,
      url: "https://custom-crawl.dev",
      title: "Crawled SQLite Data Test",
      content: "Persistent crawler records saved locally in SQLite.",
      links: [],
      category: "Technology"
    });

    // 2nd boot: simulate server restart with same SQLite file
    const engine2 = new SearchEngine(testDbPath2);
    const newStats = engine2.getStats();
    expect(newStats.totalDocs).toBe(initialCount + 1);

    // Search against reloaded database
    const searchRes = engine2.search("Persistent crawler records");
    expect(searchRes.total).toBeGreaterThan(0);
    expect(searchRes.results[0].title).toBe("Crawled SQLite Data Test");
  });
});
