import { describe, expect, it } from 'vitest'
import { createDictionary } from './dictionary'
import { generatePlayableLetterPool } from './playablePool'
import {
  createSeedWords,
  filterPangramSeeds,
  poolFromSeed,
} from './seeds'
import { canMakeFromLetters, countLetters } from './letters'
import { findAllValidWords } from './solutions'

const seeds = createSeedWords([
  'creator', // 7
  'reactor', // 7
  'caterer', // 7 with repeat e,r
  'creature', // 8
  'recreate', // 8
  'triangle', // 8
  'planet', // 6 — ignored for 7/8 pools
])

const dictionary = createDictionary([
  ...seeds,
  'trace',
  'crate',
  'react',
  'cater',
  'create',
  'react',
  'actor',
  'react',
  'caret',
  'carte',
  'react',
  'erect',
  'terra',
  'rater',
  'crater',
  'tracer',
  'create',
  'reacted',
  'caterer',
  'reactor',
  'creator',
  'creature',
  'recreate',
  'triangle',
  'alerting',
  'altering',
  'integral',
  'relating',
  'tanglier',
])

describe('filterPangramSeeds / poolFromSeed', () => {
  it('strict mode keeps exact-length seeds and preserves multiset tiles', () => {
    expect(filterPangramSeeds(seeds, 7, 'strict').sort()).toEqual([
      'caterer',
      'creator',
      'reactor',
    ])
    expect(poolFromSeed('caterer', 'strict').sort().join('')).toBe(
      'ACEERRT'.split('').sort().join(''),
    )
  })

  it('free mode keeps seeds with exactly N unique letters', () => {
    // caterer → C,A,T,E,R (5). blanket → B,L,A,N,K,E,T (7).
    expect(filterPangramSeeds(['caterer', 'blanket'], 7, 'free')).toEqual([
      'blanket',
    ])
    expect(poolFromSeed('blanket', 'free').sort().join('')).toBe('ABEKLNT')
  })
})

describe('generatePlayableLetterPool', () => {
  it('always includes a strict pangram (seed uses every tile)', () => {
    let seed = 1
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    for (let i = 0; i < 12; i += 1) {
      const size = i % 2 === 0 ? 7 : 8
      const result = generatePlayableLetterPool(dictionary, seeds, {
        size,
        letterReuse: 'strict',
        random,
        minWords: 3,
      })
      expect(result.letters).toHaveLength(size)
      expect(result.pangramSeed).toHaveLength(size)
      const counts = countLetters(result.letters)
      expect(canMakeFromLetters(result.pangramSeed, counts)).toBe(true)
      expect(result.pangramSeed.length).toBe(result.letters.length)
      const answers = findAllValidWords(result.letters, dictionary)
      expect(answers.some((w) => w.word === result.pangramSeed)).toBe(true)
    }
  })
})
