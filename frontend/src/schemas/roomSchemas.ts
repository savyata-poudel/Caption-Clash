import { z } from 'zod'

export const createRoomSchema = z.object({
  visibility: z.enum(['PUBLIC', 'PRIVATE']),
  capacity: z.enum(['TWO', 'FOUR', 'EIGHT', 'TEN']),
  challengeId: z
    .string()
    .optional()
    .transform((v) => (v ? v : undefined)),
  roundTimeSec: z.number().min(10).max(120).default(30),
  totalRounds: z.number().min(1).max(10).default(3),
})
export type CreateRoomInput = z.infer<typeof createRoomSchema>

export const joinRoomSchema = z.object({
  code: z
    .string()
    .min(4, 'Room code is required')
    .max(10)
    .transform((v) => v.trim().toUpperCase()),
})
export type JoinRoomInput = z.infer<typeof joinRoomSchema>
