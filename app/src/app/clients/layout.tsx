import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AppNav from '@/components/AppNav'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, practice_name')
    .eq('id', user.id)
    .single()

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg)]">
      <AppNav
        userEmail={user.email ?? ''}
        userName={profile?.full_name ?? ''}
        practiceName={profile?.practice_name ?? ''}
      />
      <main className="flex-1 w-full max-w-7xl mx-auto px-8 sm:px-10 lg:px-16 xl:px-24 py-8">
        {children}
      </main>
    </div>
  )
}
