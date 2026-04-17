export type SegmentForMatching = {
  id: string;
  text: string;
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function meaningfulWords(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((word) => word.length >= 4);
}

function scoreMatch(quote: string, segmentText: string): number {
  const quoteWords = meaningfulWords(quote);
  if (quoteWords.length === 0) {
    return 0;
  }

  const normalizedQuote = normalize(quote);
  const normalizedSegment = normalize(segmentText);

  if (normalizedSegment.includes(normalizedQuote)) {
    return 1;
  }

  const segmentWordSet = new Set(meaningfulWords(segmentText));
  const matched = quoteWords.filter((word) => segmentWordSet.has(word)).length;
  return matched / quoteWords.length;
}

const MATCH_THRESHOLD = 0.35;

export function findBestMatchingSegment(
  quote: string,
  segments: SegmentForMatching[],
): string | null {
  if (!quote.trim() || segments.length === 0) {
    return null;
  }

  let bestId: string | null = null;
  let bestScore = 0;

  for (const segment of segments) {
    const score = scoreMatch(quote, segment.text);
    if (score > bestScore) {
      bestScore = score;
      bestId = segment.id;
    }
  }

  if (bestScore < MATCH_THRESHOLD) {
    return null;
  }

  return bestId;
}
