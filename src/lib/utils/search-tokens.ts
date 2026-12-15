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

const MAX_TOKENS = 80;

export function tokenizeText(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  return cleaned;
}

export function buildSearchTokens(params: {
  title: string;
  channelName: string;
  categoryNames?: string[];
}): string[] {
  const seen = new Set<string>();
  const combined = [
    ...tokenizeText(params.title),
    ...tokenizeText(params.channelName),
    ...(params.categoryNames ?? []).flatMap(tokenizeText),
  ];

  for (const token of combined) {
    if (seen.size >= MAX_TOKENS) break;
    seen.add(token);
  }

  return Array.from(seen);
}
