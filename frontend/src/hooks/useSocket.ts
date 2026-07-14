import { useEffect, useRef, useCallback, useState } from 'react'
import type { Socket } from 'socket.io-client'
import { useAuthStore } from '@/store/authStore'
import { getMainSocket, getRoomSocket } from '@/lib/socket'
import { useRoomStore } from '@/store/roomStore'
import type { Room } from '@/types'
import type { FinalScore, RoundResult, RoundState, VotingCaption } from '@/store/roomStore'
import { toast } from '@/store/uiStore'

/** Connects to the authenticated global namespace for notifications + presence. */
export function useMainSocket() {
  const accessToken = useAuthStore((s) => s.accessToken)
  const [onlineFriendIds, setOnlineFriendIds] = useState<string[]>([])
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!accessToken) return
    const socket = getMainSocket(accessToken)
    socketRef.current = socket
    if (!socket) return

    const onPresence = (ids: string[]) => setOnlineFriendIds(ids)
    const onNotification = (payload: { message?: string }) => {
      toast({ title: payload.message ?? 'New notification', variant: 'info' })
    }

    socket.on('presence:friends', onPresence)
    socket.on('notification:new', onNotification)

    return () => {
      socket.off('presence:friends', onPresence)
      socket.off('notification:new', onNotification)
    }
  }, [accessToken])

  return { onlineFriendIds }
}

/** Connects to the `/rooms` namespace and wires server events into roomStore. */
export function useRoomSocket(roomId: string | undefined) {
  const accessToken = useAuthStore((s) => s.accessToken)
  const socketRef = useRef<Socket | null>(null)
  // Holds a pending `room:leave` scheduled by this effect's cleanup. React 18
  // StrictMode (dev only) mounts every effect, cleans it up, then mounts it
  // again in the same tick — deferring the leave and cancelling it if the
  // effect immediately re-runs for the same room prevents that dev-only
  // double-invoke from kicking the player out of their own room. It also
  // protects against unrelated re-renders (e.g. an access-token refresh)
  // that aren't a real departure.
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [connected, setConnected] = useState(false)
  const {
    setRoom,
    setRound,
    addSubmittedUser,
    setVotingCaptions,
    setVoteTally,
    setLastResult,
    setFinalScores,
  } = useRoomStore()

  useEffect(() => {
    if (!accessToken || !roomId) return
    const socket = getRoomSocket(accessToken)
    socketRef.current = socket
    if (!socket) return

    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current)
      leaveTimerRef.current = null
    }

    const onConnect = () => {
      setConnected(true)
      socket.emit('room:join', { roomId, token: accessToken })
    }
    const onDisconnect = () => setConnected(false)
    const onRoomState = (state: Room) => setRoom(state)
    const onRoundStarted = (payload: RoundState) => setRound(payload)
    const onCaptionSubmitted = (payload: { userId: string }) => addSubmittedUser(payload.userId)
    const onVotingStarted = (payload: { captions: VotingCaption[]; endsAt?: number }) =>
      setVotingCaptions(payload.captions)
    const onVotingTally = (payload: { tally: { id: string; voteCount: number }[] }) =>
      setVoteTally(Object.fromEntries(payload.tally.map((t) => [t.id, t.voteCount])))
    const onRoundResult = (result: RoundResult) => setLastResult(result)
    const onGameFinished = (payload: { finalScores: FinalScore[] }) => setFinalScores(payload.finalScores)
    const onError = (payload: { message: string }) => toast({ title: 'Room error', description: payload.message, variant: 'error' })

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('room:state', onRoomState)
    socket.on('room:member_joined', onRoomState)
    socket.on('room:member_left', onRoomState)
    socket.on('round:started', onRoundStarted)
    socket.on('round:caption_submitted', onCaptionSubmitted)
    socket.on('voting:started', onVotingStarted)
    socket.on('voting:tally', onVotingTally)
    socket.on('round:result', onRoundResult)
    socket.on('game:finished', onGameFinished)
    socket.on('error', onError)

    if (socket.connected) onConnect()

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('room:state', onRoomState)
      socket.off('room:member_joined', onRoomState)
      socket.off('room:member_left', onRoomState)
      socket.off('round:started', onRoundStarted)
      socket.off('round:caption_submitted', onCaptionSubmitted)
      socket.off('voting:started', onVotingStarted)
      socket.off('voting:tally', onVotingTally)
      socket.off('round:result', onRoundResult)
      socket.off('game:finished', onGameFinished)
      socket.off('error', onError)

      leaveTimerRef.current = setTimeout(() => {
        socket.emit('room:leave', { roomId })
        leaveTimerRef.current = null
      }, 0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId])

  const ready = useCallback(() => {
    if (roomId) socketRef.current?.emit('room:ready', { roomId })
  }, [roomId])

  const start = useCallback(() => {
    if (roomId) socketRef.current?.emit('room:start', { roomId })
  }, [roomId])

  const submitCaption = useCallback(
    (text: string) => {
      if (roomId) socketRef.current?.emit('caption:submit', { roomId, text })
    },
    [roomId],
  )

  const castVote = useCallback(
    (captionId: string) => {
      if (roomId) socketRef.current?.emit('vote:cast', { roomId, captionId })
    },
    [roomId],
  )

  return { connected, ready, start, submitCaption, castVote }
}
