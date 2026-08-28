import { SearchEngine } from "./engine";
import { DocumentData } from "./types";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const engine = new SearchEngine();
const PORT = Number(process.env.PORT) || 3800;
const PUBLIC_DIR = join(import.meta.dir, "../public");

// Preload index.html
const indexHtmlPath = join(PUBLIC_DIR, "index.html");
const indexHtml = existsSync(indexHtmlPath)
  ? readFileSync(indexHtmlPath, "utf-8")
  : "<h1>Search Engine Frontend Ready</h1>";

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname;

    const corsHeaders: Record<string, string> = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // 1. Frontend Homepage & Static Route
    // 1. Frontend Homepage & Search Route
    if (path === "/" || path === "/index.html" || path === "/search") {
      return new Response(indexHtml, {
        headers: { "Content-Type": "text/html; charset=utf-8" }
      });
    }

    // 2. Search API
    if (path === "/api/search" && req.method === "GET") {
      const q = url.searchParams.get("q") || "";
      const page = parseInt(url.searchParams.get("page") || "1", 10);
      const pageSize = parseInt(url.searchParams.get("pageSize") || "10", 10);
      const category = url.searchParams.get("category") || undefined;

      const response = engine.search(q, page, pageSize, category);
      return Response.json(response, { headers: corsHeaders });
    }

    // 3. Autocomplete / Suggest API
    if (path === "/api/suggest" && req.method === "GET") {
      const q = url.searchParams.get("q") || "";
      const suggestions = engine.getSuggestions(q);
      return Response.json({ query: q, suggestions }, { headers: corsHeaders });
    }

    // 4. Dynamic Web Crawler API
    if (path === "/api/crawl" && req.method === "POST") {
      try {
        const body = (await req.json()) as { url: string; maxPages?: number; maxDepth?: number };
        if (!body.url) {
          return Response.json({ error: "Missing url parameter" }, { status: 400, headers: corsHeaders });
        }

        const maxPages = Math.min(body.maxPages || 5, 10);
        const maxDepth = Math.min(body.maxDepth || 2, 3);
        const crawledDocs = await engine.crawlAndIndex(body.url, maxPages, maxDepth);
        const stats = engine.getStats();

        return Response.json({
          success: true,
          crawled: crawledDocs.length,
          totalDocs: stats.totalDocs,
          docs: crawledDocs.map(d => ({ id: d.id, title: d.title, url: d.url }))
        }, { headers: corsHeaders });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Crawler error";
        return Response.json({ error: message }, { status: 500, headers: corsHeaders });
      }
    }

    // 5. Direct Document Ingestion API
    if (path === "/api/index" && req.method === "POST") {
      try {
        const doc = (await req.json()) as DocumentData;
        if (!doc.title || !doc.content || !doc.url) {
          return Response.json({ error: "Missing required fields (title, content, url)" }, { status: 400, headers: corsHeaders });
        }

        doc.id = doc.id || Date.now();
        doc.links = doc.links || [];
        engine.addDocument(doc);
        const stats = engine.getStats();

        return Response.json({ success: true, docId: doc.id, totalDocs: stats.totalDocs }, { headers: corsHeaders });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Ingestion error";
        return Response.json({ error: message }, { status: 500, headers: corsHeaders });
      }
    }

    // 6. Engine Stats API
    if (path === "/api/stats" && req.method === "GET") {
      return Response.json(engine.getStats(), { headers: corsHeaders });
    }

    return new Response("Not Found", { status: 404 });
  }
});

console.log(`\x1b[32m🚀 Google Search Engine (TypeScript) running at http://localhost:${PORT}\x1b[0m`);
console.log(`\x1b[36m📊 Initial seed dataset loaded: ${engine.getStats().totalDocs} documents.\x1b[0m`);
