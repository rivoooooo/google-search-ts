import { DocumentData } from "./types";

export const INITIAL_DOCUMENTS: DocumentData[] = [
  {
    id: 1,
    url: "https://www.google.com/about",
    title: "About Google - Our mission is to organize the world's information",
    content: "Google's mission is to organize the world's information and make it universally accessible and useful. Google was founded in 1998 by Larry Page and Sergey Brin while they were Ph.D. students at Stanford University. Together they developed the PageRank algorithm.",
    links: ["https://en.wikipedia.org/wiki/PageRank", "https://www.typescriptlang.org"],
    category: "Technology",
    favicon: "https://www.google.com/favicon.ico"
  },
  {
    id: 2,
    url: "https://en.wikipedia.org/wiki/PageRank",
    title: "PageRank - Wikipedia",
    content: "PageRank is an algorithm used by Google Search to rank web pages in their search engine results. It is named after Larry Page. PageRank works by counting the number and quality of links to a page to determine a rough estimate of how important the website is.",
    links: ["https://www.google.com/about", "https://en.wikipedia.org/wiki/Search_engine"],
    category: "Algorithm",
    favicon: "https://en.wikipedia.org/static/favicon/wikipedia.ico"
  },
  {
    id: 3,
    url: "https://en.wikipedia.org/wiki/Search_engine",
    title: "Search engine (computing) - Wikipedia",
    content: "A search engine is an information retrieval system designed to help find information stored on a computer system or the World Wide Web. Search engines maintain real-time utility by indexing web pages via web crawlers, inverted indices, and ranking formulas like BM25 and PageRank.",
    links: ["https://en.wikipedia.org/wiki/PageRank", "https://www.google.com/about"],
    category: "Computer Science",
    favicon: "https://en.wikipedia.org/static/favicon/wikipedia.ico"
  },
  {
    id: 4,
    url: "https://www.typescriptlang.org",
    title: "TypeScript: JavaScript With Syntax For Types",
    content: "TypeScript is a strongly typed programming language that builds on JavaScript, giving you better tooling at any scale. Developed and maintained by Microsoft, TypeScript is widely used across modern web development, Node.js backends, and full-stack applications.",
    links: ["https://nodejs.org", "https://bun.sh"],
    category: "Programming",
    favicon: "https://www.typescriptlang.org/favicon-32x32.png"
  },
  {
    id: 5,
    url: "https://bun.sh",
    title: "Bun — A fast all-in-one JavaScript and TypeScript runtime",
    content: "Bun is a modern all-in-one JavaScript runtime & toolkit designed for speed, complete with a bundler, test runner, package manager, and Node.js-compatible API. Bun executes TypeScript natively without extra compilation steps.",
    links: ["https://www.typescriptlang.org", "https://nodejs.org"],
    category: "Runtime",
    favicon: "https://bun.sh/favicon.ico"
  },
  {
    id: 6,
    url: "https://nodejs.org",
    title: "Node.js — Run JavaScript Everywhere",
    content: "Node.js is an open-source, cross-platform JavaScript runtime environment that executes JavaScript code outside a web browser. Built on Chrome's V8 engine, it powers high-concurrency servers and backend APIs.",
    links: ["https://www.typescriptlang.org"],
    category: "Runtime",
    favicon: "https://nodejs.org/static/images/favicons/favicon.ico"
  },
  {
    id: 7,
    url: "https://zh.wikipedia.org/wiki/搜索引擎",
    title: "搜索引擎 - 维基百科，自由的百科全书",
    content: "搜索引擎（Search Engine）是指根据一定的策略、运用特定的计算机程序从互联网上搜集信息，在对信息进行组织和处理后，为用户提供检索服务，将用户检索相关的信息展示给用户的系统。核心技术包括网络爬虫、倒排索引、TF-IDF与BM25相关度计算、网页排名算法等。",
    links: ["https://zh.wikipedia.org/wiki/PageRank", "https://www.google.com/about"],
    category: "计算机科学",
    favicon: "https://zh.wikipedia.org/static/favicon/wikipedia.ico"
  },
  {
    id: 8,
    url: "https://zh.wikipedia.org/wiki/PageRank",
    title: "PageRank 网页级别算法 - 维基百科",
    content: "PageRank（网页级别）是Google搜索引擎用来衡量网页权威性和重要度的算法，由拉里·佩奇和谢尔盖·布林在斯坦福大学研发。PageRank通过分析网页之间的相互超链接结构来计算权重，高质量外链越多的网页其PageRank得分越高。",
    links: ["https://zh.wikipedia.org/wiki/搜索引擎", "https://www.google.com/about"],
    category: "算法",
    favicon: "https://zh.wikipedia.org/static/favicon/wikipedia.ico"
  },
  {
    id: 9,
    url: "https://developer.mozilla.org/zh-CN/docs/Web/JavaScript",
    title: "JavaScript | MDN Web 文档",
    content: "JavaScript（通常缩写为 JS）是一种具有函数优先级的轻量级、解释型或即时编译型的编程语言。它是 Web 的核心技术之一，与 HTML 和 CSS 共同构建现代响应式交互网页与前端应用。",
    links: ["https://www.typescriptlang.org"],
    category: "前端开发",
    favicon: "https://developer.mozilla.org/favicon-48x48.png"
  },
  {
    id: 10,
    url: "https://react.dev",
    title: "React – The library for web and native user interfaces",
    content: "React lets you build user interfaces out of individual pieces called components. Create your own React components like Thumbnail, LikeButton, and Video. Then combine them into entire screens, pages, and apps with declarative state management.",
    links: ["https://www.typescriptlang.org", "https://nextjs.org"],
    category: "Frontend",
    favicon: "https://react.dev/favicon.ico"
  },
  {
    id: 11,
    url: "https://nextjs.org",
    title: "Next.js by Vercel - The React Framework for the Web",
    content: "Used by some of the world's largest companies, Next.js enables you to create full-stack Web applications by extending the latest React features, and integrating powerful Rust-based JavaScript tooling for the fastest builds.",
    links: ["https://react.dev", "https://www.typescriptlang.org"],
    category: "Framework",
    favicon: "https://nextjs.org/favicon.ico"
  },
  {
    id: 12,
    url: "https://www.python.org",
    title: "Welcome to Python.org",
    content: "Python is an easy to learn, powerful programming language. It has efficient high-level data structures and a simple but effective approach to object-oriented programming. Python is widely loved in artificial intelligence, machine learning, data science, and web scraping.",
    links: ["https://en.wikipedia.org/wiki/Search_engine"],
    category: "Programming",
    favicon: "https://www.python.org/static/favicon.ico"
  }
];
