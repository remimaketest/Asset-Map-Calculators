import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { CALCULATOR_LABELS, type CalculatorType } from '@/lib/types'

function formatCurrency(n: number) {
  return `R ${n.toLocaleString('en-ZA', { maximumFractionDigits: 0 })}`
}

export default async function CalculatorHistoryPage({
  params,
}: {
  params: Promise<{ clientId: string; calcType: string }>
}) {
  const { clientId, calcType } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: client } = await supabase
    .from('clients')
    .select('name')
    .eq('id', clientId)
    .eq('user_id', user!.id)
    .single()

  if (!client) notFound()

  const validTypes: CalculatorType[] = ['estate_anc', 'estate_cop', 'estate_single', 'income_tax', 'loan_repayment']
  if (!validTypes.includes(calcType as CalculatorType)) notFound()

  const { data: submissions } = await supabase
    .from('submissions')
    .select('id, label, created_at, results, input_data')
    .eq('client_id', clientId)
    .eq('calculator_type', calcType)
    .order('created_at', { ascending: false })

  const calcLabel = CALCULATOR_LABELS[calcType as CalculatorType]

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm text-[var(--text-2)] mb-6 flex-wrap">
        <Link href="/clients" className="hover:text-[var(--text)] transition-colors">Clients</Link>
        <svg className="w-3.5 h-3.5 text-[var(--text-3)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <Link href={`/clients/${clientId}`} className="hover:text-[var(--text)] transition-colors truncate">
          {client.name}
        </Link>
        <svg className="w-3.5 h-3.5 text-[var(--text-3)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <span className="text-[var(--text)] font-medium">{calcLabel}</span>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)]">{calcLabel}</h1>
          <p className="text-sm text-[var(--text-2)] mt-0.5">
            {submissions?.length ?? 0} saved {(submissions?.length ?? 0) === 1 ? 'version' : 'versions'}
          </p>
        </div>
        <Link
          href={`/clients/${clientId}/calculators/${calcType}/new`}
          className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 bg-[var(--brand)] text-white rounded hover:bg-[#2aa3d4] transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          New calculation
        </Link>
      </div>

      {!submissions?.length ? (
        <div className="flex flex-col items-center justify-center py-24 px-8 text-center border border-dashed border-[var(--border)] rounded-lg bg-[var(--surface)]">
          <p className="text-sm text-[var(--text-2)]">No calculations saved yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {submissions.map((sub, i) => {
            const results = sub.results as Record<string, Record<string, number>> | null
            const personal = (sub.input_data as { personal?: { client_name?: string; spouse_name?: string } })?.personal

            return (
              <Link
                key={sub.id}
                href={`/clients/${clientId}/calculators/${calcType}/${sub.id}`}
                className="group bg-[var(--surface)] border border-[var(--border)] rounded-lg px-6 py-5 hover:border-[var(--brand)] hover:shadow-sm transition-all duration-150 flex items-center gap-4"
              >
                {/* Version badge */}
                <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] flex items-center justify-center shrink-0">
                  <span className="text-xs font-semibold text-[var(--text-2)]">
                    v{(submissions.length - i)}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-sm font-medium text-[var(--text)]">
                      {sub.label || new Date(sub.created_at).toLocaleDateString('en-ZA', {
                        day: 'numeric', month: 'long', year: 'numeric',
                      })}
                    </span>
                    {i === 0 && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--brand)] bg-[var(--brand)]/10 px-1.5 py-0.5 rounded">
                        Latest
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    {personal?.client_name && (
                      <span className="text-xs text-[var(--text-2)]">
                        {personal.client_name}
                        {personal.spouse_name ? ` & ${personal.spouse_name}` : ''}
                      </span>
                    )}
                    <span className="text-xs text-[var(--text-3)]">
                      {new Date(sub.created_at).toLocaleTimeString('en-ZA', {
                        hour: '2-digit', minute: '2-digit',
                      })} · {new Date(sub.created_at).toLocaleDateString('en-ZA', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                {/* Results summary */}
                {results?.client && (
                  <div className="hidden sm:flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wider text-[var(--text-3)]">Client total</p>
                      <p className="text-sm font-semibold text-[var(--text)] font-mono">
                        {formatCurrency(results.client.total_estate_cost)}
                      </p>
                    </div>
                    {results.spouse && (
                      <div className="text-right">
                        <p className="text-[10px] uppercase tracking-wider text-[var(--text-3)]">Spouse total</p>
                        <p className="text-sm font-semibold text-[var(--text)] font-mono">
                          {formatCurrency(results.spouse.total_estate_cost)}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <svg className="w-4 h-4 text-[var(--text-3)] group-hover:text-[var(--brand)] transition-colors shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
