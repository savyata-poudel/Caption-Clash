import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { resetPasswordSchema } from '@/schemas/authSchemas'
import type { ResetPasswordInput } from '@/schemas/authSchemas'
import { authApi } from '@/services/authApi'
import { ApiRequestError } from '@/services/apiClient'
import { toast } from '@/store/uiStore'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema) })

  async function onSubmit(values: ResetPasswordInput) {
    setIsSubmitting(true)
    try {
      await authApi.resetPassword({ token, password: values.password })
      toast({ title: 'Password updated', description: 'You can now log in with your new password.', variant: 'success' })
      navigate('/login', { replace: true })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not reset your password.'
      toast({ title: 'Reset failed', description: message, variant: 'error' })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!token) {
    return (
      <AuthLayout title="Invalid link">
        <EmptyState
          title="Missing reset token"
          description="This password reset link is invalid or expired. Request a new one."
          action={
            <Link to="/forgot-password">
              <Button>Request new link</Button>
            </Link>
          }
        />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Set a new password"
      footer={
        <Link to="/login" className="font-semibold text-accent-purple hover:underline">
          Back to login
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            New password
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
          Update password
        </Button>
      </form>
    </AuthLayout>
  )
}
