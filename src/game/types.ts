export type RoundPhase = 'idle' | 'playing' | 'results'

export type RejectReason =
  | 'too_short'
  | 'not_in_dictionary'
  | 'unavailable_letters'
  | 'already_submitted'
  | 'round_over'

export interface ScoredWord {
  word: string
  points: number
  pangram?: boolean
}

export interface SubmitSuccess {
  ok: true
  word: string
  points: number
  totalScore: number
}

export interface SubmitFailure {
  ok: false
  reason: RejectReason
  message: string
}

export type SubmitResult = SubmitSuccess | SubmitFailure

export interface SoloRoundState {
  letters: string[]
  phase: RoundPhase
  endsAt: number | null
  durationMs: number
  submitted: ScoredWord[]
  score: number
  /** Every dictionary word makeable from this round's letters (A–Z). */
  allValidWords: ScoredWord[]
  maxScore: number
  lastFeedback: string | null
  lastFeedbackOk: boolean | null
}

export interface SoloResultsSummary {
  words: ScoredWord[]
  wordCount: number
  score: number
  maxScore: number
  allValidWords: ScoredWord[]
  foundWordSet: ReadonlySet<string>
  longestWords: string[]
  highestScoringWords: ScoredWord[]
}
