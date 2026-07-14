import type { ChallengeType, NotificationType, RoomCapacity } from '@/types'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'
export const SOCKET_URL: string = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:4000'
export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

export const ACCESS_TOKEN_KEY = 'spinsnap:accessToken'
export const REFRESH_TOKEN_KEY = 'spinsnap:refreshToken'

export interface ChallengeMeta {
  icon: string
  color: string
  gradient: string
}

/** Title/description come from the API itself — this only supplies presentation. */
export const CHALLENGE_TYPE_META: Record<ChallengeType, ChallengeMeta> = {
  CAPTION_THIS: { icon: '📸', color: '#7C3AED', gradient: 'from-purple-600 to-indigo-600' },
  EMOJI_ONLY: { icon: '😀', color: '#FACC15', gradient: 'from-yellow-400 to-orange-500' },
  ONE_WORD: { icon: '1️⃣', color: '#06B6D4', gradient: 'from-cyan-500 to-blue-500' },
  MEME_CAPTION: { icon: '🐸', color: '#22C55E', gradient: 'from-emerald-400 to-green-600' },
  MOVIE_TITLE: { icon: '🎬', color: '#EF4444', gradient: 'from-red-500 to-orange-500' },
  FAKE_NEWS_HEADLINE: { icon: '📰', color: '#64748B', gradient: 'from-slate-500 to-slate-700' },
  ROAST_THIS: { icon: '🔥', color: '#F97316', gradient: 'from-orange-500 to-red-600' },
  MOTIVATIONAL: { icon: '💪', color: '#06B6D4', gradient: 'from-cyan-400 to-emerald-400' },
  ROMANTIC: { icon: '💘', color: '#EC4899', gradient: 'from-pink-500 to-rose-500' },
  ANIMAL_VOICE: { icon: '🐶', color: '#A855F7', gradient: 'from-fuchsia-500 to-purple-600' },
  AI_STORY_STARTER: { icon: '📖', color: '#7C3AED', gradient: 'from-purple-500 to-pink-500' },
  WEIRD_AD: { icon: '📺', color: '#FACC15', gradient: 'from-yellow-400 to-pink-500' },
}

export const NOTIFICATION_TYPE_META: Record<NotificationType, { icon: string; label: string }> = {
  FRIEND_REQUEST: { icon: '🤝', label: 'Friend Request' },
  FRIEND_ACCEPTED: { icon: '✅', label: 'Friend Accepted' },
  CHALLENGE_INVITE: { icon: '🎮', label: 'Challenge Invite' },
  CAPTION_LIKED: { icon: '❤️', label: 'Caption Liked' },
  CAPTION_COMMENTED: { icon: '💬', label: 'Comment' },
  ROUND_WON: { icon: '👑', label: 'Round Won' },
  DAILY_CHALLENGE_READY: { icon: '🔥', label: 'Daily Bonus' },
  ACHIEVEMENT_UNLOCKED: { icon: '🏆', label: 'Achievement' },
  MYSTERY_BOX: { icon: '🎁', label: 'Mystery Box' },
  SYSTEM: { icon: '📣', label: 'System' },
}

export const ROOM_CAPACITY_META: Record<RoomCapacity, { label: string; count: number }> = {
  TWO: { label: '2 players', count: 2 },
  FOUR: { label: '4 players', count: 4 },
  EIGHT: { label: '8 players', count: 8 },
  TEN: { label: '10 players', count: 10 },
}

export const ROOM_CAPACITIES: RoomCapacity[] = ['TWO', 'FOUR', 'EIGHT', 'TEN']

export const CAPTION_TIME_LIMIT_SEC = 30

export const XP_LEVEL_BASE = 100
