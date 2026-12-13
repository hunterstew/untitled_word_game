import { useMemo } from 'react'

export interface WordFinder {
  id: string
  name: string
  color: string
}

export interface WordGridItem {
  word: string
  points?: number
  /** Solo / simple: whether this player (or anyone) found it. */
  found?: boolean
  /** Multiplayer: you personally found it → full bold. */
  youFound?: boolean
  /** Multiplayer: who found it (tiny color pills). */
  finders?: WordFinder[]
  pangram?: boolean
}

interface WordGridProps {
  words: WordGridItem[]
  /** When true, found words render bold; missed words regular (solo). */
  highlightFound?: boolean
  /**
   * Multiplayer weight: you = full bold, others-only = medium, nobody = muted.
   * Implies letter columns still work the same.
   */
  personalHighlight?: boolean
  showPoints?: boolean
  emptyMessage?: string
}

function groupByInitial(words: WordGridItem[]): [string, WordGridItem[]][] {
  const groups = new Map<string, WordGridItem[]>()
  for (const item of words) {
    const key = item.word[0]?.toUpperCase() ?? '#'
    const list = groups.get(key)
    if (list) list.push(item)
    else groups.set(key, [item])
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))
}

/**
 * Alphabetical word display.
 * Wide screens: one column per starting letter when there are multiple initials.
 * Narrow / single-initial: two-column alpha flow.
 */
export function WordGrid({
  words,
  highlightFound = false,
  personalHighlight = false,
  showPoints = false,
  emptyMessage = 'Nothing yet.',
}: WordGridProps) {
  const sorted = useMemo(
    () => [...words].sort((a, b) => a.word.localeCompare(b.word)),
    [words],
  )
  const groups = useMemo(() => groupByInitial(sorted), [sorted])
  const useLetterColumns = groups.length >= 2

  if (sorted.length === 0) {
    return <p className="empty-words">{emptyMessage}</p>
  }

  if (useLetterColumns) {
    return (
      <div
        className="word-grid letter-columns"
        style={{ ['--col-count' as string]: Math.min(groups.length, 6) }}
      >
        {groups.map(([letter, items]) => (
          <div key={letter} className="word-grid-col">
            <div className="word-grid-col-label" aria-hidden="true">
              {letter}
            </div>
            <ul className="word-grid-list">
              {items.map((item) => (
                <WordRow
                  key={item.word}
                  item={item}
                  highlightFound={highlightFound}
                  personalHighlight={personalHighlight}
                  showPoints={showPoints}
                />
              ))}
            </ul>
          </div>
        ))}
      </div>
    )
  }

  return (
    <ul className="word-grid two-col">
      {sorted.map((item) => (
        <WordRow
          key={item.word}
          item={item}
          highlightFound={highlightFound}
          personalHighlight={personalHighlight}
          showPoints={showPoints}
        />
      ))}
    </ul>
  )
}

function weightClass(
  item: WordGridItem,
  highlightFound: boolean,
  personalHighlight: boolean,
): string {
  if (personalHighlight) {
    if (item.youFound) return 'found'
    if ((item.finders?.length ?? 0) > 0) return 'others'
    return 'missed'
  }
  if (highlightFound && item.found === false) return 'missed'
  if (highlightFound) return 'found'
  return ''
}

function WordRow({
  item,
  highlightFound,
  personalHighlight,
  showPoints,
}: {
  item: WordGridItem
  highlightFound: boolean
  personalHighlight: boolean
  showPoints: boolean
}) {
  const weight = weightClass(item, highlightFound, personalHighlight)
  const classes = ['word']
  if (weight) classes.push(weight)
  if (item.pangram) classes.push('pangram')

  const finders = item.finders ?? []
  const finderLabel =
    finders.length > 0
      ? `Found by ${finders.map((f) => f.name).join(', ')}`
      : undefined
  const showPts =
    showPoints &&
    item.points != null &&
    (weight !== 'missed' || !highlightFound || personalHighlight)

  return (
    <li>
      <span className={classes.join(' ')}>
        {item.word}
        {item.pangram ? ' ★' : ''}
      </span>
      {finders.length > 0 ? (
        <span className="finder-pills" title={finderLabel} aria-label={finderLabel}>
          {finders.map((f) => (
            <span
              key={f.id}
              className="finder-pill"
              style={{ background: f.color }}
            />
          ))}
        </span>
      ) : null}
      {showPts && item.points != null ? (
        <span className="pts">
          {weight === 'missed' && (highlightFound || personalHighlight)
            ? item.points
            : `+${item.points}`}
        </span>
      ) : null}
    </li>
  )
}
