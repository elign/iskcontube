const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "this",
  "that",
  "are",
  "was",
  "were",
  "will",
  "have",
  "has",
  "not",
  "but",
  "you",
  "your",
]);

const MAX_TOKENS = 100;

export function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export function buildSearchTokens(params: {
  title: string;
  channelName: string;
  categoryNames?: string[];
}): string[] {
  const seen = new Set<string>();
  const baseTokens = [
    ...tokenizeText(params.title),
    ...tokenizeText(params.channelName),
    ...(params.categoryNames ?? []).flatMap(tokenizeText),
  ];

  for (const token of baseTokens) {
    if (seen.size >= MAX_TOKENS) break;
    seen.add(token);
    // Add 3-5 char prefixes for partial-word Firestore search
    if (token.length >= 4) {
      for (const len of [3, 4, 5]) {
        if (token.length > len && seen.size < MAX_TOKENS) {
          seen.add(token.slice(0, len));
        }
      }
    }
  }

  return Array.from(seen);
}
