import { useEffect, useState } from 'react'
import { HomeScreen } from './components/HomeScreen'
import { ResultsScreen } from './components/ResultsScreen'
import { RoundScreen } from './components/RoundScreen'
import { loadDictionary } from './game/dictionary'
import { useSoloGame } from './game/useSoloGame'
import './App.css'

type View = 'home' | 'round' | 'results'

export default function App() {
  const [dictionary, setDictionary] = useState<Set<string> | null>(null)
  const [dictionaryError, setDictionaryError] = useState<string | null>(null)
  const [view, setView] = useState<View>('home')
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
    if (game.state.phase === 'results' && view === 'round') {
      setView('results')
    }
  }, [game.state.phase, view])

  const playSolo = () => {
    game.startRound()
    setView('round')
  }

  const continueSolo = () => {
    game.startRound()
    setView('round')
  }

  return (
    <div className="app-shell">
      {view === 'home' && (
        <HomeScreen
          dictionaryReady={game.ready}
          dictionaryError={dictionaryError ?? game.seedError}
          onPlaySolo={playSolo}
        />
      )}
      {view === 'round' && game.state.phase === 'playing' && (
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
      {view === 'results' && (
        <ResultsScreen
          summary={game.results}
          letters={game.state.letters}
          onContinue={continueSolo}
        />
      )}
    </div>
  )
}
