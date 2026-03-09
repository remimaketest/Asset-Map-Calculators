'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface AppNavProps {
  userEmail: string
  userName: string
  practiceName: string
}

export default function AppNav({ userEmail, userName, practiceName }: AppNavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  const displayName = userName || userEmail.split('@')[0]

  return (
    <header className="sticky top-0 z-40 bg-[var(--surface)] border-b border-[var(--border)]">
      <div className="w-full max-w-7xl mx-auto px-8 sm:px-10 lg:px-16 xl:px-24 h-14 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/clients" className="flex items-center gap-2.5 shrink-0">
          <img
            src="https://workthatmatters.co.za/wp-content/uploads/2019/04/Work-That-Matters-Logo-Stacked-small.png"
            alt="WORK•THAT•MATTERS"
            className="h-8 w-auto object-contain"
          />
          <span className="text-sm font-semibold text-[var(--text)] hidden sm:block">
            {practiceName || 'WTM Calculators'}
          </span>
        </Link>

        {/* Breadcrumb nav */}
        <nav className="flex items-center gap-1 text-sm text-[var(--text-2)] flex-1 min-w-0 overflow-hidden">
          <Link
            href="/clients"
            className={`px-2 py-1 rounded hover:bg-[var(--surface-2)] transition-colors truncate ${
              pathname === '/clients' ? 'text-[var(--text)] font-medium' : ''
            }`}
          >
            Clients
          </Link>
        </nav>

        {/* User */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[var(--text-3)] hidden md:block truncate max-w-[140px]">
            {displayName}
          </span>
          <button
            onClick={handleSignOut}
            disabled={signingOut}
            className="text-xs text-[var(--text-2)] px-3 py-1.5 rounded border border-[var(--border)] hover:bg-[var(--surface-2)] transition-colors disabled:opacity-50"
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </div>
    </header>
  )
}
