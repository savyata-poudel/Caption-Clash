import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import { Users, Plus, Hash, Globe } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { useCreateRoom, useJoinRoom, usePublicRooms } from '@/hooks/useRoom'
import { useChallengeList } from '@/hooks/useSpin'
import { createRoomSchema, joinRoomSchema } from '@/schemas/roomSchemas'
import type { CreateRoomInput, JoinRoomInput } from '@/schemas/roomSchemas'
import { ROOM_CAPACITIES, ROOM_CAPACITY_META, CHALLENGE_TYPE_META } from '@/lib/constants'
import { cn } from '@/lib/utils'
import type { CreateRoomResult } from '@/types'

export default function JoinRoom() {
  const navigate = useNavigate()
  const [createOpen, setCreateOpen] = useState(false)
  const createRoom = useCreateRoom()
  const joinRoom = useJoinRoom()
  const { data: publicRooms, isLoading: publicLoading } = usePublicRooms()

  const {
    register: registerJoin,
    handleSubmit: handleJoinSubmit,
    formState: { errors: joinErrors },
  } = useForm<JoinRoomInput>({ resolver: zodResolver(joinRoomSchema) })

  async function onJoinSubmit(values: JoinRoomInput) {
    try {
      const room = await joinRoom.mutateAsync({ code: values.code })
      navigate(`/rooms/${room.code}`)
    } catch {
      // toast handled in hook
    }
  }

  async function joinPublicRoom(roomId: string) {
    try {
      const room = await joinRoom.mutateAsync({ roomId })
      navigate(`/rooms/${room.code}`)
    } catch {
      // toast handled in hook
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 py-8 md:p-6">
      <div className="text-center">
        <h1 className="flex items-center justify-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          <Users className="h-6 w-6 text-accent-purple" /> Battle Friends
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Create a room or join one with a code.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Hash className="h-4 w-4" /> Join with code
          </h2>
          <form onSubmit={handleJoinSubmit(onJoinSubmit)} noValidate className="space-y-3">
            <input
              placeholder="ROOM CODE"
              maxLength={10}
              className="w-full rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-center text-lg font-bold uppercase tracking-widest outline-none focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
              {...registerJoin('code')}
            />
            {joinErrors.code && <p className="text-xs font-medium text-red-500">{joinErrors.code.message}</p>}
            <Button type="submit" fullWidth isLoading={joinRoom.isPending}>
              Join room
            </Button>
          </form>
        </Card>

        <Card className="flex flex-col items-center justify-center gap-3 p-5 text-center">
          <Plus className="h-8 w-8 text-accent-cyan" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Start your own battle and invite friends.</p>
          <Button variant="gradient-cyan" fullWidth onClick={() => setCreateOpen(true)}>
            Create a room
          </Button>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Globe className="h-4 w-4" /> Public rooms
        </h2>
        {publicLoading ? (
          <SkeletonCard />
        ) : !publicRooms || publicRooms.length === 0 ? (
          <EmptyState title="No public rooms right now" description="Be the first to open one up." />
        ) : (
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {publicRooms.map((room) => (
              <li key={room.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {room.challenge ? `${CHALLENGE_TYPE_META[room.challenge.type]?.icon} ${room.challenge.title}` : 'Mixed challenges'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {room.members.length}/{ROOM_CAPACITY_META[room.capacity].count} players · code {room.code}
                  </p>
                </div>
                <Button size="sm" onClick={() => joinPublicRoom(room.id)} isLoading={joinRoom.isPending}>
                  Join
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <CreateRoomModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(code) => navigate(`/rooms/${code}`)}
        isPending={createRoom.isPending}
        onCreate={(values) => createRoom.mutateAsync(values)}
      />
    </div>
  )
}

function CreateRoomModal({
  open,
  onClose,
  onCreated,
  onCreate,
  isPending,
}: {
  open: boolean
  onClose: () => void
  onCreated: (code: string) => void
  onCreate: (values: CreateRoomInput) => Promise<CreateRoomResult>
  isPending: boolean
}) {
  const { data: challenges } = useChallengeList()
  const {
    register,
    handleSubmit,
    watch,
    setValue,
  } = useForm<z.input<typeof createRoomSchema>, unknown, CreateRoomInput>({
    resolver: zodResolver(createRoomSchema),
    defaultValues: { visibility: 'PUBLIC', capacity: 'FOUR', roundTimeSec: 30, totalRounds: 3 },
  })
  const visibility = watch('visibility')
  const capacity = watch('capacity')

  async function onSubmit(values: CreateRoomInput) {
    const result = await onCreate(values)
    onCreated(result.room.code)
  }

  return (
    <Modal open={open} onClose={onClose} title="Create a room">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <p className="mb-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">Visibility</p>
          <div className="flex gap-2">
            {(['PUBLIC', 'PRIVATE'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setValue('visibility', v)}
                className={cn(
                  'flex-1 rounded-2xl border px-3 py-2 text-sm font-semibold',
                  visibility === v
                    ? 'border-accent-purple bg-accent-purple/10 text-accent-purple'
                    : 'border-black/10 text-slate-500 dark:border-white/10 dark:text-slate-400',
                )}
              >
                {v === 'PUBLIC' ? 'Public' : 'Private'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">Capacity</p>
          <div className="flex gap-2">
            {ROOM_CAPACITIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setValue('capacity', c)}
                className={cn(
                  'flex-1 rounded-2xl border px-3 py-2 text-sm font-semibold',
                  capacity === c
                    ? 'border-accent-purple bg-accent-purple/10 text-accent-purple'
                    : 'border-black/10 text-slate-500 dark:border-white/10 dark:text-slate-400',
                )}
              >
                {ROOM_CAPACITY_META[c].count}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="challengeId" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Challenge (optional)
          </label>
          <select
            id="challengeId"
            className="w-full rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm outline-none focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
            {...register('challengeId')}
          >
            <option value="">Random each round</option>
            {challenges?.map((c) => (
              <option key={c.id} value={c.id}>
                {CHALLENGE_TYPE_META[c.type]?.icon} {c.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="roundTimeSec" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Seconds/round
            </label>
            <input
              id="roundTimeSec"
              type="number"
              min={10}
              max={120}
              className="w-full rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm outline-none focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
              {...register('roundTimeSec', { valueAsNumber: true })}
            />
          </div>
          <div>
            <label htmlFor="totalRounds" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Total rounds
            </label>
            <input
              id="totalRounds"
              type="number"
              min={1}
              max={10}
              className="w-full rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm outline-none focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
              {...register('totalRounds', { valueAsNumber: true })}
            />
          </div>
        </div>

        <Button type="submit" fullWidth isLoading={isPending}>
          Create room
        </Button>
      </form>
    </Modal>
  )
}
