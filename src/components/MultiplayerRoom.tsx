import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { RoomSnapshot, RoomVisibility } from '../../shared/protocol'
import { useRoom } from '../multiplayer/useRoom'
import { WordGrid, type WordGridItem } from './WordGrid'

interface MultiplayerRoomProps {
  roomCode: string
  displayName: string
  createVisibility?: RoomVisibility | null
  onLeave: () => void
}

function formatTime(ms: number): string {
  const totalSec = Math.ceil(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function MultiplayerRoom({
  roomCode,
  displayName,
  createVisibility = null,
  onLeave,
}: MultiplayerRoomProps) {
  const {
    room,
    status,
    error,
    startRound,
    setVisibility,
    proposeRematch,
    nextRound,
    setReady,
    submitWord,
    lastSubmitMessage,
    lastSubmitOk,
  } = useRoom(roomCode, displayName, createVisibility)

  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (room?.phase !== 'playing' || !room.endsAt) return
    const id = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [room?.phase, room?.endsAt])

  const remainingMs =
    room?.phase === 'playing' && room.endsAt
      ? Math.max(0, room.endsAt - now)
      : 0

  if (status === 'connecting' || (status === 'connected' && !room)) {
    return (
      <section className="screen">
        <p className="lede">Connecting to room…</p>
      </section>
    )
  }

  if (error && !room) {
    return (
      <section className="screen">
        <p className="error-text" role="alert">
          {error}
        </p>
        <button type="button" className="btn primary" onClick={onLeave}>
          Back
        </button>
      </section>
    )
  }

  if (!room) return null

  if (room.phase === 'lobby') {
    return (
      <LobbyView
        room={room}
        onLeave={onLeave}
        onStart={startRound}
        onSetVisibility={setVisibility}
      />
    )
  }

  if (room.phase === 'playing') {
    return (
      <PlayingView
        room={room}
        remainingMs={remainingMs}
        feedback={lastSubmitMessage}
        feedbackOk={lastSubmitOk}
        onSubmit={submitWord}
        onLeave={onLeave}
      />
    )
  }

  return (
    <ResultsView
      room={room}
      onProposeRematch={proposeRematch}
      onReady={setReady}
      onNext={nextRound}
      onLeave={onLeave}
    />
  )
}

function PlayerChip({
  name,
  color,
  ready,
  showReady,
  isHost,
  rank,
  score,
  wordCount,
}: {
  name: string
  color: string
  ready?: boolean
  showReady?: boolean
  isHost?: boolean
  rank?: number
  score?: number
  wordCount?: number
}) {
  return (
    <div className="player-chip">
      {rank != null ? <span className="rank-num">{rank}</span> : null}
      <span className="color-swatch" style={{ background: color }} aria-hidden />
      <span className="player-chip-name">
        {name}
        {isHost ? ' · host' : ''}
        {showReady ? (ready ? ' · in' : ' · …') : ''}
      </span>
      {score != null ? (
        <span className="player-chip-score">
          {score}
          {wordCount != null ? (
            <span className="player-chip-words"> · {wordCount}w</span>
          ) : null}
        </span>
      ) : null}
    </div>
  )
}

function LobbyView({
  room,
  onLeave,
  onStart,
  onSetVisibility,
}: {
  room: RoomSnapshot
  onLeave: () => void
  onStart: () => void
  onSetVisibility: (visibility: RoomVisibility) => void
}) {
  const isHost = room.you.id === room.hostId
  const [copied, setCopied] = useState(false)

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.roomCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="screen">
      <button type="button" className="btn ghost back" onClick={onLeave}>
        ← Leave
      </button>
      <p className="eyebrow">Room</p>
      <h1 className="results-title code-title">{room.roomCode}</h1>
      <p className="lede quiet">
        {room.visibility === 'open'
          ? 'Open room — listed for anyone joining, or share the code.'
          : 'Private room — friends need this code.'}
      </p>
      <button type="button" className="btn secondary compact" onClick={copyCode}>
        {copied ? 'Copied' : 'Copy code'}
      </button>
      {isHost ? (
        <button
          type="button"
          className="btn ghost compact"
          onClick={() =>
            onSetVisibility(room.visibility === 'open' ? 'private' : 'open')
          }
        >
          {room.visibility === 'open' ? 'Make private' : 'Make open'}
        </button>
      ) : null}
      <ul className="player-list">
        {room.players.map((p) => (
          <li key={p.id}>
            <PlayerChip
              name={p.name}
              color={p.color}
              isHost={p.id === room.hostId}
            />
          </li>
        ))}
      </ul>
      {isHost ? (
        <button
          type="button"
          className="btn primary"
          onClick={onStart}
          disabled={room.players.length < 1}
        >
          Start round
        </button>
      ) : (
        <p className="hint">Waiting for host to start…</p>
      )}
    </section>
  )
}

