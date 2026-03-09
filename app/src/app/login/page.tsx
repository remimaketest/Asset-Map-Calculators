'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Please enter your email address.')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    router.push('/clients')
    router.refresh()
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-[var(--bg)] px-6 sm:px-8 lg:px-12 xl:px-20">
      {/* Logo */}
      <div className="mb-8 flex flex-col items-center gap-3">
        <img
          src="https://workthatmatters.co.za/wp-content/uploads/2019/04/Work-That-Matters-Logo-Stacked-small.png"
          alt="WORK•THAT•MATTERS"
          className="h-12 w-auto object-contain"
        />
        <p className="text-xs text-[var(--text-3)]">Calculators</p>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-[var(--surface)] border border-[var(--border)] rounded-lg px-10 py-8 shadow-sm">
        <h1 className="text-lg font-semibold text-[var(--text)] mb-1">Welcome back</h1>
        <p className="text-sm text-[var(--text-2)] mb-6">Sign in to your account</p>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@practice.co.za"
            required
            autoComplete="email"
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            autoComplete="current-password"
          />

          {error && (
            <p role="alert" className="text-sm text-[var(--accent)] bg-[var(--accent)]/5 border border-[var(--accent)]/20 rounded-lg px-4 py-3">
              {error}
            </p>
          )}

          <Button type="submit" loading={loading} size="lg" className="w-full mt-1">
            Sign in
          </Button>
        </form>
      </div>

      <p className="mt-5 text-sm text-[var(--text-2)]">
        Don&apos;t have an account?{' '}
        <Link href="/signup" className="text-[var(--brand)] hover:underline font-medium">
          Sign up
        </Link>
      </p>
    </div>
  )
}
