import { useEffect, useState } from 'react'
import { HomeScreen } from './components/HomeScreen'
import { MultiplayerLobby } from './components/MultiplayerLobby'
import { MultiplayerRoom } from './components/MultiplayerRoom'
import { ResultsScreen } from './components/ResultsScreen'
import { RoundScreen } from './components/RoundScreen'
import { loadDictionary } from './game/dictionary'
import { useSoloGame } from './game/useSoloGame'
import type { RoomVisibility } from '../shared/protocol'
import './App.css'

type View = 'home' | 'solo-round' | 'solo-results' | 'mp-lobby' | 'mp-room'

export default function App() {
  const [dictionary, setDictionary] = useState<Set<string> | null>(null)
  const [dictionaryError, setDictionaryError] = useState<string | null>(null)
  const [view, setView] = useState<View>('home')
  const [mpRoom, setMpRoom] = useState<string | null>(null)
  const [mpName, setMpName] = useState<string | null>(null)
  const [mpCreateVisibility, setMpCreateVisibility] = useState<RoomVisibility | null>(
    null,
  )
  const game = useSoloGame(dictionary)

  useEffect(() => {
    let cancelled = false
    loadDictionary()
      .then((dict) => {
        if (!cancelled) setDictionary(dict)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setDictionaryError(
            err instanceof Error ? err.message : 'Could not load dictionary.',
          )
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (game.state.phase === 'results' && view === 'solo-round') {
      setView('solo-results')
    }
  }, [game.state.phase, view])

  const playSolo = () => {
    game.startRound()
    setView('solo-round')
  }

  const continueSolo = () => {
    game.startRound()
    setView('solo-round')
  }

  return (
    <div className="app-shell">
      {view === 'home' && (
        <HomeScreen
          dictionaryReady={game.ready}
          dictionaryError={dictionaryError ?? game.seedError}
          onPlaySolo={playSolo}
          onPlayFriends={() => setView('mp-lobby')}
        />
      )}
      {view === 'solo-round' && game.state.phase === 'playing' && (
        <RoundScreen
          letters={game.state.letters}
          remainingMs={game.remainingMs}
          durationMs={game.state.durationMs}
          score={game.state.score}
          submitted={game.state.submitted}
          feedback={game.state.lastFeedback}
          feedbackOk={game.state.lastFeedbackOk}
          onSubmit={game.trySubmit}
        />
      )}
      {view === 'solo-results' && (
        <ResultsScreen
          summary={game.results}
          letters={game.state.letters}
          onContinue={continueSolo}
        />
      )}
      {view === 'mp-lobby' && (
        <MultiplayerLobby
          onBack={() => setView('home')}
          onEnterRoom={(code, name, visibility) => {
            setMpRoom(code)
            setMpName(name)
            setMpCreateVisibility(visibility ?? null)
            setView('mp-room')
          }}
        />
      )}
      {view === 'mp-room' && mpRoom && mpName && (
        <MultiplayerRoom
          roomCode={mpRoom}
          displayName={mpName}
          createVisibility={mpCreateVisibility}
          onLeave={() => {
            setMpRoom(null)
            setMpCreateVisibility(null)
            setView('home')
          }}
        />
      )}
    </div>
  )
}
