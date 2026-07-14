import { z } from 'zod'

export const captionSubmitSchema = z.object({
  text: z
    .string()
    .min(1, 'Caption cannot be empty')
    .max(200, 'Caption must be at most 200 characters'),
})
export type CaptionSubmitInput = z.infer<typeof captionSubmitSchema>
