import { describe, expect, it } from 'vitest'
import { createDictionary } from './dictionary'
import { summarizeResults, submitWord } from './validate'

const dictionary = createDictionary([
  'cast',
  'cats', // will be filtered if we required no S — createDictionary doesn't strip S
  'east',
  'seat',
  'teas',
  'eats',
  'test',
  'state',
  'taste',
  'caste',
])

// Use a no-S fixture aligned with wordly bee answers for clearer cases
const beeish = createDictionary([
  'cast',
  'east',
  'seat',
  'teat',
  'caste',
  'trace',
  'crate',
  'react',
  'cater',
  'caret',
  'carte',
  'create',
  'tracer',
])

const letters = ['C', 'A', 'S', 'T', 'E']

describe('submitWord', () => {
  it('accepts a valid unused dictionary word and scores it', () => {
    const result = submitWord('cast', {
      letters,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: true,
    })
    expect(result).toEqual({
      ok: true,
      word: 'cast',
      points: 2,
      totalScore: 2,
    })
  })

  it('normalizes case and whitespace', () => {
    const result = submitWord('  CaSt ', {
      letters,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: true,
    })
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.word).toBe('cast')
  })

  it('rejects words that are too short', () => {
    const result = submitWord('cat', {
      letters,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: true,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('too_short')
  })

  it('rejects words not in the dictionary', () => {
    const result = submitWord('caet', {
      letters: ['C', 'A', 'E', 'T', 'R'],
      dictionary: beeish,
      alreadySubmitted: new Set(),
      roundActive: true,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('not_in_dictionary')
  })

  it('rejects words that exceed letter counts', () => {
    const result = submitWord('seats', {
      letters,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: true,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('unavailable_letters')
  })

  it('rejects duplicates for the same player', () => {
    const result = submitWord('cast', {
      letters,
      dictionary,
      alreadySubmitted: new Set(['cast']),
      roundActive: true,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('already_submitted')
  })

  it('rejects submissions after the round ends', () => {
    const result = submitWord('cast', {
      letters,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: false,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('round_over')
  })

  it('accumulates total score across prior words', () => {
    const result = submitWord('caste', {
      letters,
      dictionary,
      alreadySubmitted: new Set(['cast', 'east']),
      roundActive: true,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.points).toBe(4)
      expect(result.totalScore).toBe(8) // 2 + 2 + 4
    }
  })
})

describe('summarizeResults', () => {
  it('computes score, longest, and highest-scoring words', () => {
    const summary = summarizeResults([
      { word: 'cast', points: 2 },
      { word: 'seat', points: 2 },
      { word: 'east', points: 2 },
      { word: 'caste', points: 4 },
    ])
    expect(summary.wordCount).toBe(4)
    expect(summary.score).toBe(10)
    expect(summary.longestWords).toEqual(['caste'])
    expect(summary.highestScoringWords.map((w) => w.word)).toEqual(['caste'])
  })

  it('handles an empty round', () => {
    const summary = summarizeResults([], [], 0)
    expect(summary.words).toEqual([])
    expect(summary.wordCount).toBe(0)
    expect(summary.score).toBe(0)
    expect(summary.maxScore).toBe(0)
    expect(summary.allValidWords).toEqual([])
    expect(summary.longestWords).toEqual([])
    expect(summary.highestScoringWords).toEqual([])
  })

  it('includes max score and found-word set for results', () => {
    const all = [
      { word: 'cast', points: 2 },
      { word: 'caste', points: 4 },
      { word: 'seat', points: 2 },
    ]
    const summary = summarizeResults(
      [{ word: 'cast', points: 2 }],
      all,
      8,
    )
    expect(summary.maxScore).toBe(8)
    expect(summary.foundWordSet.has('cast')).toBe(true)
    expect(summary.foundWordSet.has('caste')).toBe(false)
    expect(summary.allValidWords).toEqual(all)
  })
})
