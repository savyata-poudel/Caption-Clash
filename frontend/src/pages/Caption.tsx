import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Sparkles, RefreshCw, Heart } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { CountdownRing } from '@/components/game/CountdownRing'
import { useCountdown } from '@/hooks/useCountdown'
import { useConfetti } from '@/hooks/useConfetti'
import { imagesApi } from '@/services/imagesApi'
import { captionsApi } from '@/services/captionsApi'
import { aiApi } from '@/services/aiApi'
import { challengesApi } from '@/services/challengesApi'
import { captionSubmitSchema } from '@/schemas/captionSchemas'
import type { CaptionSubmitInput } from '@/schemas/captionSchemas'
import { ApiRequestError } from '@/services/apiClient'
import { toast } from '@/store/uiStore'
import { CHALLENGE_TYPE_META, CAPTION_TIME_LIMIT_SEC } from '@/lib/constants'
import { timeAgo } from '@/lib/utils'
import { playSuccessBlip } from '@/lib/sound'
import type { Caption } from '@/types'

export default function CaptionGame() {
  const [searchParams] = useSearchParams()
  const challengeId = searchParams.get('challengeId') ?? undefined
  const isDaily = searchParams.get('isDaily') === 'true'
  const queryClient = useQueryClient()
  const { burst } = useConfetti()

  const { data: challenges } = useQuery({
    queryKey: ['challenges', 'list'],
    queryFn: () => challengesApi.list().then((r) => r.data),
    staleTime: 5 * 60_000,
  })
  const challenge = useMemo(() => challenges?.find((c) => c.id === challengeId), [challenges, challengeId])

  const [imageId, setImageId] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [isLoadingImage, setIsLoadingImage] = useState(true)
  const [submitted, setSubmitted] = useState<Caption | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuggesting, setIsSuggesting] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset: resetForm,
    formState: { errors },
  } = useForm<CaptionSubmitInput>({ resolver: zodResolver(captionSubmitSchema), defaultValues: { text: '' } })
  const text = watch('text') ?? ''

  const countdown = useCountdown(CAPTION_TIME_LIMIT_SEC, {
    onComplete: () => toast({ title: "Time's up!", description: 'Submit now or grab a new photo.', variant: 'warning' }),
  })

  async function loadNewImage() {
    setIsLoadingImage(true)
    setSubmitted(null)
    resetForm({ text: '' })
    try {
      const { data } = await imagesApi.random({ exclude: imageId ?? undefined })
      setImageId(data.id)
      setImageUrl(data.url)
      countdown.reset(CAPTION_TIME_LIMIT_SEC)
      countdown.start()
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not load a photo.'
      toast({ title: 'Load failed', description: message, variant: 'error' })
    } finally {
      setIsLoadingImage(false)
    }
  }

  useEffect(() => {
    void loadNewImage()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const { data: gallery, isLoading: galleryLoading } = useQuery({
    queryKey: ['captions', 'image', imageId],
    queryFn: () => captionsApi.list({ imageId: imageId as string, limit: 20 }).then((r) => r.data),
    enabled: !!submitted && !!imageId,
  })

  async function suggestCaption() {
    if (!imageId) return
    setIsSuggesting(true)
    try {
      const { data } = await aiApi.suggestCaption(imageId)
      setValue('text', data.suggestion)
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not get a suggestion.'
      toast({ title: 'AI suggestion failed', description: message, variant: 'error' })
    } finally {
      setIsSuggesting(false)
    }
  }

  async function onSubmit(values: CaptionSubmitInput) {
    if (!imageId) return
    setIsSubmitting(true)
    try {
      const { data } = await captionsApi.create({ text: values.text, imageId, challengeId, isDaily })
      setSubmitted(data)
      countdown.pause()
      playSuccessBlip()
      burst({ originY: 0.7 })
      toast({ title: 'Caption submitted!', variant: 'success' })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not submit your caption.'
      toast({ title: 'Submit failed', description: message, variant: 'error' })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function toggleLike(caption: Caption) {
    try {
      if (caption.isLiked) await captionsApi.unlike(caption.id)
      else await captionsApi.like(caption.id)
      void queryClient.invalidateQueries({ queryKey: ['captions', 'image', imageId] })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not update like.'
      toast({ title: 'Like failed', description: message, variant: 'error' })
    }
  }

  const meta = challenge ? CHALLENGE_TYPE_META[challenge.type] : undefined

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 py-8 md:p-6">
      <div className="text-center">
        {challenge ? (
          <>
            <span className="text-3xl">{meta?.icon}</span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">{challenge.title}</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{challenge.description}</p>
          </>
        ) : (
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Freestyle Caption</h1>
        )}
      </div>

      <Card className="overflow-hidden p-0">
        <div className="relative aspect-square w-full bg-black/5 dark:bg-white/5">
          {isLoadingImage || !imageUrl ? (
            <div className="flex h-full items-center justify-center">
              <Spinner size="lg" />
            </div>
          ) : (
            <img src={imageUrl} alt="Caption this" className="h-full w-full object-cover" />
          )}
          {!submitted && !isLoadingImage && (
            <div className="absolute right-3 top-3">
              <CountdownRing secondsLeft={countdown.secondsLeft} totalSeconds={CAPTION_TIME_LIMIT_SEC} size={64} />
            </div>
          )}
        </div>

        <div className="p-5">
          {submitted ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-accent-purple/10 p-4">
                <p className="text-xs font-semibold uppercase text-accent-purple">Your caption</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-white">{submitted.text}</p>
              </div>
              <Button fullWidth variant="gradient-cyan" onClick={loadNewImage}>
                <RefreshCw className="h-4 w-4" /> New photo
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
              <textarea
                rows={3}
                maxLength={200}
                placeholder="Write the funniest caption you've got…"
                disabled={isLoadingImage}
                className="w-full resize-none rounded-2xl border border-black/10 bg-black/5 px-4 py-3 text-sm outline-none transition focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
                {...register('text')}
              />
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{errors.text?.message ?? ' '}</span>
                <span>{text.length}/200</span>
              </div>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={suggestCaption}
                  isLoading={isSuggesting}
                  disabled={isLoadingImage}
                >
                  <Sparkles className="h-4 w-4" /> AI idea
                </Button>
                <Button type="submit" fullWidth isLoading={isSubmitting} disabled={isLoadingImage || !text.trim()}>
                  Submit caption
                </Button>
              </div>
            </form>
          )}
        </div>
      </Card>

      {submitted && (
        <Card className="p-5">
          <h2 className="mb-3 font-bold text-slate-900 dark:text-white">Other captions for this photo</h2>
          {galleryLoading ? (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          ) : gallery && gallery.length > 0 ? (
            <ul className="divide-y divide-black/5 dark:divide-white/10">
              {gallery.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-3">
                  <Avatar src={c.author?.avatarUrl} name={c.author?.username ?? '?'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{c.text}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      @{c.author?.username} · {timeAgo(c.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleLike(c)}
                    aria-label={c.isLiked ? 'Unlike' : 'Like'}
                    className="flex items-center gap-1"
                  >
                    <Badge variant={c.isLiked ? 'pink' : 'neutral'}>
                      <Heart className="h-3 w-3" fill={c.isLiked ? 'currentColor' : 'none'} /> {c.likeCount ?? 0}
                    </Badge>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No other captions yet" description="You're the first to caption this one." />
          )}
        </Card>
      )}
    </div>
  )
}
