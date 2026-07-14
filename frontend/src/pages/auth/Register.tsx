import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { registerSchema } from '@/schemas/authSchemas'
import type { RegisterInput } from '@/schemas/authSchemas'
import { authApi } from '@/services/authApi'
import { ApiRequestError } from '@/services/apiClient'
import { useAuthStore } from '@/store/authStore'
import { toast } from '@/store/uiStore'
import { GOOGLE_CLIENT_ID } from '@/lib/constants'
import { renderGoogleButton } from '@/lib/googleAuth'

export default function Register() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const googleRef = useRef<HTMLDivElement>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) })

  async function onGoogleCredential(idToken: string) {
    try {
      const { data } = await authApi.google({ idToken })
      setAuth(data)
      toast({ title: `Welcome, ${data.user.username}!`, variant: 'success' })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Google sign-in failed.'
      toast({ title: 'Sign up failed', description: message, variant: 'error' })
    }
  }

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleRef.current) return
    void renderGoogleButton(googleRef.current, GOOGLE_CLIENT_ID, onGoogleCredential)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function onSubmit(values: RegisterInput) {
    setIsSubmitting(true)
    try {
      const { data } = await authApi.register(values)
      setAuth(data)
      toast({ title: `Welcome to Spin & Snap, ${data.user.username}!`, variant: 'success' })
      navigate('/profile-setup', { replace: true })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not create your account.'
      toast({ title: 'Sign up failed', description: message, variant: 'error' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Free to play — spin, caption, and battle friends."
      footer={
        <>
          Already playing?{' '}
          <Link to="/login" className="font-semibold text-accent-purple hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label htmlFor="username" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Username
          </label>
          <input
            id="username"
            autoComplete="username"
            className="w-full rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm outline-none transition focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
            {...register('username')}
          />
          {errors.username && <p className="mt-1 text-xs font-medium text-red-500">{errors.username.message}</p>}
        </div>

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="w-full rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm outline-none transition focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
            {...register('email')}
          />
          {errors.email && <p className="mt-1 text-xs font-medium text-red-500">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className="w-full rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm outline-none transition focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
            {...register('password')}
          />
          {errors.password && <p className="mt-1 text-xs font-medium text-red-500">{errors.password.message}</p>}
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            Confirm password
          </label>
          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            className="w-full rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm outline-none transition focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs font-medium text-red-500">{errors.confirmPassword.message}</p>
          )}
        </div>

        <Button type="submit" fullWidth isLoading={isSubmitting}>
          Create account
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase text-slate-400">
        <div className="h-px flex-1 bg-black/10 dark:bg-white/10" />
        or
        <div className="h-px flex-1 bg-black/10 dark:bg-white/10" />
      </div>

      {GOOGLE_CLIENT_ID ? (
        <div ref={googleRef} className="flex justify-center" />
      ) : (
        <p className="text-center text-xs text-slate-400">Google sign-in isn't configured on this server.</p>
      )}
    </AuthLayout>
  )
}
