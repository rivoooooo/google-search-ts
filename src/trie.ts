class TrieNode {
  children: Map<string, TrieNode> = new Map();
  isWord = false;
  frequency = 0;
  word?: string;
}

export class Trie {
  root = new TrieNode();

  insert(word: string, frequency = 1): void {
    const clean = word.trim().toLowerCase();
    if (!clean) return;

    let curr = this.root;
    for (const char of clean) {
      let next = curr.children.get(char);
      if (!next) {
        next = new TrieNode();
        curr.children.set(char, next);
      }
      curr = next;
    }
    curr.isWord = true;
    curr.word = clean;
    curr.frequency += frequency;
  }

  suggest(prefix: string, limit = 8): string[] {
    const clean = prefix.trim().toLowerCase();
    if (!clean) return [];

    let curr = this.root;
    for (const char of clean) {
      const next = curr.children.get(char);
      if (!next) return [];
      curr = next;
    }

    const matches: { word: string; freq: number }[] = [];
    this.collectWords(curr, matches);

    matches.sort((a, b) => b.freq - a.freq);
    return matches.slice(0, limit).map(m => m.word);
  }

  private collectWords(node: TrieNode, result: { word: string; freq: number }[]): void {
    if (node.isWord && node.word) {
      result.push({ word: node.word, freq: node.frequency });
    }
    for (const child of node.children.values()) {
      this.collectWords(child, result);
    }
  }
}
