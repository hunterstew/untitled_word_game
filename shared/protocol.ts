/** Shared client ↔ PartyKit room protocol (no Node/DOM APIs). */

export const MAX_ROOM_SIZE = 8
export const ROUND_DURATION_MS = 90_000
export const PLAYER_COLORS = [
  '#2e8b7e',
  '#c98a3a',
  '#3b6ea5',
  '#9b4d6c',
  '#5a7d3a',
  '#7a5cbf',
  '#b85c38',
  '#2f6f8f',
] as const

export type RoomPhase = 'lobby' | 'playing' | 'results'
export type RoomVisibility = 'open' | 'private'

export interface PlayerPublic {
  id: string
  name: string
  color: string
  /** Opted in for next round (only meaningful when rematchOpen). */
  ready: boolean
  /** This round’s score (results phase). */
  score?: number
  wordCount?: number
  /** Session total across completed rounds (includes this round in results). */
  totalScore?: number
}

export interface ScoredWordDTO {
  word: string
  points: number
  pangram?: boolean
}

export interface OpenRoomListing {
  code: string
  hostName: string
  playerCount: number
  maxPlayers: number
  phase: RoomPhase
}

export interface RoomSnapshot {
  roomCode: string
  phase: RoomPhase
  visibility: RoomVisibility
  hostId: string
  players: PlayerPublic[]
  letters: string[]
  endsAt: number | null
  durationMs: number
  /** 1-based; 0 before the first round starts. */
  roundNumber: number
  /**
   * Results: host has asked “Play again?” and players may opt in.
   * False while everyone is still browsing the board.
   */
  rematchOpen: boolean
  /** Present in results: every valid word for the pool. */
  allValidWords?: ScoredWordDTO[]
  maxScore?: number
  /**
   * Results only: word → player ids who found it.
   * During play, omitted for others; you get your own list via `you`.
   */
  foundBy?: Record<string, string[]>
  /** Your private view */
  you: {
    id: string
    submitted: ScoredWordDTO[]
    score: number
    totalScore: number
    /** Joined mid-round; cannot submit until the next round starts. */
    spectating: boolean
  }
}

export type ClientMessage =
  | { type: 'hello'; name: string; visibility?: RoomVisibility }
  | { type: 'set_visibility'; visibility: RoomVisibility } // host only
  | { type: 'start_round' }
  | { type: 'submit_word'; word: string }
  | { type: 'propose_rematch' } // host only — opens opt-in
  | { type: 'set_ready'; ready: boolean } // opt in / out after rematch opens
  | { type: 'next_round' } // host only — start next round once rematch is open

export type ServerMessage =
  | { type: 'snapshot'; room: RoomSnapshot }
  | { type: 'submit_result'; ok: true; word: string; points: number; score: number; pangram?: boolean }
  | { type: 'submit_result'; ok: false; message: string }
  | { type: 'error'; message: string }
