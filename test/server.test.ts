import { describe, expect, it } from "bun:test";
import { SearchEngine } from "../src/engine";

describe("5. HTTP & API Service Verification", () => {
  const engine = new SearchEngine();

  it("handles basic search API parameters", () => {
    const res = engine.search("TypeScript", 1, 5);
    expect(res.query).toBe("TypeScript");
    expect(res.page).toBe(1);
    expect(res.pageSize).toBe(5);
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0].snippet).toContain("<b>");
  });

  it("handles empty query by returning default doc list", () => {
    const res = engine.search("", 1, 10);
    expect(res.total).toBeGreaterThan(0);
  });

  it("returns autocomplete suggestions", () => {
    const suggestions = engine.getSuggestions("sear");
    expect(suggestions).toContain("search");
  });

  it("computes accurate stats", () => {
    const stats = engine.getStats();
    expect(stats.totalDocs).toBeGreaterThanOrEqual(12);
    expect(stats.avgDocLength).toBeGreaterThan(0);
  });
});
