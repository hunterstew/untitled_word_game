import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { RoomSnapshot } from '../../shared/protocol'
import { useRoom } from '../multiplayer/useRoom'
import { WordGrid } from './WordGrid'

interface MultiplayerRoomProps {
  roomCode: string
  displayName: string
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
  onLeave,
}: MultiplayerRoomProps) {
  const {
    room,
    status,
    error,
    startRound,
    nextRound,
    setReady,
    submitWord,
    lastSubmitMessage,
    lastSubmitOk,
  } = useRoom(roomCode, displayName)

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
  isHost,
  score,
}: {
  name: string
  color: string
  ready?: boolean
  isHost?: boolean
  score?: number
}) {
  return (
    <div className="player-chip">
      <span className="avatar-circle" style={{ background: color }} aria-hidden>
        {name.slice(0, 1).toUpperCase()}
      </span>
      <span className="player-chip-name">
        {name}
        {isHost ? ' · host' : ''}
        {ready ? ' ✓' : ''}
      </span>
      {score != null ? <span className="player-chip-score">{score}</span> : null}
    </div>
  )
}

function LobbyView({
  room,
  onLeave,
  onStart,
}: {
  room: RoomSnapshot
  onLeave: () => void
  onStart: () => void
}) {
  const isHost = room.you.id === room.hostId
  return (
    <section className="screen">
      <button type="button" className="btn ghost back" onClick={onLeave}>
        ← Leave
      </button>
      <p className="eyebrow">Room</p>
      <h1 className="results-title code-title">{room.roomCode}</h1>
      <p className="lede quiet">Share this code — friends join on their device.</p>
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
        <button type="button" className="btn primary" onClick={onStart}>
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
  onReady,
  onNext,
  onLeave,
}: {
  room: RoomSnapshot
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
  const readyCount = room.players.filter((p) => p.ready).length
  const allReady = readyCount === room.players.length && room.players.length > 0

  const solutionItems = (room.allValidWords ?? []).map((w) => ({
    word: w.word,
    points: w.points,
    pangram: w.pangram,
    found: (foundBy[w.word]?.length ?? 0) > 0,
    finders: foundBy[w.word] ?? [],
  }))

  return (
    <section className="screen results-screen">
      <p className="eyebrow">Round over · {room.roomCode}</p>
      <h1 className="results-title">Results</h1>

      <div className="scoreboard">
        {[...room.players]
          .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
          .map((p) => (
            <PlayerChip
              key={p.id}
              name={p.name}
              color={p.color}
              ready={p.ready}
              isHost={p.id === room.hostId}
              score={p.score}
            />
          ))}
      </div>
      <p className="hint ready-summary">
        Ready {readyCount}/{room.players.length}
        {allReady ? ' — everyone is ready' : ''}
      </p>

      <div className="legend player-legend">
        {room.players.map((p) => (
          <span key={p.id} className="legend-player">
            <span className="avatar-circle tiny" style={{ background: p.color }}>
              {p.name.slice(0, 1).toUpperCase()}
            </span>
            {p.name}
          </span>
        ))}
      </div>

      <div className="word-list-panel results">
        <h2 className="panel-title">
          All valid words{' '}
          <span className="count">
            (circles = who found it · muted = nobody)
          </span>
        </h2>
        <ul className="mp-word-list">
          {solutionItems.map((item) => (
            <li key={item.word} className={item.found ? 'found-row' : 'missed-row'}>
              <span className={`word ${item.found ? 'found' : 'missed'}${item.pangram ? ' pangram' : ''}`}>
                {item.word}
                {item.pangram ? ' ★' : ''}
              </span>
              <span className="finder-dots">
                {item.finders.map((id) => {
                  const p = playerById[id]
                  if (!p) return null
                  return (
                    <span
                      key={id}
                      className="avatar-circle tiny"
                      style={{ background: p.color }}
                      title={p.name}
                    >
                      {p.name.slice(0, 1).toUpperCase()}
                    </span>
                  )
                })}
              </span>
              <span className="pts">{item.points}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="cta-stack sticky-cta">
        <button
          type="button"
          className={`btn ${me?.ready ? 'secondary' : 'primary'}`}
          onClick={() => onReady(!me?.ready)}
        >
          {me?.ready ? 'Not ready' : "I'm ready"}
        </button>
        {isHost ? (
          <button type="button" className="btn primary" onClick={onNext}>
            {allReady ? 'Next round' : 'Next round (host can go anytime)'}
          </button>
        ) : (
          <p className="hint">Host starts the next round when ready.</p>
        )}
        <button type="button" className="btn ghost" onClick={onLeave}>
          Leave room
        </button>
      </div>
    </section>
  )
}
