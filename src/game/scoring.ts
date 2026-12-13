/**
 * Length-based scoring (MVP defaults).
 * Dictionary (wordly BEE_ANSWERS) starts at 4 letters, so 3-letter scores are unused.
 */
const SCORE_BY_LENGTH: Record<number, number> = {
  4: 2,
  5: 4,
  6: 6,
  7: 9,
}

export const MIN_WORD_LENGTH = 4

export function scoreWord(word: string): number {
  const len = word.length
  if (len < MIN_WORD_LENGTH) return 0
  if (len >= 8) return 12
  return SCORE_BY_LENGTH[len] ?? 0
}
