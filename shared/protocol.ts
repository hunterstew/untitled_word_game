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

export interface PlayerPublic {
  id: string
  name: string
  color: string
  ready: boolean
  /** Only present during results (and to yourself during play via private channel). */
  score?: number
  wordCount?: number
}

export interface ScoredWordDTO {
  word: string
  points: number
  pangram?: boolean
}

export interface RoomSnapshot {
  roomCode: string
  phase: RoomPhase
  hostId: string
  players: PlayerPublic[]
  letters: string[]
  endsAt: number | null
  durationMs: number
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
  }
}

export type ClientMessage =
  | { type: 'hello'; name: string }
  | { type: 'start_round' }
  | { type: 'submit_word'; word: string }
  | { type: 'set_ready'; ready: boolean }
  | { type: 'next_round' } // host only — can force even if others aren't ready

export type ServerMessage =
  | { type: 'snapshot'; room: RoomSnapshot }
  | { type: 'submit_result'; ok: true; word: string; points: number; score: number; pangram?: boolean }
  | { type: 'submit_result'; ok: false; message: string }
  | { type: 'error'; message: string }
