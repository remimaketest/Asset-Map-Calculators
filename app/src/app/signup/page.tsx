'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'

export default function SignupPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    full_name: '',
    practice_name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function update(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!form.full_name.trim()) {
      setError('Please enter your full name.')
      return
    }
    if (!form.email.trim()) {
      setError('Please enter your email address.')
      return
    }
    if (!form.password) {
      setError('Please create a password.')
      return
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    const supabase = createClient()

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
    })

    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    // Update profile with name + practice
    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: form.full_name,
        practice_name: form.practice_name,
      })
    }

    router.push('/clients')
    router.refresh()
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-[var(--bg)] px-6 sm:px-8 lg:px-12 xl:px-20 py-12">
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
      <div className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-lg px-10 py-8 shadow-sm">
        <h1 className="text-lg font-semibold text-[var(--text)] mb-1">Create an account</h1>
        <p className="text-sm text-[var(--text-2)] mb-6">Get started in under a minute</p>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <Input
            label="Full name"
            type="text"
            value={form.full_name}
            onChange={(e) => update('full_name', e.target.value)}
            placeholder="Jane Smith"
            required
          />
          <Input
            label="Practice name"
            type="text"
            value={form.practice_name}
            onChange={(e) => update('practice_name', e.target.value)}
            placeholder="Smith Financial Advisors"
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="you@practice.co.za"
            required
            autoComplete="email"
          />
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
            placeholder="Min. 8 characters"
            required
            autoComplete="new-password"
          />
          <Input
            label="Confirm password"
            type="password"
            value={form.confirmPassword}
            onChange={(e) => update('confirmPassword', e.target.value)}
            placeholder="Repeat password"
            required
          />

          {error && (
            <p role="alert" className="text-sm text-[var(--accent)] bg-[var(--accent)]/5 border border-[var(--accent)]/20 rounded-lg px-4 py-3">
              {error}
            </p>
          )}

          <Button type="submit" loading={loading} size="lg" className="w-full mt-1">
            Create account
          </Button>
        </form>
      </div>

      <p className="mt-5 text-sm text-[var(--text-2)]">
        Already have an account?{' '}
        <Link href="/login" className="text-[var(--brand)] hover:underline font-medium">
          Log in
        </Link>
      </p>
    </div>
  )
}
