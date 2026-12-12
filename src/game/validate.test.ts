import { describe, expect, it } from 'vitest'
import { createDictionary } from './dictionary'
import { summarizeResults, submitWord } from './validate'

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
  'test',
])

const letters = ['C', 'A', 'T', 'S', 'E']

describe('submitWord', () => {
  it('accepts a valid unused dictionary word and scores it', () => {
    const result = submitWord('cat', {
      letters,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: true,
    })
    expect(result).toEqual({
      ok: true,
      word: 'cat',
      points: 1,
      totalScore: 1,
    })
  })

  it('normalizes case and whitespace', () => {
    const result = submitWord('  CaT ', {
      letters,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: true,
    })
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.word).toBe('cat')
  })

  it('rejects words that are too short', () => {
    const result = submitWord('at', {
      letters,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: true,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('too_short')
  })

  it('rejects words not in the dictionary', () => {
    // "cae" is buildable from the pool but not in the fixture dictionary
    const result = submitWord('cae', {
      letters,
      dictionary,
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
    const result = submitWord('cat', {
      letters,
      dictionary,
      alreadySubmitted: new Set(['cat']),
      roundActive: true,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('already_submitted')
  })

  it('rejects submissions after the round ends', () => {
    const result = submitWord('cat', {
      letters,
      dictionary,
      alreadySubmitted: new Set(),
      roundActive: false,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('round_over')
  })

  it('accumulates total score across prior words', () => {
    const result = submitWord('cast', {
      letters,
      dictionary,
      alreadySubmitted: new Set(['cat', 'tea']),
      roundActive: true,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.points).toBe(2)
      expect(result.totalScore).toBe(4) // 1 + 1 + 2
    }
  })
})

describe('summarizeResults', () => {
  it('computes score, longest, and highest-scoring words', () => {
    const summary = summarizeResults([
      { word: 'cat', points: 1 },
      { word: 'seat', points: 2 },
      { word: 'east', points: 2 },
      { word: 'test', points: 2 },
    ])
    expect(summary.wordCount).toBe(4)
    expect(summary.score).toBe(7)
    expect(summary.longestWords.sort()).toEqual(['east', 'seat', 'test'])
    expect(summary.highestScoringWords.map((w) => w.word).sort()).toEqual([
      'east',
      'seat',
      'test',
    ])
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
      { word: 'cat', points: 1 },
      { word: 'cast', points: 2 },
      { word: 'seat', points: 2 },
    ]
    const summary = summarizeResults(
      [{ word: 'cat', points: 1 }],
      all,
      5,
    )
    expect(summary.maxScore).toBe(5)
    expect(summary.foundWordSet.has('cat')).toBe(true)
    expect(summary.foundWordSet.has('cast')).toBe(false)
    expect(summary.allValidWords).toEqual(all)
  })
})
