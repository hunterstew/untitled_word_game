import { canMakeFromLetters, countLetters, type LetterCounts } from './letters'
import { isPangram, MIN_WORD_LENGTH, scoreWord } from './scoring'
import type { RejectReason, ScoredWord, SubmitResult } from './types'

export interface ValidateContext {
  letters: string[]
  dictionary: ReadonlySet<string>
  alreadySubmitted: ReadonlySet<string>
  roundActive: boolean
}

const MESSAGES: Record<RejectReason, string> = {
  too_short: `Words must be at least ${MIN_WORD_LENGTH} letters.`,
  not_in_dictionary: 'Not in the dictionary.',
  unavailable_letters: "Can't make that word from these letters.",
  already_submitted: 'You already found that word.',
  round_over: 'The round is over.',
}

export function normalizeWord(input: string): string {
  return input.trim().toLowerCase()
}

export function rejectReasonFor(
  word: string,
  ctx: ValidateContext,
  poolCounts?: LetterCounts,
): RejectReason | null {
  if (!ctx.roundActive) return 'round_over'
  if (word.length < MIN_WORD_LENGTH) return 'too_short'
  if (ctx.alreadySubmitted.has(word)) return 'already_submitted'
  const counts = poolCounts ?? countLetters(ctx.letters)
  if (!canMakeFromLetters(word, counts)) return 'unavailable_letters'
  if (!ctx.dictionary.has(word)) return 'not_in_dictionary'
  return null
}

export function submitWord(
  rawInput: string,
  ctx: ValidateContext,
): SubmitResult {
  const word = normalizeWord(rawInput)
  const reason = rejectReasonFor(word, ctx)
  if (reason) {
    return { ok: false, reason, message: MESSAGES[reason] }
  }

  const points = scoreWord(word, ctx.letters)
  const priorScore = [...ctx.alreadySubmitted].reduce(
    (sum, w) => sum + scoreWord(w, ctx.letters),
    0,
  )

  return {
    ok: true,
    word,
    points,
    totalScore: priorScore + points,
  }
}

export function summarizeResults(
  words: ScoredWord[],
  allValidWords: ScoredWord[] = [],
  maxScore = 0,
) {
  const foundWordSet = new Set(words.map((w) => w.word))

  if (words.length === 0) {
    return {
      words,
      wordCount: 0,
      score: 0,
      maxScore,
      allValidWords,
      foundWordSet,
      longestWords: [] as string[],
      highestScoringWords: [] as ScoredWord[],
    }
  }

  const score = words.reduce((sum, w) => sum + w.points, 0)
  const maxLen = Math.max(...words.map((w) => w.word.length))
  const maxPoints = Math.max(...words.map((w) => w.points))
  const longestWords = words
    .filter((w) => w.word.length === maxLen)
    .map((w) => w.word)
  const highestScoringWords = words.filter((w) => w.points === maxPoints)

  return {
    words,
    wordCount: words.length,
    score,
    maxScore,
    allValidWords,
    foundWordSet,
    longestWords,
    highestScoringWords,
  }
}
