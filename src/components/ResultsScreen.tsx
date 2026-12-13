import type { SoloResultsSummary } from '../game/types'
import { WordGrid } from './WordGrid'

interface ResultsScreenProps {
  summary: SoloResultsSummary
  letters: string[]
  onContinue: () => void
}

export function ResultsScreen({
  summary,
  letters,
  onContinue,
}: ResultsScreenProps) {
  const solutionItems = summary.allValidWords.map((w) => ({
    word: w.word,
    points: w.points,
    found: summary.foundWordSet.has(w.word),
    pangram: w.pangram,
  }))

  return (
    <section className="screen results-screen">
      <header className="results-header">
        <p className="eyebrow">Round over</p>
        <h1 className="results-title">Your results</h1>
        <p className="lede quiet">
          Stay as long as you like — continue when you want another round.
        </p>
      </header>

      <div className="letter-pool compact" aria-label={`Letters were: ${letters.join(', ')}`}>
        {letters.map((letter, i) => (
          <span key={`${letter}-${i}`} className="letter-tile small">
            {letter}
          </span>
        ))}
      </div>

      <dl className="stat-row">
        <div>
          <dt>Score</dt>
          <dd>
            {summary.score}
            <span className="score-over">/{summary.maxScore}</span>
          </dd>
        </div>
        <div>
          <dt>Words</dt>
          <dd>
            {summary.wordCount}
            <span className="score-over">/{summary.allValidWords.length}</span>
          </dd>
        </div>
        <div>
          <dt>Longest</dt>
          <dd>
            {summary.longestWords.length
              ? summary.longestWords.map((w) => w.toUpperCase()).join(', ')
              : '—'}
          </dd>
        </div>
        <div>
          <dt>Top score</dt>
          <dd>
            {summary.highestScoringWords.length
              ? summary.highestScoringWords
                  .map((w) => `${w.word.toUpperCase()} (${w.points})`)
                  .join(', ')
              : '—'}
          </dd>
        </div>
      </dl>

      <div className="word-list-panel results">
        <h2 className="panel-title">
          All valid words{' '}
          <span className="count">
            ({summary.wordCount}/{summary.allValidWords.length} found)
          </span>
        </h2>
        <p className="legend">
          <span className="word found">Found</span>
          <span className="word missed">Missed</span>
        </p>
        <WordGrid
          words={solutionItems}
          highlightFound
          showPoints
          emptyMessage="No valid words for this letter pool."
        />
      </div>

      <div className="cta-row sticky-cta">
        <button type="button" className="btn primary" onClick={onContinue}>
          Continue
        </button>
      </div>
    </section>
  )
}
