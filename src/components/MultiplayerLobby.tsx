import { useEffect, useState } from 'react'
import type { RoomVisibility } from '../../shared/protocol'
import { randomRoomCode, useOpenRooms } from '../multiplayer/useRoom'

const NAME_KEY = 'shared-letters-display-name'

interface MultiplayerLobbyProps {
  onBack: () => void
  onEnterRoom: (
    roomCode: string,
    displayName: string,
    createVisibility?: RoomVisibility,
  ) => void
}

function phaseLabel(phase: string): string {
  if (phase === 'lobby') return 'waiting to start'
  if (phase === 'playing') return 'round in progress'
  return 'between rounds'
}

export function MultiplayerLobby({ onBack, onEnterRoom }: MultiplayerLobbyProps) {
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '')
  const [joinCode, setJoinCode] = useState('')
  const [mode, setMode] = useState<'pick' | 'join'>('pick')
  const [createOpen, setCreateOpen] = useState(false)
  const [editingName, setEditingName] = useState(
    () => !(localStorage.getItem(NAME_KEY) ?? '').trim(),
  )
  const openRooms = useOpenRooms()

  useEffect(() => {
    if (name.trim()) localStorage.setItem(NAME_KEY, name.trim())
  }, [name])

  const trimmed = name.trim()
  const canGo = trimmed.length > 0
  const remembered = canGo && !editingName

  return (
    <section className="screen lobby-screen">
      <button type="button" className="btn ghost back" onClick={onBack}>
        ← Back
      </button>
      <h1 className="results-title">Play with friends</h1>
      <p className="lede quiet">
        Guest mode — your display name sticks on this device. Max 8 per room.
        Open rooms show up here; private rooms need a code.
      </p>

      {remembered ? (
        <div className="remembered-name">
          <p className="playing-as">
            Playing as <strong>{trimmed}</strong>
          </p>
          <button
            type="button"
            className="btn ghost compact"
            onClick={() => setEditingName(true)}
          >
            Change name
          </button>
        </div>
      ) : (
        <label className="field">
          <span>Display name</span>
          <input
            className="word-input"
            value={name}
            maxLength={20}
            autoComplete="nickname"
            placeholder="Your name"
            autoFocus
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              if (name.trim()) setEditingName(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && name.trim()) setEditingName(false)
            }}
          />
        </label>
      )}

      {mode === 'pick' ? (
        <div className="cta-stack">
          <label className="visibility-toggle">
            <input
              type="checkbox"
              checked={createOpen}
              onChange={(e) => setCreateOpen(e.target.checked)}
            />
            List as an open room (anyone can join from the list)
          </label>
          <button
            type="button"
            className="btn primary"
            disabled={!canGo}
            onClick={() =>
              onEnterRoom(randomRoomCode(), trimmed, createOpen ? 'open' : 'private')
            }
          >
            Create room
          </button>
          <button
            type="button"
            className="btn secondary"
            disabled={!canGo}
            onClick={() => setMode('join')}
          >
            Join a room
          </button>
        </div>
      ) : (
        <div className="cta-stack">
          {openRooms.length > 0 ? (
            <div className="open-room-list">
              <p className="field-label">Open rooms</p>
              {openRooms.map((r) => (
                <button
                  key={r.code}
                  type="button"
                  className="open-room-row"
                  disabled={!canGo}
                  onClick={() => onEnterRoom(r.code, trimmed)}
                >
                  <span className="open-room-code">{r.code}</span>
                  <span className="open-room-meta">
                    {r.hostName} · {r.playerCount}/{r.maxPlayers} · {phaseLabel(r.phase)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="hint">No open rooms waiting — enter a code, or create one.</p>
          )}
          <label className="field">
            <span>Or enter a room code</span>
            <input
              className="word-input"
              value={joinCode}
              maxLength={8}
              autoCapitalize="characters"
              placeholder="abcdef"
              onChange={(e) =>
                setJoinCode(e.target.value.replace(/[^a-zA-Z]/g, '').toLowerCase())
              }
            />
          </label>
          <button
            type="button"
            className="btn primary"
            disabled={!canGo || joinCode.length < 4}
            onClick={() => onEnterRoom(joinCode, trimmed)}
          >
            Join with code
          </button>
          <button type="button" className="btn ghost" onClick={() => setMode('pick')}>
            Cancel
          </button>
        </div>
      )}
    </section>
  )
}
