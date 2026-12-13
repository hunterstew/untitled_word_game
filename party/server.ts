import type * as Party from 'partykit/server'
import { generatePlayableLetterPool } from '../src/game/playablePool'
import { isPangram } from '../src/game/scoring'
import { findAllValidWords, totalPossibleScore } from '../src/game/solutions'
import { submitWord } from '../src/game/validate'
import { DICTIONARY_TEXT, SEED_WORDS_TEXT } from './embeddedWords'
import {
  MAX_ROOM_SIZE,
  PLAYER_COLORS,
  ROUND_DURATION_MS,
  type ClientMessage,
  type PlayerPublic,
  type OpenRoomListing,
  type RoomPhase,
  type RoomSnapshot,
  type RoomVisibility,
  type ScoredWordDTO,
  type ServerMessage,
} from '../shared/protocol'
import { DIRECTORY_ROOM_ID } from './directory'

const DICTIONARY = new Set(
  DICTIONARY_TEXT.split(/\n+/).map((w) => w.trim().toLowerCase()).filter(Boolean),
)
const SEEDS = SEED_WORDS_TEXT.split(/\n+/).map((w) => w.trim().toLowerCase()).filter(Boolean)

interface PlayerState {
  id: string
  name: string
  color: string
  ready: boolean
  submitted: ScoredWordDTO[]
  score: number
  /** Points from completed rounds only until results; then includes this round. */
  totalScore: number
  spectating: boolean
}

export default class RoomServer implements Party.Server {
  phase: RoomPhase = 'lobby'
  hostId: string | null = null
  players = new Map<string, PlayerState>()
  letters: string[] = []
  endsAt: number | null = null
  allValidWords: ScoredWordDTO[] = []
  maxScore = 0
  rematchOpen = false
  roundNumber = 0
  visibility: RoomVisibility = 'private'
  roundTimer: ReturnType<typeof setTimeout> | null = null

  constructor(readonly room: Party.Room) {}

  onConnect(_conn: Party.Connection) {
    // Wait for `hello` with display name before counting as a player.
  }

  onClose(conn: Party.Connection) {
    const player = this.players.get(conn.id)
    if (!player) return
    this.players.delete(conn.id)
    if (this.hostId === conn.id) {
      const next = this.players.values().next().value as PlayerState | undefined
      this.hostId = next?.id ?? null
    }
    if (this.players.size === 0) {
      this.resetToLobby()
    }
    this.broadcastSnapshots()
    void this.publishDirectory()
  }

  onMessage(message: string | ArrayBuffer, sender: Party.Connection) {
    if (typeof message !== 'string') return
    let msg: ClientMessage
    try {
      msg = JSON.parse(message) as ClientMessage
    } catch {
      this.send(sender, { type: 'error', message: 'Bad message.' })
      return
    }

    switch (msg.type) {
      case 'hello':
        this.handleHello(sender, msg.name, msg.visibility)
        break
      case 'set_visibility':
        this.handleSetVisibility(sender, msg.visibility)
        break
      case 'start_round':
        this.handleStartRound(sender)
        break
      case 'submit_word':
        this.handleSubmit(sender, msg.word)
        break
      case 'propose_rematch':
        this.handleProposeRematch(sender)
        break
      case 'set_ready':
        this.handleReady(sender, msg.ready)
        break
      case 'next_round':
        this.handleNextRound(sender)
        break
      default:
        this.send(sender, { type: 'error', message: 'Unknown message.' })
    }
  }

  private handleHello(
    conn: Party.Connection,
    rawName: string,
    visibility?: RoomVisibility,
  ) {
    const name = rawName.trim().slice(0, 20)
    if (name.length < 1) {
      this.send(conn, { type: 'error', message: 'Display name required.' })
      return
    }

    const existing = this.players.get(conn.id)
    if (existing) {
      existing.name = name
      this.broadcastSnapshots()
      return
    }

    if (this.players.size >= MAX_ROOM_SIZE) {
      this.send(conn, { type: 'error', message: 'Room is full (max 8).' })
      conn.close()
      return
    }

    const used = new Set([...this.players.values()].map((p) => p.color))
    const color =
      PLAYER_COLORS.find((c) => !used.has(c)) ??
      PLAYER_COLORS[this.players.size % PLAYER_COLORS.length]!
    const player: PlayerState = {
      id: conn.id,
      name,
      color,
      ready: false,
      submitted: [],
      score: 0,
      totalScore: 0,
      spectating: this.phase === 'playing',
    }
    this.players.set(conn.id, player)
    if (!this.hostId) {
      this.hostId = conn.id
      if (visibility === 'open' || visibility === 'private') {
        this.visibility = visibility
      }
    }
    this.broadcastSnapshots()
    void this.publishDirectory()
  }

