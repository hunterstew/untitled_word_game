import { useCallback, useEffect, useRef, useState } from 'react'
import PartySocket from 'partysocket'
import type {
  ClientMessage,
  OpenRoomListing,
  RoomSnapshot,
  RoomVisibility,
  ServerMessage,
} from '../../shared/protocol'

const HOST =
  import.meta.env.VITE_PARTYKIT_HOST ??
  (typeof window !== 'undefined' && window.location.hostname === 'localhost'
    ? '127.0.0.1:1999'
    : 'shared-letters.<your-account>.partykit.dev')

function partyUrl(roomCode: string) {
  const proto = HOST.includes('localhost') || HOST.includes('127.0.0.1') ? 'http' : 'https'
  return `${proto}://${HOST}/parties/main/${roomCode}`
}

export function useRoom(
  roomCode: string | null,
  displayName: string | null,
  createVisibility: RoomVisibility | null = null,
) {
  const [room, setRoom] = useState<RoomSnapshot | null>(null)
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [lastSubmitMessage, setLastSubmitMessage] = useState<string | null>(null)
  const [lastSubmitOk, setLastSubmitOk] = useState<boolean | null>(null)
  const socketRef = useRef<PartySocket | null>(null)

  useEffect(() => {
    if (!roomCode || !displayName) {
      setRoom(null)
      setStatus('idle')
      return
    }

    setStatus('connecting')
    setError(null)
    const socket = new PartySocket({
      host: HOST,
      room: roomCode.toLowerCase(),
    })
    socketRef.current = socket

    const send = (msg: ClientMessage) => socket.send(JSON.stringify(msg))

    socket.addEventListener('open', () => {
      setStatus('connected')
      const hello: ClientMessage = createVisibility
        ? { type: 'hello', name: displayName, visibility: createVisibility }
        : { type: 'hello', name: displayName }
      send(hello)
    })

    socket.addEventListener('message', (event) => {
      let msg: ServerMessage
      try {
        msg = JSON.parse(String(event.data)) as ServerMessage
      } catch {
        return
      }
      if (msg.type === 'snapshot') {
        setRoom(msg.room)
      } else if (msg.type === 'submit_result') {
        if (msg.ok) {
          setLastSubmitOk(true)
          setLastSubmitMessage(
            `+${msg.points} · ${msg.word.toUpperCase()}${msg.pangram ? ' · Pangram!' : ''}`,
          )
        } else {
          setLastSubmitOk(false)
          setLastSubmitMessage(msg.message)
        }
      } else if (msg.type === 'error') {
        // Ignore the initial prompt before hello lands.
        if (msg.message.includes('Send hello')) return
        setError(msg.message)
        setStatus('error')
      }
    })

    socket.addEventListener('close', () => {
      setStatus((s) => (s === 'error' ? s : 'idle'))
    })

    return () => {
      socket.close()
      socketRef.current = null
    }
  }, [roomCode, displayName, createVisibility])

  const send = useCallback((msg: ClientMessage) => {
    socketRef.current?.send(JSON.stringify(msg))
  }, [])

  const startRound = useCallback(() => send({ type: 'start_round' }), [send])
  const setVisibility = useCallback(
    (visibility: RoomVisibility) => send({ type: 'set_visibility', visibility }),
    [send],
  )
  const proposeRematch = useCallback(() => send({ type: 'propose_rematch' }), [send])
  const nextRound = useCallback(() => send({ type: 'next_round' }), [send])
  const setReady = useCallback(
    (ready: boolean) => send({ type: 'set_ready', ready }),
    [send],
  )
  const submitWord = useCallback(
    (word: string) => send({ type: 'submit_word', word }),
    [send],
  )

  return {
    room,
    status,
    error,
    host: HOST,
    partyUrl: roomCode ? partyUrl(roomCode) : null,
    lastSubmitMessage,
    lastSubmitOk,
    startRound,
    setVisibility,
    proposeRematch,
    nextRound,
    setReady,
    submitWord,
  }
}

export function useOpenRooms() {
  const [rooms, setRooms] = useState<OpenRoomListing[]>([])

  useEffect(() => {
    const proto = HOST.includes('localhost') || HOST.includes('127.0.0.1') ? 'http' : 'https'
    const url = `${proto}://${HOST}/parties/directory/list`
    let cancelled = false
    const pull = async () => {
      try {
        const res = await fetch(url)
        if (!res.ok) return
        const data = (await res.json()) as OpenRoomListing[]
        if (!cancelled && Array.isArray(data)) setRooms(data)
      } catch {
        /* directory may be offline locally */
      }
    }
    void pull()
    const id = window.setInterval(() => void pull(), 2500)

    const socket = new PartySocket({
      host: HOST,
      party: 'directory',
      room: 'list',
    })
    const onMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(String(event.data)) as OpenRoomListing[]
        if (Array.isArray(data)) setRooms(data)
      } catch {
        /* ignore */
      }
    }
    socket.addEventListener('message', onMessage)
    return () => {
      cancelled = true
      window.clearInterval(id)
      socket.removeEventListener('message', onMessage)
      socket.close()
    }
  }, [])

  return rooms
}

export function randomRoomCode(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz'
  let code = ''
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return code
}
