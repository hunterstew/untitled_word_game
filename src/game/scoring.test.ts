import { describe, expect, it } from 'vitest'
import { isPangram, scoreWord } from './scoring'

describe('scoreWord (NYT Bee rules)', () => {
  const letters7 = ['C', 'R', 'E', 'A', 'T', 'O', 'R']

  it('scores 4-letter words as 1 point', () => {
    expect(scoreWord('care', letters7)).toBe(1)
  })

  it('scores longer words as 1 point per letter', () => {
    expect(scoreWord('crate', letters7)).toBe(5)
    expect(scoreWord('create', letters7)).toBe(6)
    expect(scoreWord('reactor', letters7)).toBe(7 + 7) // pangram +7
  })

  it('adds +7 for a strict pangram', () => {
    expect(scoreWord('creator', letters7)).toBe(14)
    expect(isPangram('creator', letters7)).toBe(true)
    expect(isPangram('create', letters7)).toBe(false)
  })

  it('returns 0 for words shorter than 4', () => {
    expect(scoreWord('cat', letters7)).toBe(0)
  })

  it('free-repeat pangram uses every unique letter at least once', () => {
    const unique = ['C', 'R', 'E', 'A', 'T', 'O', 'U']
    expect(isPangram('creator', unique, 'free')).toBe(false) // missing U, has R twice ok but no U
    expect(isPangram('outear', unique, 'free')).toBe(false)
    expect(isPangram('outcare', unique, 'free')).toBe(true)
    expect(scoreWord('outcare', unique, 'free')).toBe(7 + 7)
  })
})
