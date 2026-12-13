import { describe, expect, it } from 'vitest'
import { createDictionary } from './dictionary'
import { summarizeResults, submitWord } from './validate'

const dictionary = createDictionary([
  'cast',
  'cats',
  'east',
  'seat',
  'teas',
  'eats',
  'test',
  'state',
  'taste',
  'caste',
])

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
  it('accepts a valid unused dictionary word and scores it Bee-style', () => {
    const result = submitWord('cast', {
      letters,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: true,
    })
    expect(result).toEqual({
      ok: true,
      word: 'cast',
      points: 1,
      totalScore: 1,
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
    // "seat" is not a pangram on C,A,S,T,E (unused C)
    const result = submitWord('seat', {
      letters,
      dictionary,
      alreadySubmitted: new Set(['cast', 'east']),
      roundActive: true,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.points).toBe(1)
      expect(result.totalScore).toBe(3)
    }
  })

  it('awards pangram bonus when the word uses every tile', () => {
    const pool = ['C', 'A', 'S', 'T', 'E']
    const result = submitWord('caste', {
      letters: pool,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: true,
    })
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.points).toBe(5 + 7)
  })
})

describe('summarizeResults', () => {
  it('computes score, longest, and highest-scoring words', () => {
    const summary = summarizeResults([
      { word: 'cast', points: 1 },
      { word: 'seat', points: 1 },
      { word: 'east', points: 1 },
      { word: 'caste', points: 12, pangram: true },
    ])
    expect(summary.wordCount).toBe(4)
    expect(summary.score).toBe(15)
    expect(summary.longestWords).toEqual(['caste'])
    expect(summary.highestScoringWords.map((w) => w.word)).toEqual(['caste'])
  })

  it('handles an empty round', () => {
    const summary = summarizeResults([], [], 0)
    expect(summary.words).toEqual([])
    expect(summary.wordCount).toBe(0)
    expect(summary.score).toBe(0)
    expect(summary.maxScore).toBe(0)
  })

  it('includes max score and found-word set for results', () => {
    const all = [
      { word: 'cast', points: 1 },
      { word: 'caste', points: 12, pangram: true },
      { word: 'seat', points: 1 },
    ]
    const summary = summarizeResults([{ word: 'cast', points: 1 }], all, 14)
    expect(summary.maxScore).toBe(14)
    expect(summary.foundWordSet.has('cast')).toBe(true)
    expect(summary.foundWordSet.has('caste')).toBe(false)
  })
})
