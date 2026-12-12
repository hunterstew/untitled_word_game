/** Weighted letter frequencies inspired by English / Scrabble bag ratios. */
const VOWELS = [
  { letter: 'A', weight: 9 },
  { letter: 'E', weight: 12 },
  { letter: 'I', weight: 9 },
  { letter: 'O', weight: 8 },
  { letter: 'U', weight: 4 },
] as const

const CONSONANTS = [
  { letter: 'B', weight: 2 },
  { letter: 'C', weight: 2 },
  { letter: 'D', weight: 4 },
  { letter: 'F', weight: 2 },
  { letter: 'G', weight: 3 },
  { letter: 'H', weight: 2 },
  { letter: 'J', weight: 1 },
  { letter: 'K', weight: 1 },
  { letter: 'L', weight: 4 },
  { letter: 'M', weight: 2 },
  { letter: 'N', weight: 6 },
  { letter: 'P', weight: 2 },
  { letter: 'Q', weight: 1 },
  { letter: 'R', weight: 6 },
  { letter: 'S', weight: 4 },
  { letter: 'T', weight: 6 },
  { letter: 'V', weight: 2 },
  { letter: 'W', weight: 2 },
  { letter: 'X', weight: 1 },
  { letter: 'Y', weight: 2 },
  { letter: 'Z', weight: 1 },
] as const

export const LETTER_POOL_SIZES = [7, 8] as const

export type LetterCounts = Map<string, number>

export function countLetters(letters: Iterable<string>): LetterCounts {
  const counts: LetterCounts = new Map()
  for (const raw of letters) {
    const letter = raw.toUpperCase()
    counts.set(letter, (counts.get(letter) ?? 0) + 1)
  }
  return counts
}

/** True if `word` can be built from the multiset of pool letters. */
export function canMakeFromLetters(
  word: string,
  poolCounts: LetterCounts,
): boolean {
  const needed = countLetters(word)
  for (const [letter, count] of needed) {
    if ((poolCounts.get(letter) ?? 0) < count) return false
  }
  return true
}

function pickWeighted(
  items: readonly { letter: string; weight: number }[],
  random: () => number,
): string {
  const total = items.reduce((sum, item) => sum + item.weight, 0)
  let roll = random() * total
  for (const item of items) {
    roll -= item.weight
    if (roll <= 0) return item.letter
  }
  return items[items.length - 1]!.letter
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[next[i], next[j]] = [next[j]!, next[i]!]
  }
  return next
}

export interface GenerateLettersOptions {
  size?: 7 | 8
  random?: () => number
}

/**
 * Generate a playable letter multiset: 7–8 tiles with a healthy vowel mix.
 * Rare letters (JQXZ) are included but not stacked.
 */
export function generateLetterPool(
  options: GenerateLettersOptions = {},
): string[] {
  const random = options.random ?? Math.random
  const size =
    options.size ??
    LETTER_POOL_SIZES[Math.floor(random() * LETTER_POOL_SIZES.length)]!

  const vowelCount = size === 7 ? (random() < 0.5 ? 2 : 3) : random() < 0.5 ? 3 : 4
  const letters: string[] = []

  for (let i = 0; i < vowelCount; i += 1) {
    letters.push(pickWeighted(VOWELS, random))
  }
  while (letters.length < size) {
    letters.push(pickWeighted(CONSONANTS, random))
  }

  // Avoid three+ of the same letter; re-roll duplicates beyond 2.
  // Cap attempts so a degenerate `random` cannot spin forever.
  const counts = countLetters(letters)
  for (const [letter] of [...counts]) {
    let guard = 0
    while ((counts.get(letter) ?? 0) > 2 && guard < 20) {
      guard += 1
      const idx = letters.findIndex((l) => l === letter)
      if (idx < 0) break
      const pool = 'AEIOU'.includes(letter) ? VOWELS : CONSONANTS
      let replacement = pickWeighted(pool, random)
      if (replacement === letter) {
        const alternatives = pool.filter((item) => item.letter !== letter)
        replacement = pickWeighted(alternatives, random)
      }
      letters[idx] = replacement
      counts.set(letter, (counts.get(letter) ?? 0) - 1)
      counts.set(replacement, (counts.get(replacement) ?? 0) + 1)
    }
  }

  return shuffle(letters, random)
}

export function lettersToDisplay(letters: string[]): string {
  return letters.join(' ')
}
