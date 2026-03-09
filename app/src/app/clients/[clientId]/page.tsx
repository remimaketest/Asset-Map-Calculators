import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { CALCULATOR_LABELS, type CalculatorType } from '@/lib/types'

const ALL_CALCULATORS: CalculatorType[] = [
  'estate_anc',
  'estate_cop',
  'estate_single',
  'income_tax',
  'loan_repayment',
]

const CALCULATOR_DESCRIPTIONS: Record<CalculatorType, string> = {
  estate_anc: 'ANC — Antenuptial contract couple',
  estate_cop: 'COP — Community of property couple',
  estate_single: 'Single person estate planning',
  income_tax: 'Individual income tax calculation',
  loan_repayment: 'Loan / bond repayment schedule',
}

const CALCULATOR_AVAILABLE: Record<CalculatorType, boolean> = {
  estate_anc: true,
  estate_cop: false,
  estate_single: false,
  income_tax: false,
  loan_repayment: false,
}

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ clientId: string }>
}) {
  const { clientId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: client } = await supabase
    .from('clients')
    .select('*')
    .eq('id', clientId)
    .eq('user_id', user!.id)
    .single()

  if (!client) notFound()

  // Get latest submission per calculator type
  const { data: submissions } = await supabase
    .from('submissions')
    .select('calculator_type, created_at, label, id')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })

  // Build map: type → latest submission
  const latestMap: Record<string, { id: string; created_at: string; label: string | null }> = {}
  const countMap: Record<string, number> = {}
  for (const sub of submissions ?? []) {
    countMap[sub.calculator_type] = (countMap[sub.calculator_type] ?? 0) + 1
    if (!latestMap[sub.calculator_type]) {
      latestMap[sub.calculator_type] = {
        id: sub.id,
        created_at: sub.created_at,
        label: sub.label,
      }
    }
  }

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm text-[var(--text-2)] mb-6">
        <Link href="/clients" className="hover:text-[var(--text)] transition-colors">Clients</Link>
        <svg className="w-3.5 h-3.5 text-[var(--text-3)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <span className="text-[var(--text)] font-medium">{client.name}</span>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)]">{client.name}</h1>
          {client.notes && (
            <p className="text-sm text-[var(--text-2)] mt-0.5">{client.notes}</p>
          )}
        </div>
      </div>

      <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)] mb-3">
        Calculators
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {ALL_CALCULATORS.map((calcType) => {
          const latest = latestMap[calcType]
          const count = countMap[calcType] ?? 0
          const available = CALCULATOR_AVAILABLE[calcType]

          return (
            <div
              key={calcType}
              className={`relative bg-[var(--surface)] border rounded-lg p-6 flex flex-col gap-3 ${
                available
                  ? 'border-[var(--border)] hover:border-[var(--brand)] hover:shadow-sm transition-all duration-150'
                  : 'border-[var(--border)] opacity-50'
              }`}
            >
              {!available && (
                <span className="absolute top-4 right-4 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-3)] bg-[var(--surface-2)] px-2.5 py-1 rounded">
                  Coming soon
                </span>
              )}

              <div>
                <p className="font-medium text-[var(--text)] text-sm">{CALCULATOR_LABELS[calcType]}</p>
                <p className="text-xs text-[var(--text-3)] mt-0.5">{CALCULATOR_DESCRIPTIONS[calcType]}</p>
              </div>

              {latest ? (
                <div className="text-xs text-[var(--text-2)] border-t border-[var(--border)] pt-3">
                  <p>
                    Last run{' '}
                    <span className="font-medium text-[var(--text)]">
                      {new Date(latest.created_at).toLocaleDateString('en-ZA', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </span>
                    {latest.label && <span className="text-[var(--text-3)]"> — {latest.label}</span>}
                  </p>
                  <p className="text-[var(--text-3)] mt-0.5">{count} saved {count === 1 ? 'version' : 'versions'}</p>
                </div>
              ) : (
                <div className="text-xs text-[var(--text-3)] border-t border-[var(--border)] pt-3">
                  Never used
                </div>
              )}

              {available && (
                <div className="flex gap-2 mt-auto">
                  {latest && (
                    <Link
                      href={`/clients/${clientId}/calculators/${calcType}`}
                      className="flex-1 text-center text-xs py-1.5 rounded border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-2)] transition-colors"
                    >
                      History
                    </Link>
                  )}
                  <Link
                    href={`/clients/${clientId}/calculators/${calcType}/new`}
                    className="flex-1 text-center text-xs py-1.5 rounded bg-[var(--brand)] text-white hover:bg-[#2aa3d4] transition-colors"
                  >
                    {latest ? 'New' : 'Start'}
                  </Link>
                  {latest && (
                    <Link
                      href={`/clients/${clientId}/calculators/${calcType}/${latest.id}`}
                      className="flex-1 text-center text-xs py-1.5 rounded border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-2)] transition-colors"
                    >
                      Load last
                    </Link>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
