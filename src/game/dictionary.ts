let cached: Set<string> | null = null
let loadPromise: Promise<Set<string>> | null = null

/**
 * Load the bundled answer list (wordly BEE_ANSWERS — common / NYT-style vocab).
 * Words are length ≥ 4 and do not contain S (same policy as Spelly Bee / NYT Bee).
 */
export async function loadDictionary(
  url = '/dictionary.txt',
): Promise<Set<string>> {
  if (cached) return cached
  if (!loadPromise) {
    loadPromise = fetch(url)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load dictionary (${res.status})`)
        }
        const text = await res.text()
        const set = new Set(
          text
            .split(/\n+/)
            .map((w) => w.trim().toLowerCase())
            .filter((w) => w.length >= 4),
        )
        cached = set
        return set
      })
      .catch((err) => {
        loadPromise = null
        throw err
      })
  }
  return loadPromise
}

export function createDictionary(words: Iterable<string>): Set<string> {
  return new Set(
    [...words].map((w) => w.trim().toLowerCase()).filter((w) => w.length >= 4),
  )
}

/** Reset cache — used by tests. */
export function resetDictionaryCache(): void {
  cached = null
  loadPromise = null
}
