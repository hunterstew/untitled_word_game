/** Length-based Spelling Bee-style scoring (MVP defaults). */
const SCORE_BY_LENGTH: Record<number, number> = {
  3: 1,
  4: 2,
  5: 4,
  6: 6,
  7: 9,
}

export const MIN_WORD_LENGTH = 3

export function scoreWord(word: string): number {
  const len = word.length
  if (len < MIN_WORD_LENGTH) return 0
  if (len >= 8) return 12
  return SCORE_BY_LENGTH[len] ?? 0
}
