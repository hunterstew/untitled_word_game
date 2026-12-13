import { describe, expect, it } from 'vitest'
import { createDictionary } from './dictionary'
import { findAllValidWords, totalPossibleScore } from './solutions'

const dictionary = createDictionary([
  'cast',
  'east',
  'seat',
  'teat',
  'caste',
  'trace',
  'crate',
  'react',
  'cater',
  'create',
  'doggo',
  'zzzz',
])

describe('findAllValidWords', () => {
  it('returns sorted constructible dictionary words with Bee scores', () => {
    const words = findAllValidWords(['C', 'A', 'S', 'T', 'E'], dictionary)
    expect(words.map((w) => w.word)).toEqual([
      'cast',
      'caste',
      'east',
      'seat',
    ])
    expect(words.find((w) => w.word === 'cast')?.points).toBe(1)
    expect(words.find((w) => w.word === 'caste')?.points).toBe(12) // 5 + pangram 7
    expect(words.find((w) => w.word === 'caste')?.pangram).toBe(true)
  })

  it('excludes words that need unavailable letters', () => {
    const words = findAllValidWords(['C', 'A', 'T', 'E', 'R'], dictionary)
    expect(words.map((w) => w.word)).toEqual([
      'cater',
      'crate',
      'react',
      'trace',
    ])
  })
})

describe('totalPossibleScore', () => {
  it('sums points for every solution word', () => {
    const words = findAllValidWords(['C', 'A', 'S', 'T', 'E'], dictionary)
    expect(totalPossibleScore(words)).toBe(
      words.reduce((sum, w) => sum + w.points, 0),
    )
    expect(totalPossibleScore([])).toBe(0)
  })
})
