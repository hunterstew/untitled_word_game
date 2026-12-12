import type { SoloResultsSummary } from '../game/types'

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
          <dd>{summary.score}</dd>
        </div>
        <div>
          <dt>Words</dt>
          <dd>{summary.wordCount}</dd>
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
        <h2 className="panel-title">Words found</h2>
        {summary.words.length === 0 ? (
          <p className="empty-words">No valid words this round.</p>
        ) : (
          <ul className="word-list stacked">
            {[...summary.words]
              .sort((a, b) => b.points - a.points || b.word.length - a.word.length)
              .map((entry) => (
                <li key={entry.word}>
                  <span className="word">{entry.word}</span>
                  <span className="pts">{entry.points} pts</span>
                </li>
              ))}
          </ul>
        )}
      </div>

      <div className="cta-row sticky-cta">
        <button type="button" className="btn primary" onClick={onContinue}>
          Continue
        </button>
      </div>
    </section>
  )
}
