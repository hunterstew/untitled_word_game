import { canMakeFromLetters, countLetters } from './letters'
import type { LetterReuseMode } from './seeds'

/** NYT / wordly Spelling Bee: 4-letter = 1; longer = 1 per letter; pangram +7. */
export const MIN_WORD_LENGTH = 4
export const PANGRAM_BONUS = 7

/** True if the word uses the whole pool under the active letter-reuse rule. */
export function isPangram(
  word: string,
  letters: readonly string[],
  mode: LetterReuseMode = 'strict',
): boolean {
  if (letters.length === 0) return false
  const upper = word.toUpperCase()

  if (mode === 'free') {
    const needed = new Set(letters.map((l) => l.toUpperCase()))
    const used = new Set(upper.split(''))
    if (used.size !== needed.size) return false
    for (const ch of needed) {
      if (!used.has(ch)) return false
    }
    return true
  }

  // Strict multiset: pangram consumes every tile (anagram of the full pool).
  return (
    upper.length === letters.length &&
    canMakeFromLetters(upper, countLetters(letters))
  )
}

export function scoreWord(
  word: string,
  letters: readonly string[] = [],
  mode: LetterReuseMode = 'strict',
): number {
  const len = word.length
  if (len < MIN_WORD_LENGTH) return 0
  const base = len === 4 ? 1 : len
  const bonus =
    letters.length > 0 && isPangram(word, letters, mode) ? PANGRAM_BONUS : 0
  return base + bonus
}
