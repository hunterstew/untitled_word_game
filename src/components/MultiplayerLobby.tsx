import { useEffect, useState } from 'react'
import { randomRoomCode } from '../multiplayer/useRoom'

const NAME_KEY = 'shared-letters-display-name'

interface MultiplayerLobbyProps {
  onBack: () => void
  onEnterRoom: (roomCode: string, displayName: string) => void
}

export function MultiplayerLobby({ onBack, onEnterRoom }: MultiplayerLobbyProps) {
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '')
  const [joinCode, setJoinCode] = useState('')
  const [mode, setMode] = useState<'pick' | 'join'>('pick')
  const [editingName, setEditingName] = useState(
    () => !(localStorage.getItem(NAME_KEY) ?? '').trim(),
  )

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
        Guest mode — your display name sticks on this device (not an account).
        Max 8 players per room.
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
          <button
            type="button"
            className="btn primary"
            disabled={!canGo}
            onClick={() => onEnterRoom(randomRoomCode(), trimmed)}
          >
            Create room
          </button>
          <button
            type="button"
            className="btn secondary"
            disabled={!canGo}
            onClick={() => setMode('join')}
          >
            Join with code
          </button>
        </div>
      ) : (
        <div className="cta-stack">
          <label className="field">
            <span>Room code</span>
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
            Join room
          </button>
          <button type="button" className="btn ghost" onClick={() => setMode('pick')}>
            Cancel
          </button>
        </div>
      )}
    </section>
  )
}
