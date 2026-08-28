// Common English and Chinese stop words dictionary
const STOP_WORDS: Record<string, true> = {
  a: true, about: true, above: true, after: true, again: true, against: true, all: true, am: true, an: true,
  and: true, any: true, are: true, "aren't": true, as: true, at: true, be: true, because: true, been: true,
  before: true, being: true, below: true, between: true, both: true, but: true, by: true, "can't": true,
  cannot: true, could: true, "couldn't": true, did: true, "didn't": true, do: true, does: true, "doesn't": true,
  doing: true, "don't": true, down: true, during: true, each: true, few: true, for: true, from: true,
  further: true, had: true, "hadn't": true, has: true, "hasn't": true, have: true, "haven't": true,
  having: true, he: true, "he'd": true, "he'll": true, "he's": true, her: true, here: true, "here's": true,
  hers: true, herself: true, him: true, himself: true, his: true, how: true, "how's": true, i: true,
  "i'd": true, "i'll": true, "i'm": true, "i've": true, if: true, in: true, into: true, is: true,
  "isn't": true, it: true, "it's": true, its: true, itself: true, "let's": true, me: true, more: true,
  most: true, "mustn't": true, my: true, myself: true, no: true, nor: true, not: true, of: true, off: true,
  on: true, once: true, only: true, or: true, other: true, ought: true, our: true, ours: true,
  ourselves: true, out: true, over: true, own: true, same: true, "shan't": true, she: true, "she'd": true,
  "she'll": true, "she's": true, should: true, "shouldn't": true, so: true, some: true, such: true,
  than: true, that: true, "that's": true, the: true, their: true, theirs: true, them: true, themselves: true,
  then: true, there: true, "there's": true, these: true, they: true, "they'd": true, "they'll": true,
  "they're": true, "they've": true, this: true, those: true, through: true, to: true, too: true,
  under: true, until: true, up: true, very: true, was: true, "wasn't": true, we: true, "we'd": true,
  "we'll": true, "we're": true, "we've": true, were: true, "weren't": true, what: true, "what's": true,
  when: true, "when's": true, where: true, "where's": true, which: true, while: true, who: true,
  "who's": true, whom: true, why: true, "why's": true, with: true, "won't": true, would: true,
  "wouldn't": true, you: true, "you'd": true, "you'll": true, "you're": true, "you've": true, your: true,
  yours: true, yourself: true, yourselves: true,
  // Chinese stop words
  "的": true, "了": true, "和": true, "是": true, "就": true, "都": true, "而": true, "及": true,
  "與": true, "着": true, "或": true, "一个": true, "没有": true, "我们": true, "你们": true, "他们": true,
  "在": true, "对": true, "等": true, "能": true, "好": true, "把": true, "向": true, "从": true,
  "这": true, "那": true, "有": true, "也": true, "为": true, "以": true, "于": true
};

export interface TokenPos {
  term: string;
  position: number;
}

export class Tokenizer {
  /**
   * Cleans text and splits into tokens with sequential position index
   */
  static tokenizeWithPositions(text: string, filterStopWords = true): TokenPos[] {
    const rawTokens: TokenPos[] = [];
    let pos = 0;

    const regex = /([a-zA-Z0-9_\-\.]+)|([\u4e00-\u9fa5\u3040-\u30ff\u3400-\u4dbf]+)/g;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match[1]) {
        const clean = match[1].toLowerCase().replace(/^[\.\-_]+|[\.\-_]+$/g, "");
        if (clean.length > 0) {
          if (!filterStopWords || !STOP_WORDS[clean]) {
            rawTokens.push({ term: clean, position: pos++ });
          } else {
            pos++;
          }
        }
      } else if (match[2]) {
        const cjk = match[2];
        for (let i = 0; i < cjk.length; i++) {
          const char = cjk[i];
          if (!filterStopWords || !STOP_WORDS[char]) {
            rawTokens.push({ term: char, position: pos++ });
          } else {
            pos++;
          }

          if (i + 1 < cjk.length) {
            const bigram = cjk.slice(i, i + 2);
            rawTokens.push({ term: bigram, position: pos });
          }
        }
      }
    }

    return rawTokens;
  }

  /**
   * Extracts tokens as string terms
   */
  static tokenize(text: string, filterStopWords = true): string[] {
    const tokens = this.tokenizeWithPositions(text, filterStopWords);
    const terms: string[] = [];
    for (let i = 0; i < tokens.length; i++) {
      terms.push(tokens[i].term);
    }
    return terms;
  }
}
