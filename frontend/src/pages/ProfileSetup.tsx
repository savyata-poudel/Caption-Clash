import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Camera } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { profileSetupSchema } from '@/schemas/profileSchemas'
import type { ProfileSetupInput } from '@/schemas/profileSchemas'
import { userApi } from '@/services/userApi'
import { ApiRequestError } from '@/services/apiClient'
import { useAuthStore } from '@/store/authStore'
import { toast } from '@/store/uiStore'

export default function ProfileSetup() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileSetupInput>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: { username: user?.username ?? '', bio: user?.bio ?? '' },
  })

  async function onAvatarSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploading(true)
    try {
      const { data } = await userApi.uploadAvatar(file)
      setAvatarUrl(data.avatarUrl)
      toast({ title: 'Avatar uploaded', variant: 'success' })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not upload avatar.'
      toast({ title: 'Upload failed', description: message, variant: 'error' })
    } finally {
      setIsUploading(false)
    }
  }

  async function onSubmit(values: ProfileSetupInput) {
    setIsSubmitting(true)
    try {
      const { data } = await userApi.updateMe({ username: values.username, bio: values.bio, avatarUrl })
      setUser(data)
      toast({ title: 'Profile saved', variant: 'success' })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not save your profile.'
      toast({ title: 'Save failed', description: message, variant: 'error' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Set up your profile" subtitle="Pick a look before you start battling.">
      <div className="mb-6 flex flex-col items-center gap-3">
        <div className="relative">
          <Avatar src={avatarUrl} name={user?.username ?? '?'} size="xl" ring />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            aria-label="Change avatar"
            className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-purple-pink text-white shadow-glow-sm disabled:opacity-60"
          >
            <Camera className="h-4 w-4" />
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onAvatarSelected} />
        </div>
        {isUploading && <p className="text-xs text-slate-400">Uploading…</p>}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label htmlFor="username" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Username
          </label>
          <input
            id="username"
            className="w-full rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm outline-none transition focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
            {...register('username')}
          />
          {errors.username && <p className="mt-1 text-xs font-medium text-red-500">{errors.username.message}</p>}
        </div>

        <div>
          <label htmlFor="bio" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Bio
          </label>
          <textarea
            id="bio"
            rows={3}
            placeholder="Tell everyone what makes your captions legendary…"
            className="w-full resize-none rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm outline-none transition focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
            {...register('bio')}
          />
          {errors.bio && <p className="mt-1 text-xs font-medium text-red-500">{errors.bio.message}</p>}
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="ghost" fullWidth onClick={() => navigate('/dashboard')}>
            Skip for now
          </Button>
          <Button type="submit" fullWidth isLoading={isSubmitting}>
            Save &amp; continue
          </Button>
        </div>
      </form>
    </AuthLayout>
  )
}
