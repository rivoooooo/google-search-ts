import { describe, expect, it } from "bun:test";
import { Tokenizer } from "../src/tokenizer";
import { Trie } from "../src/trie";
import { InvertedIndex } from "../src/indexer";
import { SearchEngine } from "../src/engine";

describe("1. Tokenizer & StopWords", () => {
  it("tokenizes English words and filters stop words", () => {
    const text = "This is a fast search engine built with TypeScript";
    const tokens = Tokenizer.tokenize(text);
    expect(tokens).toContain("fast");
    expect(tokens).toContain("search");
    expect(tokens).toContain("engine");
    expect(tokens).toContain("typescript");
    expect(tokens).not.toContain("this");
    expect(tokens).not.toContain("is");
    expect(tokens).not.toContain("a");
  });

  it("tokenizes Chinese characters and bigrams", () => {
    const text = "谷歌搜索引擎算法";
    const tokens = Tokenizer.tokenize(text, false);
    expect(tokens).toContain("谷");
    expect(tokens).toContain("谷歌");
    expect(tokens).toContain("搜索");
    expect(tokens).toContain("引擎");
    expect(tokens).toContain("算法");
  });
});

describe("2. Trie Autocomplete", () => {
  it("provides prefix suggestions ordered by frequency", () => {
    const trie = new Trie();
    trie.insert("typescript", 5);
    trie.insert("typecheck", 2);
    trie.insert("python", 8);

    const suggestions = trie.suggest("type");
    expect(suggestions.length).toBe(2);
    expect(suggestions[0]).toBe("typescript");
    expect(suggestions[1]).toBe("typecheck");
  });
});

describe("3. Inverted Index & Phrase Search", () => {
  it("accurately checks consecutive phrase matching", () => {
    const index = new InvertedIndex();
    index.addDocument({
      id: 1,
      url: "https://example.com/1",
      title: "Doc One",
      content: "the quick brown fox jumps over the lazy dog",
      links: []
    });

    index.addDocument({
      id: 2,
      url: "https://example.com/2",
      title: "Doc Two",
      content: "the brown quick fox sleeps",
      links: []
    });

    // Phrase "quick brown fox"
    expect(index.matchesPhrase(1, ["quick", "brown", "fox"])).toBe(true);
    // In doc 2 words are "brown quick fox", not "quick brown fox"
    expect(index.matchesPhrase(2, ["quick", "brown", "fox"])).toBe(false);
  });
});

describe("4. Search Engine Ranking & Query Operations", () => {
  const engine = new SearchEngine();

  it("searches and returns ranked results for Google", () => {
    const res = engine.search("Google PageRank");
    expect(res.total).toBeGreaterThan(0);
    expect(res.results[0].title).toBeDefined();
    expect(res.results[0].score).toBeGreaterThan(0);
  });

  it("supports site: filter", () => {
    const res = engine.search("search engine site:wikipedia.org");
    expect(res.total).toBeGreaterThan(0);
    for (const r of res.results) {
      expect(r.url.toLowerCase()).toContain("wikipedia.org");
    }
  });

  it("supports exclusion operator -term", () => {
    const allRes = engine.search("Search");
    const withoutPython = engine.search("Search -python");
    expect(withoutPython.total).toBeLessThanOrEqual(allRes.total);
    for (const r of withoutPython.results) {
      expect(r.title.toLowerCase().includes("python") && r.snippet.toLowerCase().includes("python")).toBe(false);
    }
  });

  it("indexes dynamic documents on the fly", () => {
    engine.addDocument({
      id: 999,
      url: "https://test-blog.dev",
      title: "Custom TypeScript WebAssembly Engine",
      content: "Building high speed systems using TypeScript and WebAssembly with zero memory overhead.",
      links: ["https://www.typescriptlang.org"],
      category: "Programming"
    });

    const res = engine.search("WebAssembly");
    expect(res.total).toBeGreaterThan(0);
    expect(res.results[0].title).toBe("Custom TypeScript WebAssembly Engine");
  });
});