function PlayingView({
  room,
  remainingMs,
  feedback,
  feedbackOk,
  onSubmit,
  onLeave,
}: {
  room: RoomSnapshot
  remainingMs: number
  feedback: string | null
  feedbackOk: boolean | null
  onSubmit: (word: string) => void
  onLeave: () => void
}) {
  const [input, setInput] = useState('')
  const urgent = remainingMs <= 10_000
  const progress = Math.max(0, Math.min(1, remainingMs / room.durationMs))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const value = input.trim()
    if (!value) return
    onSubmit(value)
    setInput('')
  }

  return (
    <section className="screen round-screen">
      <header className="round-top">
        <div className="round-meta">
          <span className="meta-label">{room.roomCode}</span>
          <span className="meta-rules">{room.players.length} players</span>
        </div>
        <div className={`timer ${urgent ? 'urgent' : ''}`}>{formatTime(remainingMs)}</div>
        <div className="score-live">
          <span className="score-value">{room.you.score}</span>
          <span className="score-label">pts</span>
        </div>
      </header>
      <div className="timer-bar">
        <div className="timer-bar-fill" style={{ transform: `scaleX(${progress})` }} />
      </div>
      <div className="letter-pool">
        {room.letters.map((letter, i) => (
          <span key={`${letter}-${i}`} className="letter-tile">
            {letter}
          </span>
        ))}
      </div>
      {room.you.spectating ? (
        <p className="hint">Sitting this round out — you play when the next round starts.</p>
      ) : (
        <>
          <form className="word-form" onSubmit={handleSubmit}>
            <input
              className="word-input"
              value={input}
              onChange={(e) => setInput(e.target.value.replace(/[^a-zA-Z]/g, ''))}
              placeholder="Type a word"
              maxLength={room.letters.length}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="btn primary compact">
              Submit
            </button>
          </form>
          <p
            className={`feedback ${feedbackOk === true ? 'ok' : feedbackOk === false ? 'bad' : ''}`}
          >
            {feedback ?? 'Opponents’ words stay hidden until time’s up.'}
          </p>
        </>
      )}
      <div className="word-list-panel">
        <h2 className="panel-title">
          Your words <span className="count">({room.you.submitted.length})</span>
        </h2>
        <WordGrid
          words={room.you.submitted.map((w) => ({
            word: w.word,
            points: w.points,
            pangram: w.pangram,
          }))}
          showPoints
          emptyMessage="Nothing yet — keep looking."
        />
      </div>
      <button type="button" className="btn ghost" onClick={onLeave}>
        Leave room
      </button>
    </section>
  )
}

