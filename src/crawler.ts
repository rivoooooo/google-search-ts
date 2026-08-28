import { DocumentData } from "./types";

export class Crawler {
  /**
   * Fetches and parses a single HTML webpage
   */
  static async fetchPage(targetUrl: string, timeoutMs = 8000): Promise<{ title: string; content: string; links: string[] } | null> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const response = await fetch(targetUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MiniGoogleBot/1.0; +https://github.com/google-search-ts)"
        }
      });
      clearTimeout(timeoutId);

      if (!response.ok) return null;

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("text/html") && !contentType.includes("text/plain")) {
        return null;
      }

      const html = await response.text();
      return this.parseHtml(targetUrl, html);
    } catch {
      return null;
    }
  }

  /**
   * Parses HTML text into title, cleaned text, and outbound links
   */
  static parseHtml(baseUrl: string, html: string): { title: string; content: string; links: string[] } {
    // 1. Extract title
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    let title = titleMatch ? titleMatch[1].trim() : baseUrl;
    title = title.replace(/&[a-z0-9#]+;/gi, " ").trim();

    // 2. Strip scripts, styles, noscript, svg
    let clean = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ");

    // 3. Extract links before stripping all tags
    const links: string[] = [];
    const linkRegex = /<a\s+(?:[^>]*?\s+)?href=["']([^"']+)["']/gi;
    let linkMatch: RegExpExecArray | null;

    while ((linkMatch = linkRegex.exec(clean)) !== null) {
      const rawHref = linkMatch[1].trim();
      if (rawHref.startsWith("#") || rawHref.startsWith("javascript:") || rawHref.startsWith("mailto:")) {
        continue;
      }
      try {
        const absoluteUrl = new URL(rawHref, baseUrl).href;
        if (absoluteUrl.startsWith("http://") || absoluteUrl.startsWith("https://")) {
          if (!links.includes(absoluteUrl)) {
            links.push(absoluteUrl);
          }
        }
      } catch {
        // Ignore invalid URLs
      }
    }

    // 4. Strip remaining HTML tags and collapse whitespace
    const content = clean
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s+/g, " ")
      .trim();

    return { title: title || baseUrl, content, links: links.slice(0, 30) };
  }

  /**
   * Recursively crawls starting from seed URL up to maxPages
   */
  static async crawlSite(
    startUrl: string,
    maxPages = 5,
    maxDepth = 2
  ): Promise<DocumentData[]> {
    const queue: { url: string; depth: number }[] = [{ url: startUrl, depth: 0 }];
    const visited = new Set<string>();
    const documents: DocumentData[] = [];
    let idCounter = 1000 + Math.floor(Math.random() * 9000);

    while (queue.length > 0 && documents.length < maxPages) {
      const current = queue.shift()!;
      if (visited.has(current.url)) continue;
      visited.add(current.url);

      const parsed = await this.fetchPage(current.url);
      if (!parsed) continue;

      const doc: DocumentData = {
        id: ++idCounter,
        url: current.url,
        title: parsed.title,
        content: parsed.content,
        links: parsed.links,
        category: "Crawled Web",
        createdAt: new Date().toISOString()
      };

      documents.push(doc);

      if (current.depth < maxDepth) {
        for (const link of parsed.links) {
          if (!visited.has(link)) {
            queue.push({ url: link, depth: current.depth + 1 });
          }
        }
      }
    }

    return documents;
  }
}
