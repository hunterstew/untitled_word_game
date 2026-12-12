import { describe, expect, it } from 'vitest'
import { scoreWord } from './scoring'

describe('scoreWord', () => {
  it('scores by length using the MVP table', () => {
    expect(scoreWord('cat')).toBe(1)
    expect(scoreWord('cast')).toBe(2)
    expect(scoreWord('crate')).toBe(4)
    expect(scoreWord('crates')).toBe(6)
    expect(scoreWord('cratezz')).toBe(9)
    expect(scoreWord('cratezzz')).toBe(12)
    expect(scoreWord('abcdefghij')).toBe(12)
  })

  it('returns 0 for words shorter than 3', () => {
    expect(scoreWord('')).toBe(0)
    expect(scoreWord('a')).toBe(0)
    expect(scoreWord('ab')).toBe(0)
  })
})