  private handleSetVisibility(sender: Party.Connection, visibility: RoomVisibility) {
    if (sender.id !== this.hostId) {
      this.send(sender, { type: 'error', message: 'Only the host can change room visibility.' })
      return
    }
    this.visibility = visibility
    this.broadcastSnapshots()
    void this.publishDirectory()
  }

  private handleStartRound(sender: Party.Connection) {
    if (sender.id !== this.hostId) {
      this.send(sender, { type: 'error', message: 'Only the host can start.' })
      return
    }
    if (this.phase === 'playing') return
    if (this.players.size < 1) {
      this.send(sender, { type: 'error', message: 'Need at least one player.' })
      return
    }
    this.beginRound()
    void this.publishDirectory()
  }

  private handleProposeRematch(sender: Party.Connection) {
    if (sender.id !== this.hostId) {
      this.send(sender, { type: 'error', message: 'Only the host can ask to play again.' })
      return
    }
    if (this.phase !== 'results') {
      this.send(sender, { type: 'error', message: 'Wait for results first.' })
      return
    }
    if (this.rematchOpen) return
    this.rematchOpen = true
    for (const p of this.players.values()) p.ready = false
    const host = this.players.get(sender.id)
    if (host) host.ready = true
    this.broadcastSnapshots()
  }

  private handleNextRound(sender: Party.Connection) {
    if (sender.id !== this.hostId) {
      this.send(sender, { type: 'error', message: 'Only the host can start the next round.' })
      return
    }
    if (this.phase === 'lobby') {
      this.beginRound()
      return
    }
    if (this.phase !== 'results') {
      this.send(sender, { type: 'error', message: 'Finish the current round first.' })
      return
    }
    if (!this.rematchOpen) {
      this.send(sender, {
        type: 'error',
        message: 'Ask “Play again?” first so others can opt in.',
      })
      return
    }
    this.beginRound()
  }

  private beginRound() {
    this.clearRoundTimer()
    this.rematchOpen = false
    this.roundNumber += 1
    for (const p of this.players.values()) {
      p.ready = false
      p.submitted = []
      p.score = 0
      p.spectating = false
    }

    const { letters } = generatePlayableLetterPool(DICTIONARY, SEEDS)
    const allValidWords = findAllValidWords(letters, DICTIONARY)
    this.letters = letters
    this.allValidWords = allValidWords
    this.maxScore = totalPossibleScore(allValidWords)
    this.endsAt = Date.now() + ROUND_DURATION_MS
    this.phase = 'playing'

    const delay = Math.max(0, this.endsAt - Date.now())
    this.roundTimer = setTimeout(() => this.endRound(), delay + 50)
    this.broadcastSnapshots()
    void this.publishDirectory()
  }

  private endRound() {
    this.clearRoundTimer()
    if (this.phase !== 'playing') return
    this.phase = 'results'
    this.endsAt = null
    this.rematchOpen = false
    for (const p of this.players.values()) {
      p.ready = false
      p.totalScore += p.score
    }
    this.broadcastSnapshots()
    void this.publishDirectory()
  }

  private handleSubmit(sender: Party.Connection, raw: string) {
    const player = this.players.get(sender.id)
    if (!player) return
    if (player.spectating) {
      this.send(sender, {
        type: 'submit_result',
        ok: false,
        message: 'You’re sitting this round out — you play starting next round.',
      })
      return
    }
    if (this.phase !== 'playing' || !this.endsAt || Date.now() >= this.endsAt) {
      this.send(sender, { type: 'submit_result', ok: false, message: 'The round is over.' })
      if (this.phase === 'playing') this.endRound()
      return
    }

    const already = new Set(player.submitted.map((w) => w.word))
    const result = submitWord(raw, {
      letters: this.letters,
      dictionary: DICTIONARY,
      alreadySubmitted: already,
      roundActive: true,
    })

    if (!result.ok) {
      this.send(sender, { type: 'submit_result', ok: false, message: result.message })
      return
    }

    const pangram = isPangram(result.word, this.letters)
    player.submitted.push({ word: result.word, points: result.points, pangram })
    player.submitted.sort((a, b) => a.word.localeCompare(b.word))
    player.score = result.totalScore

    this.send(sender, {
      type: 'submit_result',
      ok: true,
      word: result.word,
      points: result.points,
      score: player.score,
      pangram,
    })
    // During play, only refresh the submitter's private snapshot pieces via full snapshot to them,
    // and public roster (without others' words) to everyone.
    this.broadcastSnapshots()
  }

