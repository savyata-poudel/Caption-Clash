// Types mirroring the ACTUAL backend (Prisma schema + service response shapes) —
// verified against the live API, not the original docs/API_CONTRACT.md draft,
// which drifted from what backend/src actually implements.

export type ID = string

export interface User {
  id: ID
  email: string
  username: string
  avatarUrl?: string | null
  bio?: string | null
  xp: number
  level: number
  coins: number
  streak: number
  totalChallenges: number
  totalWins: number
  winRate: number
  isAdmin: boolean
  isBanned?: boolean
  createdAt: string
}

export interface AuthResponse {
  user: User
  accessToken: string
  refreshToken: string
}

export type ChallengeType =
  | 'CAPTION_THIS'
  | 'EMOJI_ONLY'
  | 'ONE_WORD'
  | 'MEME_CAPTION'
  | 'MOVIE_TITLE'
  | 'FAKE_NEWS_HEADLINE'
  | 'ROAST_THIS'
  | 'MOTIVATIONAL'
  | 'ROMANTIC'
  | 'ANIMAL_VOICE'
  | 'AI_STORY_STARTER'
  | 'WEIRD_AD'

export interface Challenge {
  id: ID
  type: ChallengeType
  title: string
  description: string
  isDaily: boolean
  isActive: boolean
  xpReward: number
  coinReward: number
  createdAt: string
}

export interface SpinResult {
  challenge: Challenge
  serverSeed: string
}

export type ImageSource = 'COMMUNITY' | 'CURATED' | 'AI_GENERATED'
export type ImageCategory = 'ANIMALS' | 'SPORTS' | 'NATURE' | 'MEME' | 'RANDOM'

export interface Image {
  id: ID
  url: string
  source: ImageSource
  category: ImageCategory
  uploadedBy?: ID | null
  isApproved: boolean
  usageCount: number
  createdAt: string
}

export interface Caption {
  id: ID
  text: string
  authorId: ID
  author?: Pick<User, 'id' | 'username' | 'avatarUrl'> & { level?: number }
  imageId?: ID | null
  image?: Image
  challengeId?: ID | null
  challenge?: Challenge
  roomId?: ID | null
  round: number
  isDaily: boolean
  voteCount: number
  likeCount: number
  isWinner: boolean
  /** Not currently computed by the backend for list/detail responses. */
  isLiked?: boolean
  createdAt: string
}

export interface Comment {
  id: ID
  captionId: ID
  authorId: ID
  author?: Pick<User, 'id' | 'username' | 'avatarUrl'>
  text: string
  createdAt: string
}

export interface Vote {
  id: ID
  captionId: ID
  voterId: ID
  createdAt: string
}

export interface VoteResultCaption {
  id: ID
  text: string
  authorId: ID
  author?: Pick<User, 'id' | 'username' | 'avatarUrl'>
  voteCount: number
  isWinner: boolean
}

export interface VoteResults {
  captions: VoteResultCaption[]
  winnerCaptionId: ID | null
}

export type RoomVisibility = 'PUBLIC' | 'PRIVATE'
export type RoomStatus = 'LOBBY' | 'IN_PROGRESS' | 'VOTING' | 'FINISHED'
export type RoomCapacity = 'TWO' | 'FOUR' | 'EIGHT' | 'TEN'

export interface RoomMember {
  userId: ID
  user: Pick<User, 'id' | 'username' | 'avatarUrl'> & { level?: number }
  isReady: boolean
  score: number
}

export interface Room {
  id: ID
  code: string
  hostId: ID
  host?: Pick<User, 'id' | 'username' | 'avatarUrl'>
  challengeId?: ID | null
  challenge?: Challenge
  imageId?: ID | null
  visibility: RoomVisibility
  capacity: RoomCapacity
  status: RoomStatus
  roundTimeSec: number
  currentRound: number
  totalRounds: number
  members: RoomMember[]
  /** Present on REST responses; the socket `room:state` DTO omits it. */
  createdAt?: string
  startedAt?: string | null
  finishedAt?: string | null
}

export interface CreateRoomResult {
  room: Room
  qr: { code: string; joinUrl: string }
}

export type LeaderboardScope = 'GLOBAL' | 'FRIENDS' | 'WEEKLY' | 'MONTHLY' | 'ALL_TIME'

export interface LeaderboardEntry {
  id: ID
  username: string
  avatarUrl?: string | null
  level: number
  xp: number
  wins: number
  totalWins?: number
  rank: number
}

export interface Achievement {
  id: ID
  key: string
  name: string
  description: string
  icon: string
  xpReward: number
  criteria?: unknown
}

export interface UserAchievement {
  id: ID
  userId: ID
  achievementId: ID
  unlockedAt: string
  achievement: Achievement
}

export type NotificationType =
  | 'FRIEND_REQUEST'
  | 'FRIEND_ACCEPTED'
  | 'CHALLENGE_INVITE'
  | 'CAPTION_LIKED'
  | 'CAPTION_COMMENTED'
  | 'ROUND_WON'
  | 'DAILY_CHALLENGE_READY'
  | 'ACHIEVEMENT_UNLOCKED'
  | 'MYSTERY_BOX'
  | 'SYSTEM'

export interface Notification {
  id: ID
  type: NotificationType
  message: string
  metadata?: Record<string, unknown> | null
  isRead: boolean
  createdAt: string
  actorId?: ID | null
  actor?: Pick<User, 'id' | 'username' | 'avatarUrl'> | null
}

export type FriendStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'BLOCKED'

export interface Friend {
  id: ID
  requesterId: ID
  addresseeId: ID
  status: FriendStatus
  createdAt: string
  respondedAt?: string | null
  requester?: Pick<User, 'id' | 'username' | 'avatarUrl' | 'level' | 'xp'>
  addressee?: Pick<User, 'id' | 'username' | 'avatarUrl' | 'level' | 'xp'>
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  hasMore: boolean
}

export interface ApiSuccess<T> {
  success: true
  data: T
  meta?: PaginationMeta
}

export interface ApiError {
  success: false
  error: {
    message: string
    code?: string
  }
}

export type ApiEnvelope<T> = ApiSuccess<T> | ApiError

export interface AdminStats {
  totals: {
    users: number
    captions: number
    rooms: number
    reports: number
    pendingReports: number
    pendingImages: number
  }
  last7Days: {
    signups: { date: string; count: number }[]
    captions: { date: string; count: number }[]
  }
}

export type ReportTargetType = 'CAPTION' | 'USER' | 'COMMENT' | 'IMAGE'
export type ReportStatus = 'PENDING' | 'REVIEWED' | 'ACTIONED' | 'DISMISSED'

export interface Report {
  id: ID
  reporterId: ID
  reporter?: Pick<User, 'id' | 'username'>
  targetType: ReportTargetType
  targetId: ID
  reason: string
  status: ReportStatus
  createdAt: string
  resolvedAt?: string | null
}

export interface PublicProfile extends User {
  badges: Achievement[]
  followersCount: number
  followingCount: number
  friendsCount: number
  recentCaptions: Caption[]
  gallery: Image[]
  isFollowing: boolean
  isFriend: boolean
}
