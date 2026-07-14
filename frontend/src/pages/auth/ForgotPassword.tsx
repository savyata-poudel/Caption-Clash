import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { forgotPasswordSchema } from '@/schemas/authSchemas'
import type { ForgotPasswordInput } from '@/schemas/authSchemas'
import { authApi } from '@/services/authApi'
import { ApiRequestError } from '@/services/apiClient'
import { toast } from '@/store/uiStore'

export default function ForgotPassword() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) })

  async function onSubmit(values: ForgotPasswordInput) {
    setIsSubmitting(true)
    try {
      await authApi.forgotPassword(values)
      setSent(true)
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Something went wrong.'
      toast({ title: 'Request failed', description: message, variant: 'error' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We'll email you a link to get back in."
      footer={
        <Link to="/login" className="font-semibold text-accent-purple hover:underline">
          Back to login
        </Link>
      }
    >
      {sent ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-purple/10 text-accent-purple">
            <Mail className="h-7 w-7" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            If an account exists for that email, a reset link is on its way.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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
          <Button type="submit" fullWidth isLoading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
