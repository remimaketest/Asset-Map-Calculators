import type { EstateAncResults } from '@/lib/types'

interface Props {
  results: EstateAncResults
  clientName: string
  spouseName: string
}

function fmt(n: number) {
  return `R ${n.toLocaleString('en-ZA', { maximumFractionDigits: 0 })}`
}

function ResultColumn({
  title,
  data,
  highlight,
}: {
  title: string
  data: EstateAncResults['client']
  highlight?: boolean
}) {
  return (
    <div className={`flex flex-col ${highlight ? 'bg-[var(--brand)]/5 border border-[var(--brand)]/20 rounded-lg p-5' : 'p-5 border border-[var(--border)] rounded-lg bg-[var(--surface)]'}`}>
      <p className={`text-xs font-semibold uppercase tracking-wider mb-5 ${highlight ? 'text-[var(--brand)]' : 'text-[var(--text-2)]'}`}>
        {title}
      </p>

      <div className="flex flex-col gap-4">
        <ResultRow label="Estate Duty" value={data.estate_duty} />
        <ResultRow label="Executor's Fees" value={data.executors_fees} />
        <ResultRow label="Capital Gains Tax" value={data.capital_gains_tax} />
        <div className="border-t border-[var(--border)] pt-3 mt-1">
          <ResultRow label="Total Estate Cost" value={data.total_estate_cost} bold />
        </div>
        <div className="border-t border-[var(--border)] pt-3 mt-1">
          <ResultRow label="+ Liabilities" value={data.liabilities} dimmed />
          {data.accrual_claim > 0 && <ResultRow label="+ Accrual Claim" value={data.accrual_claim} dimmed />}
          <ResultRow label="+ Add. Expenses" value={data.additional_expenses} dimmed />
          <ResultRow label="Total Liquidity Need" value={data.total_liquidity} bold accent />
        </div>
      </div>
    </div>
  )
}

function ResultRow({
  label, value, bold, dimmed, accent,
}: {
  label: string; value: number; bold?: boolean; dimmed?: boolean; accent?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className={`text-xs ${dimmed ? 'text-[var(--text-3)]' : 'text-[var(--text-2)]'}`}>{label}</span>
      <span className={[
        'text-sm font-mono tabular-nums',
        bold ? 'font-semibold' : '',
        accent ? 'text-[var(--accent)]' : 'text-[var(--text)]',
        dimmed ? 'text-[var(--text-3)]' : '',
      ].join(' ')}>
        {fmt(value)}
      </span>
    </div>
  )
}

export default function ResultsPanel({ results, clientName, spouseName }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-base font-semibold text-[var(--text)] mb-1">Results</h2>
        <p className="text-sm text-[var(--text-2)]">
          Estate costs and liquidity requirements across four death scenarios.
        </p>
      </div>

      {/* Primary scenarios */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)] mb-3">
          Primary Death Scenarios
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ResultColumn
            title={`${clientName} dies first`}
            data={results.client}
            highlight
          />
          <ResultColumn
            title={`${spouseName} dies first`}
            data={results.spouse}
            highlight
          />
        </div>
      </div>

      {/* Simultaneous */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)] mb-3">
          Simultaneous Death
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ResultColumn
            title={`${clientName} (simultaneous)`}
            data={results.simultaneous_client}
          />
          <ResultColumn
            title={`${spouseName} (simultaneous)`}
            data={results.simultaneous_spouse}
          />
        </div>
      </div>

      {/* Summary bar */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-lg p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)] mb-4">Summary</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
          {[
            { label: `${clientName} — Total`, value: results.client.total_estate_cost },
            { label: `${spouseName} — Total`, value: results.spouse.total_estate_cost },
            { label: `${clientName} — Liquidity`, value: results.client.total_liquidity },
            { label: `${spouseName} — Liquidity`, value: results.spouse.total_liquidity },
          ].map((item) => (
            <div key={item.label}>
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-3)]">{item.label}</p>
              <p className="text-lg font-semibold text-[var(--text)] font-mono mt-0.5">
                {fmt(item.value)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-[var(--text-3)] italic">
        Enjoy using this tool at your complete discretion. You are entirely responsible for the advice
        you give to your clients, regardless of tools used along the way.
      </p>
    </div>
  )
}
