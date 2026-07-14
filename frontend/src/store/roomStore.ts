import { create } from 'zustand'
import type { Caption, Challenge, Image, User } from '@/types'
import type { Room } from '@/types'

export interface RoundState {
  round: number
  challenge?: Challenge
  image?: Image
  /** ms-since-epoch timestamp, as emitted by the server (not an ISO string). */
  endsAt?: number
}

export interface VotingCaption {
  id: string
  text: string
  authorId: string
}

export interface RoundResult {
  winnerCaptionId: string | null
  winnerUserId: string | null
  xpAwarded: number
  tally: { id: string; authorId: string; voteCount: number }[]
}

export interface FinalScore {
  userId: string
  user: Pick<User, 'id' | 'username' | 'avatarUrl'>
  score: number
}

interface RoomState {
  room: Room | null
  round: RoundState | null
  submittedUserIds: string[]
  votingCaptions: VotingCaption[]
  voteTally: Record<string, number>
  lastResult: RoundResult | null
  finalScores: FinalScore[] | null
  captionsById: Record<string, Caption>
  setRoom: (room: Room | null) => void
  setRound: (round: RoundState | null) => void
  addSubmittedUser: (userId: string) => void
  setVotingCaptions: (captions: VotingCaption[]) => void
  setVoteTally: (tally: Record<string, number>) => void
  setLastResult: (result: RoundResult | null) => void
  setFinalScores: (scores: FinalScore[] | null) => void
  reset: () => void
}

const initial = {
  room: null,
  round: null,
  submittedUserIds: [],
  votingCaptions: [],
  voteTally: {},
  lastResult: null,
  finalScores: null,
  captionsById: {},
}

export const useRoomStore = create<RoomState>()((set) => ({
  ...initial,
  setRoom: (room) => set({ room }),
  setRound: (round) => set({ round, submittedUserIds: [], votingCaptions: [], voteTally: {}, lastResult: null }),
  addSubmittedUser: (userId) =>
    set((state) => ({
      submittedUserIds: state.submittedUserIds.includes(userId)
        ? state.submittedUserIds
        : [...state.submittedUserIds, userId],
    })),
  setVotingCaptions: (votingCaptions) => set({ votingCaptions }),
  setVoteTally: (voteTally) => set({ voteTally }),
  setLastResult: (lastResult) => set({ lastResult }),
  setFinalScores: (finalScores) => set({ finalScores }),
  reset: () => set(initial),
}))