  private handleReady(sender: Party.Connection, ready: boolean) {
    const player = this.players.get(sender.id)
    if (!player) return
    if (this.phase !== 'results' || !this.rematchOpen) {
      this.send(sender, {
        type: 'error',
        message: 'Wait for the host to ask “Play again?”',
      })
      return
    }
    player.ready = ready
    this.broadcastSnapshots()
    void this.publishDirectory()
  }

  private resetToLobby() {
    this.clearRoundTimer()
    this.phase = 'lobby'
    this.letters = []
    this.endsAt = null
    this.allValidWords = []
    this.maxScore = 0
    this.rematchOpen = false
    this.roundNumber = 0
    this.visibility = 'private'
    void this.publishDirectory()
  }

  private async publishDirectory() {
    try {
      const directory = this.room.context.parties.directory
      if (!directory) return
      const stub = directory.get(DIRECTORY_ROOM_ID)
      const host = this.players.get(this.hostId ?? '')
      const shouldList =
        this.visibility === 'open' &&
        this.players.size > 0 &&
        this.players.size < MAX_ROOM_SIZE
      const body = shouldList
        ? JSON.stringify({
            code: this.room.id,
            hostName: host?.name ?? 'Host',
            playerCount: this.players.size,
            maxPlayers: MAX_ROOM_SIZE,
            phase: this.phase,
          } satisfies OpenRoomListing)
        : JSON.stringify({ code: this.room.id, remove: true as const })
      await stub.fetch(new Request('http://party/directory', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      }))
    } catch (err) {
      console.error('directory publish failed', err)
    }
  }

  private clearRoundTimer() {
    if (this.roundTimer) {
      clearTimeout(this.roundTimer)
      this.roundTimer = null
    }
  }

  private snapshotFor(viewerId: string): RoomSnapshot {
    const you = this.players.get(viewerId)
    const players: PlayerPublic[] = [...this.players.values()].map((p) => {
      const base: PlayerPublic = {
        id: p.id,
        name: p.name,
        color: p.color,
        ready: p.ready,
        totalScore: p.totalScore,
      }
      if (this.phase === 'results') {
        base.score = p.score
        base.wordCount = p.submitted.length
      }
      return base
    })

    const room: RoomSnapshot = {
      roomCode: this.room.id,
      phase: this.phase,
      visibility: this.visibility,
      hostId: this.hostId ?? '',
      players,
      letters: this.letters,
      endsAt: this.endsAt,
      durationMs: ROUND_DURATION_MS,
      roundNumber: this.roundNumber,
      rematchOpen: this.rematchOpen,
      you: {
        id: viewerId,
        submitted: you?.submitted ?? [],
        score: you?.score ?? 0,
        totalScore: you?.totalScore ?? 0,
        spectating: you?.spectating ?? false,
      },
    }

    if (this.phase === 'results') {
      room.allValidWords = this.allValidWords
      room.maxScore = this.maxScore
      const foundBy: Record<string, string[]> = {}
      for (const p of this.players.values()) {
        for (const w of p.submitted) {
          ;(foundBy[w.word] ??= []).push(p.id)
        }
      }
      room.foundBy = foundBy
    }

    return room
  }

  private broadcastSnapshots() {
    for (const conn of this.room.getConnections()) {
      if (!this.players.has(conn.id)) continue
      this.send(conn, { type: 'snapshot', room: this.snapshotFor(conn.id) })
    }
  }

  private send(conn: Party.Connection, msg: ServerMessage) {
    conn.send(JSON.stringify(msg))
  }
}

RoomServer satisfies Party.Worker