function ResultsView({
  room,
  onProposeRematch,
  onReady,
  onNext,
  onLeave,
}: {
  room: RoomSnapshot
  onProposeRematch: () => void
  onReady: (ready: boolean) => void
  onNext: () => void
  onLeave: () => void
}) {
  const isHost = room.you.id === room.hostId
  const me = room.players.find((p) => p.id === room.you.id)
  const foundBy = room.foundBy ?? {}
  const playerById = useMemo(
    () => Object.fromEntries(room.players.map((p) => [p.id, p])),
    [room.players],
  )
  const roundRanked = useMemo(
    () => [...room.players].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)),
    [room.players],
  )
  const overallRanked = useMemo(
    () => [...room.players].sort((a, b) => (b.totalScore ?? 0) - (a.totalScore ?? 0)),
    [room.players],
  )
  const roundWinner = roundRanked[0]
  const overallLeader = overallRanked[0]
  const inCount = room.players.filter((p) => p.ready).length
  const rematchOpen = room.rematchOpen
  const showOverall = room.roundNumber > 1

  const solutionItems: WordGridItem[] = (room.allValidWords ?? []).map((w) => {
    const finderIds = foundBy[w.word] ?? []
    return {
      word: w.word,
      points: w.points,
      pangram: w.pangram,
      found: finderIds.length > 0,
      youFound: finderIds.includes(room.you.id),
      finders: finderIds
        .map((id) => {
          const p = playerById[id]
          return p ? { id: p.id, name: p.name, color: p.color } : null
        })
        .filter((f): f is NonNullable<typeof f> => f != null),
    }
  })

  return (
    <section className="screen results-screen">
      <p className="eyebrow">
        Round {room.roundNumber} · {room.roomCode}
      </p>
      <h1 className="results-title">Results</h1>
      {roundWinner ? (
        <p className="lede quiet winner-line">
          {roundWinner.name} took the round
          {showOverall && overallLeader
            ? ` · ${overallLeader.name} leads overall`
            : ''}
        </p>
      ) : null}

      <div className="letter-pool compact-pool">
        {room.letters.map((letter, i) => (
          <span key={`${letter}-${i}`} className="letter-tile">
            {letter}
          </span>
        ))}
      </div>

      <div className={`ranking-grid${showOverall ? '' : ' single'}`}>
        <div className="ranking-col">
          <h2 className="panel-title">This round</h2>
          <div className="scoreboard">
            {roundRanked.map((p, i) => (
              <PlayerChip
                key={p.id}
                rank={i + 1}
                name={p.name}
                color={p.color}
                ready={p.ready}
                showReady={rematchOpen}
                isHost={p.id === room.hostId}
                score={p.score}
                wordCount={p.wordCount}
              />
            ))}
          </div>
        </div>
        {showOverall ? (
          <div className="ranking-col">
            <h2 className="panel-title">Overall</h2>
            <div className="scoreboard">
              {overallRanked.map((p, i) => (
                <PlayerChip
                  key={p.id}
                  rank={i + 1}
                  name={p.name}
                  color={p.color}
                  isHost={p.id === room.hostId}
                  score={p.totalScore}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <p className="hint your-score-line">
        {room.you.spectating
          ? 'You sat this round out — you’re in for the next one.'
          : `You this round: ${room.you.score}${room.maxScore != null ? ` / ${room.maxScore}` : ''}${showOverall ? ` · overall ${room.you.totalScore}` : ''} · ${room.you.submitted.length} words`}
      </p>

      <div className="legend player-legend">
        {room.players.map((p) => (
          <span key={p.id} className="legend-player">
            <span className="color-swatch" style={{ background: p.color }} />
            {p.name}
          </span>
        ))}
      </div>

      <div className="word-list-panel results">
        <h2 className="panel-title">
          All valid words{' '}
          <span className="count">
            (bold = you · medium = others · muted = nobody · dots = who)
          </span>
        </h2>
        <WordGrid
          words={solutionItems}
          personalHighlight
          showPoints
          emptyMessage="No valid words for this pool."
        />
      </div>

      <div className="cta-stack sticky-cta">
        {!rematchOpen ? (
          isHost ? (
            <button type="button" className="btn primary" onClick={onProposeRematch}>
              Play again?
            </button>
          ) : (
            <p className="hint">Browsing results — host will ask to play again.</p>
          )
        ) : (
          <>
            <p className="hint ready-summary">
              In for next round: {inCount}/{room.players.length}
            </p>
            <button
              type="button"
              className={`btn ${me?.ready ? 'secondary' : 'primary'}`}
              onClick={() => onReady(!me?.ready)}
            >
              {me?.ready ? 'Opt out' : "I'm in"}
            </button>
            {isHost ? (
              <button type="button" className="btn primary" onClick={onNext}>
                Start next round
              </button>
            ) : (
              <p className="hint">Host starts when the group is ready.</p>
            )}
          </>
        )}
        <button type="button" className="btn ghost" onClick={onLeave}>
          Leave room
        </button>
      </div>
    </section>
  )
}
