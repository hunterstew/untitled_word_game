interface HomeScreenProps {
  dictionaryReady: boolean
  dictionaryError: string | null
  onPlaySolo: () => void
}

export function HomeScreen({
  dictionaryReady,
  dictionaryError,
  onPlaySolo,
}: HomeScreenProps) {
  return (
    <section className="screen home-screen">
      <div className="home-atmosphere" aria-hidden="true" />
      <div className="home-content">
        <p className="eyebrow">Word finding · same letters</p>
        <h1 className="brand">Shared Letters</h1>
        <p className="lede">
          Find as many words as you can from one shared pool before time runs
          out.
        </p>
        <div className="cta-row">
          <button
            type="button"
            className="btn primary"
            onClick={onPlaySolo}
            disabled={!dictionaryReady}
          >
            {dictionaryReady ? 'Play Solo' : 'Loading dictionary…'}
          </button>
        </div>
        {dictionaryError ? (
          <p className="error-text" role="alert">
            {dictionaryError}
          </p>
        ) : (
          <p className="hint">90 seconds · 7–8 letters · no account needed</p>
        )}
      </div>
    </section>
  )
}
