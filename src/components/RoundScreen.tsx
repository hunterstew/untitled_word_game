import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { ScoredWord } from '../game/types'

interface RoundScreenProps {
  letters: string[]
  remainingMs: number
  durationMs: number
  score: number
  submitted: ScoredWord[]
  feedback: string | null
  feedbackOk: boolean | null
  onSubmit: (word: string) => { ok: boolean }
}

function formatTime(ms: number): string {
  const totalSec = Math.ceil(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function RoundScreen({
  letters,
  remainingMs,
  durationMs,
  score,
  submitted,
  feedback,
  feedbackOk,
  onSubmit,
}: RoundScreenProps) {
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const urgent = remainingMs <= 10_000

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const value = input.trim()
    if (!value) return
    const result = onSubmit(value)
    if (result.ok) setInput('')
    else {
      // Keep text so the player can edit; select for quick replace
      inputRef.current?.select()
    }
  }

  const progress = Math.max(0, Math.min(1, remainingMs / durationMs))

  return (
    <section className="screen round-screen">
      <header className="round-top">
        <div className="round-meta">
          <span className="meta-label">Solo round</span>
          <span className="meta-rules">3+ letters · length scoring</span>
        </div>
        <div
          className={`timer ${urgent ? 'urgent' : ''}`}
          aria-live="polite"
          aria-atomic="true"
        >
          {formatTime(remainingMs)}
        </div>
        <div className="score-live" aria-live="polite">
          <span className="score-value">{score}</span>
          <span className="score-label">pts</span>
        </div>
      </header>

      <div
        className="timer-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div className="timer-bar-fill" style={{ transform: `scaleX(${progress})` }} />
      </div>

      <div className="letter-pool" aria-label={`Letters: ${letters.join(', ')}`}>
        {letters.map((letter, i) => (
          <span
            key={`${letter}-${i}`}
            className="letter-tile"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            {letter}
          </span>
        ))}
      </div>

      <form className="word-form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="word-input">
          Enter a word
        </label>
        <input
          id="word-input"
          ref={inputRef}
          className="word-input"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={input}
          onChange={(e) => setInput(e.target.value.replace(/[^a-zA-Z]/g, ''))}
          placeholder="Type a word"
          maxLength={letters.length}
        />
        <button type="submit" className="btn primary compact">
          Submit
        </button>
      </form>

      <p
        className={`feedback ${feedbackOk === true ? 'ok' : feedbackOk === false ? 'bad' : ''}`}
        role="status"
        aria-live="polite"
      >
        {feedback ?? 'Find words of 3 or more letters.'}
      </p>

      <div className="word-list-panel">
        <h2 className="panel-title">
          Your words <span className="count">({submitted.length})</span>
        </h2>
        {submitted.length === 0 ? (
          <p className="empty-words">Nothing yet — keep looking.</p>
        ) : (
          <ul className="word-list">
            {[...submitted].reverse().map((entry) => (
              <li key={entry.word}>
                <span className="word">{entry.word}</span>
                <span className="pts">+{entry.points}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
