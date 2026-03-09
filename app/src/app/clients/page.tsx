import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import AddClientButton from '@/components/AddClientButton'
import type { Client } from '@/lib/types'

export default async function ClientsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: clients } = await supabase
    .from('clients')
    .select('*')
    .eq('user_id', user!.id)
    .eq('is_archived', false)
    .order('name')

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)]">Clients</h1>
          <p className="text-sm text-[var(--text-2)] mt-0.5">
            {clients?.length ?? 0} active {(clients?.length ?? 0) === 1 ? 'client' : 'clients'}
          </p>
        </div>
        <AddClientButton />
      </div>

      {(!clients || clients.length === 0) ? (
        <div className="flex flex-col items-center justify-center py-24 px-8 text-center border border-dashed border-[var(--border)] rounded-lg bg-[var(--surface)]">
          <div className="w-12 h-12 rounded-full bg-[var(--surface-2)] flex items-center justify-center mb-4">
            <svg className="w-5 h-5 text-[var(--text-3)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-sm font-medium text-[var(--text)]">No clients yet</p>
          <p className="text-sm text-[var(--text-2)] mt-1">Add your first client to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(clients as Client[]).map((client) => (
            <Link
              key={client.id}
              href={`/clients/${client.id}`}
              className="group block bg-[var(--surface)] border border-[var(--border)] rounded-lg p-6 hover:border-[var(--brand)] hover:shadow-sm transition-all duration-150"
            >
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-[var(--text)] truncate group-hover:text-[var(--brand)] transition-colors">
                    {client.name}
                  </p>
                  {client.notes && (
                    <p className="text-xs text-[var(--text-3)] mt-1 truncate">{client.notes}</p>
                  )}
                  <p className="text-xs text-[var(--text-3)] mt-2">
                    Added {new Date(client.created_at).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <svg className="w-4 h-4 text-[var(--text-3)] group-hover:text-[var(--brand)] transition-colors shrink-0 mt-0.5 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
