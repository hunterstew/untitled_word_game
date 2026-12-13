import { canMakeFromLetters, countLetters } from './letters'
import {
  filterPangramSeeds,
  poolFromSeed,
  type LetterReuseMode,
} from './seeds'

const MIN_PLAYABLE_WORDS = 20
const MAX_ATTEMPTS = 48
export const DEFAULT_POOL_SIZES = [7, 8] as const

function shuffle<T>(items: T[], random: () => number): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[next[i], next[j]] = [next[j]!, next[i]!]
  }
  return next
}

function wordFitsPool(
  word: string,
  letters: string[],
  counts: Map<string, number>,
  mode: LetterReuseMode,
): boolean {
  if (mode === 'free') {
    return [...word.toUpperCase()].every((ch) => counts.has(ch))
  }
  if (word.length > letters.length) return false
  return canMakeFromLetters(word, counts)
}

export interface PlayablePoolOptions {
  /** Tile count. Defaults to 7 or 8 at random. */
  size?: number
  /**
   * strict (default MVP): cannot use a letter more times than the pool provides.
   * free (future modifier): letters may be reused; pool is the unique letters.
   */
  letterReuse?: LetterReuseMode
  random?: () => number
  minWords?: number
}

export interface PlayablePoolResult {
  letters: string[]
  /** Seed word that guarantees a pangram under the active letter-reuse rule. */
  pangramSeed: string
  answerCount: number
}

/**
 * Build a letter pool from a common seed word so a pangram is always possible.
 * Retries until the pool also has a worthwhile number of dictionary answers.
 */
export function generatePlayableLetterPool(
  dictionary: ReadonlySet<string>,
  seedWords: readonly string[],
  options: PlayablePoolOptions = {},
): PlayablePoolResult {
  const random = options.random ?? Math.random
  const mode = options.letterReuse ?? 'strict'
  const minWords = options.minWords ?? MIN_PLAYABLE_WORDS
  const size =
    options.size ??
    DEFAULT_POOL_SIZES[Math.floor(random() * DEFAULT_POOL_SIZES.length)]!

  const candidates = filterPangramSeeds(seedWords, size, mode)
  if (candidates.length === 0) {
    throw new Error(
      `No pangram seeds for size=${size} mode=${mode}. Check seed-words.txt.`,
    )
  }

  let best: PlayablePoolResult | null = null

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const seed = candidates[Math.floor(random() * candidates.length)]!
    const letters = shuffle(poolFromSeed(seed, mode), random)
    const counts = countLetters(letters)

    if (!wordFitsPool(seed, letters, counts, mode)) continue

    let found = 0
    for (const word of dictionary) {
      if (!wordFitsPool(word, letters, counts, mode)) continue
      found += 1
      if (found >= minWords) break
    }

    const result: PlayablePoolResult = {
      letters,
      pangramSeed: seed,
      answerCount: found,
    }
    if (!best || found > best.answerCount) best = result
    if (found >= minWords) return result
  }

  if (!best) {
    const seed = candidates[0]!
    const letters = shuffle(poolFromSeed(seed, mode), random)
    return { letters, pangramSeed: seed, answerCount: 0 }
  }
  return best
}
