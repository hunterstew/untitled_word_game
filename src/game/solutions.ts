import { canMakeFromLetters, countLetters } from './letters'
import { scoreWord } from './scoring'
import type { ScoredWord } from './types'

/** All dictionary words constructible from the letter multiset, A–Z sorted. */
export function findAllValidWords(
  letters: readonly string[],
  dictionary: ReadonlySet<string>,
): ScoredWord[] {
  const pool = countLetters(letters)
  const maxLen = letters.length
  const found: ScoredWord[] = []

  for (const word of dictionary) {
    if (word.length > maxLen) continue
    if (!canMakeFromLetters(word, pool)) continue
    found.push({ word, points: scoreWord(word) })
  }

  found.sort((a, b) => a.word.localeCompare(b.word))
  return found
}

export function totalPossibleScore(words: readonly ScoredWord[]): number {
  return words.reduce((sum, w) => sum + w.points, 0)
}
