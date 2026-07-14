import { z } from 'zod'

export const profileSetupSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username must be at most 20 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers and underscores'),
  avatarUrl: z.string().optional(),
  bio: z.string().max(160, 'Bio must be at most 160 characters').optional(),
})
export type ProfileSetupInput = z.infer<typeof profileSetupSchema>
