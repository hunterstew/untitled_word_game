let cachedSeeds: string[] | null = null
let loadPromise: Promise<string[]> | null = null

/** Common-word seed list (wordly BEE_WORDS) used to pick pangram letter pools. */
export async function loadSeedWords(url = '/seed-words.txt'): Promise<string[]> {
  if (cachedSeeds) return cachedSeeds
  if (!loadPromise) {
    loadPromise = fetch(url)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load seed words (${res.status})`)
        }
        const text = await res.text()
        const list = text
          .split(/\n+/)
          .map((w) => w.trim().toLowerCase())
          .filter((w) => w.length >= 6)
        cachedSeeds = list
        return list
      })
      .catch((err) => {
        loadPromise = null
        throw err
      })
  }
  return loadPromise
}

export function createSeedWords(words: Iterable<string>): string[] {
  return [...words].map((w) => w.trim().toLowerCase()).filter((w) => w.length >= 6)
}

export function resetSeedCache(): void {
  cachedSeeds = null
  loadPromise = null
}

export type LetterReuseMode = 'strict' | 'free'

/**
 * Seeds that can produce a pangram for a pool of `size` tiles.
 *
 * - strict: word length === size. Pool = that word's letters (multiset).
 *   Pangram uses every tile exactly (anagram of the whole pool).
 * - free: word has exactly `size` unique letters (and length ≥ size).
 *   Pool = those unique letters; pangram uses each letter ≥ once (repeats OK).
 */
export function filterPangramSeeds(
  seeds: readonly string[],
  size: number,
  mode: LetterReuseMode = 'strict',
): string[] {
  if (mode === 'strict') {
    return seeds.filter((w) => w.length === size)
  }
  return seeds.filter((w) => {
    if (w.length < size) return false
    return new Set(w).size === size
  })
}

export function poolFromSeed(
  seed: string,
  mode: LetterReuseMode = 'strict',
): string[] {
  if (mode === 'free') {
    return [...new Set(seed.toUpperCase().split(''))]
  }
  return seed.toUpperCase().split('')
}
