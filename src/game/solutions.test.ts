import { describe, expect, it } from 'vitest'
import { createDictionary } from './dictionary'
import { findAllValidWords, totalPossibleScore } from './solutions'

const dictionary = createDictionary([
  'cat',
  'cats',
  'act',
  'cast',
  'scat',
  'tea',
  'eat',
  'ate',
  'set',
  'seat',
  'east',
  'dog',
  'zzz',
])

describe('findAllValidWords', () => {
  it('returns sorted constructible dictionary words with scores', () => {
    const words = findAllValidWords(['C', 'A', 'T', 'S', 'E'], dictionary)
    expect(words.map((w) => w.word)).toEqual([
      'act',
      'ate',
      'cast',
      'cat',
      'cats',
      'east',
      'eat',
      'scat',
      'seat',
      'set',
      'tea',
    ])
    expect(words.find((w) => w.word === 'cast')?.points).toBe(2)
    expect(words.find((w) => w.word === 'cat')?.points).toBe(1)
  })

  it('excludes words that need unavailable letters', () => {
    const words = findAllValidWords(['C', 'A', 'T'], dictionary)
    expect(words.map((w) => w.word)).toEqual(['act', 'cat'])
  })
})

describe('totalPossibleScore', () => {
  it('sums points for every solution word', () => {
    const words = findAllValidWords(['C', 'A', 'T', 'S', 'E'], dictionary)
    expect(totalPossibleScore(words)).toBe(
      words.reduce((sum, w) => sum + w.points, 0),
    )
    expect(totalPossibleScore([])).toBe(0)
  })
})
