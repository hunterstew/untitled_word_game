import { canMakeFromLetters, countLetters, generateLetterPool } from './letters'

const MIN_PLAYABLE_WORDS = 20
const MAX_ATTEMPTS = 16

/**
 * Generate a letter pool that yields a worthwhile set of dictionary words.
 * Retries with fresh draws when a pool is too sparse.
 */
export function generatePlayableLetterPool(
  dictionary: ReadonlySet<string>,
  options: { size?: 7 | 8; random?: () => number; minWords?: number } = {},
): string[] {
  const minWords = options.minWords ?? MIN_PLAYABLE_WORDS
  let best: string[] = []
  let bestCount = -1

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const letters = generateLetterPool({
      size: options.size,
      random: options.random,
    })
    const counts = countLetters(letters)
    let found = 0
    for (const word of dictionary) {
      if (word.length > letters.length) continue
      if (canMakeFromLetters(word, counts)) {
        found += 1
        if (found >= minWords) break
      }
    }
    if (found > bestCount) {
      best = letters
      bestCount = found
    }
    if (found >= minWords) return letters
  }

  return best
}
