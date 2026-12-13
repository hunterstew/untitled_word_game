import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { generatePlayableLetterPool } from './playablePool'
import { loadSeedWords } from './seeds'
import { isPangram } from './scoring'
import { findAllValidWords, totalPossibleScore } from './solutions'
import type { ScoredWord, SoloRoundState, SubmitResult } from './types'
import { summarizeResults, submitWord } from './validate'

export const ROUND_DURATION_MS = 90_000

const initialState = (): SoloRoundState => ({
  letters: [],
  phase: 'idle',
  endsAt: null,
  durationMs: ROUND_DURATION_MS,
  submitted: [],
  score: 0,
  allValidWords: [],
  maxScore: 0,
  lastFeedback: null,
  lastFeedbackOk: null,
})

export function useSoloGame(dictionary: ReadonlySet<string> | null) {
  const [state, setState] = useState<SoloRoundState>(initialState)
  const [now, setNow] = useState(() => Date.now())
  const [seedWords, setSeedWords] = useState<string[] | null>(null)
  const [seedError, setSeedError] = useState<string | null>(null)
  const submittedSetRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    let cancelled = false
    loadSeedWords()
      .then((seeds) => {
        if (!cancelled) setSeedWords(seeds)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSeedError(
            err instanceof Error ? err.message : 'Could not load seed words.',
          )
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (state.phase !== 'playing' || state.endsAt == null) return
    const tick = () => {
      const t = Date.now()
      setNow(t)
      if (t >= state.endsAt!) {
        setState((prev) =>
          prev.phase === 'playing' ? { ...prev, phase: 'results' } : prev,
        )
      }
    }
    tick()
    const id = window.setInterval(tick, 200)
    return () => window.clearInterval(id)
  }, [state.phase, state.endsAt])

  const remainingMs = useMemo(() => {
    if (state.phase !== 'playing' || state.endsAt == null) return 0
    return Math.max(0, state.endsAt - now)
  }, [state.phase, state.endsAt, now])

  const startRound = useCallback(() => {
    if (!dictionary || dictionary.size === 0 || !seedWords) return
    const { letters } = generatePlayableLetterPool(dictionary, seedWords)
    const allValidWords = findAllValidWords(letters, dictionary)
    const maxScore = totalPossibleScore(allValidWords)
    submittedSetRef.current = new Set()
    const endsAt = Date.now() + ROUND_DURATION_MS
    setNow(Date.now())
    setState({
      letters,
      phase: 'playing',
      endsAt,
      durationMs: ROUND_DURATION_MS,
      submitted: [],
      score: 0,
      allValidWords,
      maxScore,
      lastFeedback: null,
      lastFeedbackOk: null,
    })
  }, [dictionary, seedWords])

  const trySubmit = useCallback(
    (raw: string): SubmitResult => {
      if (!dictionary) {
        return {
          ok: false,
          reason: 'round_over',
          message: 'Dictionary not ready.',
        }
      }

      const result = submitWord(raw, {
        letters: state.letters,
        dictionary,
        alreadySubmitted: submittedSetRef.current,
        roundActive: state.phase === 'playing',
      })

      if (!result.ok) {
        setState((prev) => ({
          ...prev,
          lastFeedback: result.message,
          lastFeedbackOk: false,
        }))
        return result
      }

      const pangram = isPangram(result.word, state.letters)
      const entry: ScoredWord = {
        word: result.word,
        points: result.points,
        pangram,
      }
      submittedSetRef.current.add(result.word)
      setState((prev) => {
        const submitted = [...prev.submitted, entry].sort((a, b) =>
          a.word.localeCompare(b.word),
        )
        const pangramLabel = pangram ? ' · Pangram!' : ''
        return {
          ...prev,
          submitted,
          score: prev.score + result.points,
          lastFeedback: `+${result.points} · ${result.word.toUpperCase()}${pangramLabel}`,
          lastFeedbackOk: true,
        }
      })
      return result
    },
    [dictionary, state.letters, state.phase],
  )

  const results = useMemo(
    () =>
      summarizeResults(state.submitted, state.allValidWords, state.maxScore),
    [state.submitted, state.allValidWords, state.maxScore],
  )

  return {
    state,
    remainingMs,
    results,
    startRound,
    trySubmit,
    ready: dictionary != null && seedWords != null,
    seedError,
  }
}
