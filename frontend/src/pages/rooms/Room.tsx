import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Copy, Crown, Users as UsersIcon } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { CountdownRing } from '@/components/game/CountdownRing'
import { useCountdownUntil } from '@/hooks/useCountdown'
import { useConfetti } from '@/hooks/useConfetti'
import { useRoomByCode } from '@/hooks/useRoom'
import { useRoomSocket } from '@/hooks/useSocket'
import { useRoomStore } from '@/store/roomStore'
import type { RoundResult } from '@/store/roomStore'
import { useAuthStore } from '@/store/authStore'
import { toast } from '@/store/uiStore'
import { CHALLENGE_TYPE_META, ROOM_CAPACITY_META } from '@/lib/constants'
import { cn } from '@/lib/utils'
import type { RoomMember } from '@/types'

export default function RoomPage() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.user)
  const { data: restRoom, isLoading } = useRoomByCode(code)
  const storeRoom = useRoomStore((s) => s.room)
  const round = useRoomStore((s) => s.round)
  const submittedUserIds = useRoomStore((s) => s.submittedUserIds)
  const votingCaptions = useRoomStore((s) => s.votingCaptions)
  const voteTally = useRoomStore((s) => s.voteTally)
  const lastResult = useRoomStore((s) => s.lastResult)
  const finalScores = useRoomStore((s) => s.finalScores)
  const resetRoomStore = useRoomStore((s) => s.reset)
  const { burst } = useConfetti()

  const room = storeRoom ?? restRoom ?? null
  const { ready, start, submitCaption, castVote } = useRoomSocket(room?.id)

  const [captionText, setCaptionText] = useState('')
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [votedCaptionId, setVotedCaptionId] = useState<string | null>(null)
  const secondsLeft = useCountdownUntil(round?.endsAt)

  useEffect(() => {
    setCaptionText('')
    setHasSubmitted(false)
    setVotedCaptionId(null)
  }, [round?.round])

  useEffect(() => {
    return () => resetRoomStore()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (finalScores) burst({ originY: 0.7 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalScores])

  if (isLoading && !room) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!room) {
    return (
      <div className="mx-auto max-w-lg p-6 py-16">
        <EmptyState
          title="Room not found"
          description="This room may have ended or the code is wrong."
          action={<Button onClick={() => navigate('/rooms/join')}>Back to rooms</Button>}
        />
      </div>
    )
  }

  const isHost = room.hostId === currentUser?.id
  const me = room.members.find((m) => m.userId === currentUser?.id)

  function copyCode() {
    void navigator.clipboard.writeText(room!.code)
    toast({ title: 'Code copied', variant: 'success' })
  }

  function submitMyCaption() {
    if (!captionText.trim()) return
    submitCaption(captionText.trim())
    setHasSubmitted(true)
  }

  function voteFor(captionId: string) {
    castVote(captionId)
    setVotedCaptionId(captionId)
  }

  if (room.status === 'FINISHED' || finalScores) {
    const sorted = [...(finalScores ?? [])].sort((a, b) => b.score - a.score)
    return (
      <div className="mx-auto max-w-lg space-y-5 p-4 py-10 md:p-6">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">🏆 Final results</h1>
        </div>
        {sorted.length > 0 ? (
          <Card className="divide-y divide-black/5 p-2 dark:divide-white/10">
            {sorted.map((s, i) => (
              <div key={s.userId} className={cn('flex items-center gap-3 p-3', i === 0 && 'bg-accent-yellow/10')}>
                <span className="w-8 text-center text-lg font-extrabold">{i === 0 ? '👑' : i + 1}</span>
                <Avatar src={s.user.avatarUrl} name={s.user.username} size="sm" />
                <span className="flex-1 font-semibold text-slate-900 dark:text-white">{s.user.username}</span>
                <Badge variant={i === 0 ? 'yellow' : 'neutral'}>{s.score} pts</Badge>
              </div>
            ))}
          </Card>
        ) : (
          <EmptyState title="Game over" description="Final scores are being tallied." />
        )}
        <Button fullWidth onClick={() => navigate('/rooms/join')}>
          Play again
        </Button>
      </div>
    )
  }

  if (room.status === 'LOBBY') {
    return (
      <div className="mx-auto max-w-lg space-y-5 p-4 py-8 md:p-6">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase text-slate-400">Room code</p>
          <button
            type="button"
            onClick={copyCode}
            className="mx-auto flex items-center gap-2 text-3xl font-extrabold tracking-widest text-slate-900 dark:text-white"
          >
            {room.code} <Copy className="h-5 w-5 text-slate-400" />
          </button>
        </div>

        <Card className="flex flex-col items-center gap-3 p-6">
          <QRCodeSVG value={room.code} size={160} />
          <p className="text-xs text-slate-400">Scan to join</p>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <UsersIcon className="h-4 w-4" /> Players ({room.members.length}/{ROOM_CAPACITY_META[room.capacity].count})
          </h2>
          <ul className="space-y-2.5">
            {room.members.map((m) => (
              <li key={m.userId} className="flex items-center gap-3">
                <Avatar src={m.user.avatarUrl} name={m.user.username} size="sm" />
                <span className="flex-1 font-medium text-slate-800 dark:text-slate-100">{m.user.username}</span>
                {m.userId === room.hostId && <Crown className="h-4 w-4 text-accent-yellow" />}
                <Badge variant={m.isReady ? 'success' : 'neutral'}>{m.isReady ? 'Ready' : 'Waiting'}</Badge>
              </li>
            ))}
          </ul>
        </Card>

        {isHost ? (
          <Button fullWidth size="lg" onClick={start} disabled={room.members.length < 2}>
            Start game
          </Button>
        ) : (
          <Button fullWidth size="lg" variant={me?.isReady ? 'secondary' : 'gradient'} onClick={ready}>
            {me?.isReady ? "You're ready" : "I'm ready"}
          </Button>
        )}
      </div>
    )
  }

  if (room.status === 'IN_PROGRESS') {
    if (!round) {
      return (
        <div className="flex h-96 items-center justify-center">
          <Spinner size="lg" />
        </div>
      )
    }
    const meta = round.challenge ? CHALLENGE_TYPE_META[round.challenge.type] : undefined
    return (
      <div className="mx-auto max-w-lg space-y-5 p-4 py-8 md:p-6">
        {lastResult && <RoundResultBanner result={lastResult} members={room.members} />}
        <div className="flex items-center justify-between">
          <Badge variant="purple">
            Round {round.round}/{room.totalRounds}
          </Badge>
          <Badge variant="neutral">
            {submittedUserIds.length}/{room.members.length} submitted
          </Badge>
        </div>
        <Card className="overflow-hidden p-0">
          <div className="relative aspect-square w-full bg-black/5 dark:bg-white/5">
            {round.image && <img src={round.image.url} alt="Caption this" className="h-full w-full object-cover" />}
            <div className="absolute right-3 top-3">
              <CountdownRing secondsLeft={secondsLeft} totalSeconds={room.roundTimeSec} size={64} />
            </div>
          </div>
          <div className="p-5">
            {meta && round.challenge && (
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
                <span className="text-xl">{meta.icon}</span> {round.challenge.title}
              </p>
            )}
            {hasSubmitted ? (
              <EmptyState title="Caption submitted!" description="Waiting for other players…" />
            ) : (
              <div className="space-y-3">
                <textarea
                  rows={3}
                  maxLength={200}
                  value={captionText}
                  onChange={(e) => setCaptionText(e.target.value)}
                  placeholder="Write your caption…"
                  className="w-full resize-none rounded-2xl border border-black/10 bg-black/5 px-4 py-3 text-sm outline-none focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
                />
                <Button fullWidth onClick={submitMyCaption} disabled={!captionText.trim()}>
                  Submit caption
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>
    )
  }

  if (room.status === 'VOTING') {
    return (
      <div className="mx-auto max-w-lg space-y-5 p-4 py-8 md:p-6">
        <div className="text-center">
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Vote for the best caption</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">You can't vote for your own.</p>
        </div>
        <div className="space-y-3">
          {votingCaptions.map((c) => {
            const isMine = c.authorId === currentUser?.id
            const isVoted = votedCaptionId === c.id
            const tally = voteTally[c.id] ?? 0
            return (
              <button
                key={c.id}
                type="button"
                disabled={isMine || !!votedCaptionId}
                onClick={() => voteFor(c.id)}
                className={cn(
                  'w-full rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed',
                  isVoted
                    ? 'border-accent-purple bg-accent-purple/10'
                    : 'border-black/10 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5',
                  isMine && 'opacity-50',
                )}
              >
                <p className="font-medium text-slate-900 dark:text-white">{c.text}</p>
                <div className="mt-2 text-xs text-slate-400">
                  {isMine ? 'Your caption' : votedCaptionId ? `${tally} votes` : ' '}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return null
}

function RoundResultBanner({ result, members }: { result: RoundResult; members: RoomMember[] }) {
  const winner = members.find((m) => m.userId === result.winnerUserId)
  return (
    <Card className="animate-pop-in border border-accent-yellow/40 bg-accent-yellow/10 p-4 text-center">
      <p className="text-sm font-semibold text-accent-yellow">Round winner</p>
      <p className="font-extrabold text-slate-900 dark:text-white">
        {winner?.user.username ?? 'Someone'} · +{result.xpAwarded} XP
      </p>
    </Card>
  )
}
