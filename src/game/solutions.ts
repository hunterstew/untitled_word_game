import { canMakeFromLetters, countLetters } from './letters'
import { isPangram, scoreWord } from './scoring'
import type { LetterReuseMode } from './seeds'
import type { ScoredWord } from './types'

/** All dictionary words constructible from the letter multiset, A–Z sorted. */
export function findAllValidWords(
  letters: readonly string[],
  dictionary: ReadonlySet<string>,
  mode: LetterReuseMode = 'strict',
): ScoredWord[] {
  const pool = countLetters(letters)
  const maxLen = mode === 'strict' ? letters.length : Infinity
  const found: ScoredWord[] = []

  for (const word of dictionary) {
    if (word.length > maxLen) continue
    if (mode === 'free') {
      if (![...word.toUpperCase()].every((ch) => pool.has(ch))) continue
    } else if (!canMakeFromLetters(word, pool)) {
      continue
    }
    found.push({
      word,
      points: scoreWord(word, letters, mode),
      pangram: isPangram(word, letters, mode),
    })
  }

  found.sort((a, b) => a.word.localeCompare(b.word))
  return found
}

export function totalPossibleScore(words: readonly ScoredWord[]): number {
  return words.reduce((sum, w) => sum + w.points, 0)
}
