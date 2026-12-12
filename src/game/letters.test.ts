import { describe, expect, it } from 'vitest'
import {
  canMakeFromLetters,
  countLetters,
  generateLetterPool,
  LETTER_POOL_SIZES,
} from './letters'

describe('countLetters / canMakeFromLetters', () => {
  it('counts a multiset of letters case-insensitively', () => {
    expect(Object.fromEntries(countLetters(['A', 'a', 'B']))).toEqual({
      A: 2,
      B: 1,
    })
  })

  it('allows words that fit the pool counts', () => {
    const pool = countLetters(['C', 'A', 'T', 'S'])
    expect(canMakeFromLetters('cat', pool)).toBe(true)
    expect(canMakeFromLetters('cats', pool)).toBe(true)
    expect(canMakeFromLetters('cast', pool)).toBe(true)
  })

  it('rejects words that need more of a letter than the pool provides', () => {
    const pool = countLetters(['C', 'A', 'T'])
    expect(canMakeFromLetters('cats', pool)).toBe(false)
    expect(canMakeFromLetters('acta', pool)).toBe(false)
    expect(canMakeFromLetters('dog', pool)).toBe(false)
  })

  it('respects duplicate letters in the pool', () => {
    const pool = countLetters(['B', 'E', 'E', 'R'])
    expect(canMakeFromLetters('bee', pool)).toBe(true)
    expect(canMakeFromLetters('beer', pool)).toBe(true)
    expect(canMakeFromLetters('beeee', pool)).toBe(false)
  })
})

function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

describe('generateLetterPool', () => {
  it('generates 7 or 8 uppercase letters', () => {
    const pool = generateLetterPool({ random: mulberry32(42) })
    expect(LETTER_POOL_SIZES).toContain(pool.length)
    expect(pool.every((l) => /^[A-Z]$/.test(l))).toBe(true)
  })

  it('honors an explicit size', () => {
    expect(generateLetterPool({ size: 7, random: mulberry32(7) })).toHaveLength(
      7,
    )
    expect(generateLetterPool({ size: 8, random: mulberry32(8) })).toHaveLength(
      8,
    )
  })

  it('includes at least two vowels', () => {
    const random = mulberry32(99)
    for (let i = 0; i < 20; i += 1) {
      const pool = generateLetterPool({ size: 7, random })
      const vowels = pool.filter((l) => 'AEIOU'.includes(l)).length
      expect(vowels).toBeGreaterThanOrEqual(2)
    }
  })
})
