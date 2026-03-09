'use client'

import { useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { calculateEstateAnc } from '@/lib/calculators/estate-anc'
import type { EstateAncInputs, EstateAncResults, AssetRow, PolicyRow } from '@/lib/types'
import Button from '@/components/ui/Button'
import CurrencyInput from '@/components/ui/CurrencyInput'
import ResultsPanel from '@/components/calculators/ResultsPanel'

interface Props {
  clientId: string
  clientName: string
  initialData: EstateAncInputs
  submissionId: string | null
}

type Section = 'planner' | 'personal' | 'client' | 'spouse' | 'accrual' | 'results'

const ASSET_LABELS = [
  'Primary Residence',
  'Other Property / Cash & Lifestyle',
  'Small Business Interest',
  'Other Business Interest',
  'Unit Trusts',
  'Shares',
] as const

const ASSET_KEYS = [
  'primary_residence',
  'other_property',
  'small_business',
  'other_business',
  'unit_trusts',
  'shares',
] as const

const POLICY_KEYS = ['endowments', 'life_policies'] as const
const POLICY_LABELS = ['Endowments', 'Life Policies (Unapproved)'] as const

function formatCurrency(n: number) {
  if (!n) return '—'
  return `R ${n.toLocaleString('en-ZA', { maximumFractionDigits: 0 })}`
}

export default function EstateAncForm({ clientId, clientName, initialData, submissionId }: Props) {
  const router = useRouter()
  const [data, setData] = useState<EstateAncInputs>(initialData)
  const [results, setResults] = useState<EstateAncResults | null>(null)
  const [activeSection, setActiveSection] = useState<Section>('personal')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [label, setLabel] = useState('')
  const [calculated, setCalculated] = useState(false)

  // Recalculate whenever data changes
  useEffect(() => {
    if (calculated) {
      setResults(calculateEstateAnc(data))
    }
  }, [data, calculated])

  function update<K extends keyof EstateAncInputs>(section: K, value: EstateAncInputs[K]) {
    setData((prev) => ({ ...prev, [section]: value }))
  }

  function updateAsset(
    person: 'client' | 'spouse',
    key: typeof ASSET_KEYS[number],
    field: keyof AssetRow,
    value: number | boolean
  ) {
    setData((prev) => ({
      ...prev,
      [person]: {
        ...prev[person],
        assets: {
          ...prev[person].assets,
          [key]: { ...prev[person].assets[key], [field]: value },
        },
      },
    }))
  }

  function updatePolicy(
    person: 'client' | 'spouse',
    key: typeof POLICY_KEYS[number],
    field: keyof PolicyRow,
    value: number
  ) {
    setData((prev) => ({
      ...prev,
      [person]: {
        ...prev[person],
        policies: {
          ...prev[person].policies,
          [key]: { ...prev[person].policies[key], [field]: value },
        },
      },
    }))
  }

  function handleCalculate() {
    setResults(calculateEstateAnc(data))
    setCalculated(true)
    setActiveSection('results')
  }

  async function handleSave() {
    setSaving(true)
    setSaveError('')

    const calculatedResults = calculateEstateAnc(data)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (submissionId) {
      // Update existing
      const { error } = await supabase
        .from('submissions')
        .update({
          input_data: data,
          results: calculatedResults,
          label: label || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', submissionId)
        .eq('user_id', user!.id)

      if (error) { setSaveError(error.message); setSaving(false); return }
    } else {
      // New submission
      const { error } = await supabase.from('submissions').insert({
        client_id: clientId,
        user_id: user!.id,
        calculator_type: 'estate_anc',
        label: label || null,
        input_data: data,
        results: calculatedResults,
      })

      if (error) { setSaveError(error.message); setSaving(false); return }
    }

    setSaving(false)
    router.push(`/clients/${clientId}`)
    router.refresh()
  }

  const sections: { key: Section; label: string }[] = [
    { key: 'personal', label: 'Personal Details' },
    { key: 'client', label: 'Client Data' },
    { key: 'spouse', label: 'Spouse Data' },
    ...(data.additional.married_with_accrual ? [{ key: 'accrual' as Section, label: 'Accrual' }] : []),
    { key: 'results', label: 'Results' },
  ]

  return (
    <div className="flex flex-col gap-0">
      {/* Breadcrumb + header */}
      <div className="flex items-center gap-1.5 text-sm text-[var(--text-2)] mb-6 flex-wrap">
        <Link href="/clients" className="hover:text-[var(--text)] transition-colors">Clients</Link>
        <ChevronRight />
        <Link href={`/clients/${clientId}`} className="hover:text-[var(--text)] transition-colors truncate">
          {clientName}
        </Link>
        <ChevronRight />
        <span className="text-[var(--text)] font-medium">Estate Planning (ANC)</span>
      </div>

      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)]">Estate Planning — ANC</h1>
          <p className="text-sm text-[var(--text-2)] mt-0.5">{clientName}</p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label (optional)"
            className="text-sm border border-[var(--border)] rounded px-4 py-2.5 bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--text-3)] focus:outline-none focus:border-[var(--brand)] w-44"
          />
          <Button variant="secondary" onClick={handleCalculate}>
            Calculate
          </Button>
          <Button onClick={handleSave} loading={saving}>
            {submissionId ? 'Save changes' : 'Save'}
          </Button>
        </div>
      </div>

      {saveError && (
        <div className="mb-4 text-xs text-[var(--accent)] bg-[var(--accent)]/5 border border-[var(--accent)]/20 rounded px-3 py-2">
          {saveError}
        </div>
      )}

      {/* Tab nav */}
      <div className="flex items-center gap-0 border-b border-[var(--border)] mb-6 overflow-x-auto">
        {sections.map((s) => (
          <button
            key={s.key}
            onClick={() => setActiveSection(s.key)}
            className={[
              'px-5 py-3 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors',
              activeSection === s.key
                ? 'border-[var(--brand)] text-[var(--brand)] font-medium'
                : 'border-transparent text-[var(--text-2)] hover:text-[var(--text)]',
              s.key === 'results' && results ? 'font-medium' : '',
            ].join(' ')}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* ── PERSONAL DETAILS ─────────────────────────────────────────────────── */}
      {activeSection === 'personal' && (
        <div className="flex flex-col gap-6">
          <FormCard title="Planner Details">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <TextInput
                label="Prepared by"
                value={data.planner.prepared_by}
                onChange={(v) => update('planner', { ...data.planner, prepared_by: v })}
              />
              <TextInput
                label="Practice"
                value={data.planner.practice}
                onChange={(v) => update('planner', { ...data.planner, practice: v })}
              />
              <TextInput
                label="Date"
                value={data.planner.date}
                onChange={(v) => update('planner', { ...data.planner, date: v })}
                type="date"
              />
            </div>
          </FormCard>

          <FormCard title="Personal Details">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <TextInput
                label="Client name"
                value={data.personal.client_name}
                onChange={(v) => update('personal', { ...data.personal, client_name: v })}
                required
              />
              <TextInput
                label="Spouse name"
                value={data.personal.spouse_name}
                onChange={(v) => update('personal', { ...data.personal, spouse_name: v })}
                required
              />
            </div>
          </FormCard>

          <FormCard title="Additional Information">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <ToggleField
                label="Residue to spouse"
                value={data.additional.residue_to_spouse}
                onChange={(v) => update('additional', { ...data.additional, residue_to_spouse: v })}
                hint="Does the will leave the residue of the estate to the spouse?"
              />
              <ToggleField
                label="Married with accrual"
                value={data.additional.married_with_accrual}
                onChange={(v) => update('additional', { ...data.additional, married_with_accrual: v })}
                hint="Is the ANC subject to the accrual system?"
              />
            </div>
          </FormCard>

          <div className="flex justify-end">
            <Button onClick={() => setActiveSection('client')}>
              Continue to Client Data →
            </Button>
          </div>
        </div>
      )}

      {/* ── CLIENT DATA ──────────────────────────────────────────────────────── */}
      {activeSection === 'client' && (
        <PersonSection
          person="client"
          label={data.personal.client_name || 'Client'}
          personData={data.client}
          updateAsset={(key, field, value) => updateAsset('client', key, field, value)}
          updatePolicy={(key, field, value) => updatePolicy('client', key, field, value)}
          onUpdate={(updates) => update('client', { ...data.client, ...updates })}
          onNext={() => setActiveSection('spouse')}
        />
      )}

      {/* ── SPOUSE DATA ──────────────────────────────────────────────────────── */}
      {activeSection === 'spouse' && (
        <PersonSection
          person="spouse"
          label={data.personal.spouse_name || 'Spouse'}
          personData={data.spouse}
          updateAsset={(key, field, value) => updateAsset('spouse', key, field, value)}
          updatePolicy={(key, field, value) => updatePolicy('spouse', key, field, value)}
          onUpdate={(updates) => update('spouse', { ...data.spouse, ...updates })}
          onNext={() => setActiveSection(data.additional.married_with_accrual ? 'accrual' : 'results')}
          isSpouse
        />
      )}

      {/* ── ACCRUAL ──────────────────────────────────────────────────────────── */}
      {activeSection === 'accrual' && data.additional.married_with_accrual && (
        <div className="flex flex-col gap-6">
          <FormCard title="Accrual Details">
            <p className="text-xs text-[var(--text-2)] mb-4">
              The accrual system equalises the growth of both estates. Enter commencement values and exclusions.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex flex-col gap-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)]">
                  {data.personal.client_name || 'Client'}
                </p>
                <CurrencyInput
                  label="Commencement value"
                  value={data.accrual.client_commencement_value}
                  onChange={(v) => update('accrual', { ...data.accrual, client_commencement_value: v })}
                />
                <CurrencyInput
                  label="Assets excluded from accrual"
                  value={data.accrual.client_assets_excluded}
                  onChange={(v) => update('accrual', { ...data.accrual, client_assets_excluded: v })}
                />
              </div>
              <div className="flex flex-col gap-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)]">
                  {data.personal.spouse_name || 'Spouse'}
                </p>
                <CurrencyInput
                  label="Commencement value"
                  value={data.accrual.spouse_commencement_value}
                  onChange={(v) => update('accrual', { ...data.accrual, spouse_commencement_value: v })}
                />
                <CurrencyInput
                  label="Assets excluded from accrual"
                  value={data.accrual.spouse_assets_excluded}
                  onChange={(v) => update('accrual', { ...data.accrual, spouse_assets_excluded: v })}
                />
              </div>
            </div>
            <div className="mt-4 max-w-xs">
              <CurrencyInput
                label="Years married"
                value={data.accrual.years_married}
                onChange={(v) => update('accrual', { ...data.accrual, years_married: v })}
                prefix=""
                suffix="yrs"
              />
            </div>
          </FormCard>

          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setActiveSection('spouse')}>← Spouse</Button>
            <Button onClick={handleCalculate}>Calculate Results →</Button>
          </div>
        </div>
      )}

      {/* ── RESULTS ──────────────────────────────────────────────────────────── */}
      {activeSection === 'results' && (
        <div className="flex flex-col gap-4">
          {!results ? (
            <div className="flex flex-col items-center gap-4 py-16">
              <p className="text-sm text-[var(--text-2)]">Click Calculate to see results.</p>
              <Button onClick={handleCalculate}>Calculate now</Button>
            </div>
          ) : (
            <ResultsPanel
              results={results}
              clientName={data.personal.client_name || 'Client'}
              spouseName={data.personal.spouse_name || 'Spouse'}
            />
          )}
        </div>
      )}
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ChevronRight() {
  return (
    <svg className="w-3.5 h-3.5 text-[var(--text-3)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  )
}

function FormCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-lg overflow-hidden">
      <div className="px-6 py-4 border-b border-[var(--border)] bg-[var(--surface-2)]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-2)]">{title}</h3>
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

function TextInput({
  label, value, onChange, type = 'text', required,
}: {
  label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean
}) {
  const id = label.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-xs font-medium text-[var(--text-2)] uppercase tracking-wider">
        {label}{required && <span className="text-[var(--accent)] ml-0.5">*</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full bg-[var(--surface)] border border-[var(--border)] rounded text-sm text-[var(--text)] px-4 py-2.5 focus:outline-none focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)]/20 transition-colors placeholder:text-[var(--text-3)]"
      />
    </div>
  )
}

function ToggleField({
  label, value, onChange, hint,
}: {
  label: string; value: boolean; onChange: (v: boolean) => void; hint?: string
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-[var(--text)]">{label}</p>
        {hint && <p className="text-xs text-[var(--text-3)] mt-0.5 max-w-xs">{hint}</p>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!value)}
        className={[
          'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent',
          'transition-colors duration-200 focus:outline-none',
          value ? 'bg-[var(--brand)]' : 'bg-[var(--border)]',
        ].join(' ')}
        role="switch"
        aria-checked={value}
      >
        <span
          className={[
            'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow',
            'transform transition-transform duration-200',
            value ? 'translate-x-4' : 'translate-x-0',
          ].join(' ')}
        />
      </button>
    </div>
  )
}

interface PersonSectionProps {
  person: 'client' | 'spouse'
  label: string
  personData: EstateAncInputs['client']
  updateAsset: (key: typeof ASSET_KEYS[number], field: keyof AssetRow, value: number | boolean) => void
  updatePolicy: (key: typeof POLICY_KEYS[number], field: keyof PolicyRow, value: number) => void
  onUpdate: (updates: Partial<EstateAncInputs['client']>) => void
  onNext: () => void
  isSpouse?: boolean
}

function PersonSection({ person, label, personData, updateAsset, updatePolicy, onUpdate, onNext, isSpouse }: PersonSectionProps) {
  return (
    <div className="flex flex-col gap-6">
      <FormCard title={`${label} — Assets & Investments`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 pr-5 min-w-[160px]">Asset</th>
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 pr-4 text-right min-w-[110px]">Market Value</th>
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 pr-4 text-right min-w-[110px]">Base Cost</th>
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 pr-4 text-center min-w-[80px]">Sold at Death</th>
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 pr-4 text-right min-w-[80px]">% Spouse</th>
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 pr-4 text-right min-w-[80px]">% Other</th>
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 text-right min-w-[80px]">% Estate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {ASSET_KEYS.map((key, i) => {
                const asset = personData.assets[key]
                const pctEstate = Math.max(0, 100 - asset.pct_spouse - asset.pct_other)
                return (
                  <tr key={key} className="group">
                    <td className="py-3 pr-5">
                      <span className="text-xs font-medium text-[var(--text-2)]">{ASSET_LABELS[i]}</span>
                    </td>
                    <td className="py-3 pr-4">
                      <CurrencyInput value={asset.market_value} onChange={(v) => updateAsset(key, 'market_value', v)} />
                    </td>
                    <td className="py-3 pr-4">
                      <CurrencyInput value={asset.base_cost} onChange={(v) => updateAsset(key, 'base_cost', v)} />
                    </td>
                    <td className="py-3 pr-4 text-center">
                      <input
                        type="checkbox"
                        checked={asset.sold_at_death}
                        onChange={(e) => updateAsset(key, 'sold_at_death', e.target.checked)}
                        className="w-4 h-4 rounded border-[var(--border)] accent-[var(--brand)] cursor-pointer"
                      />
                    </td>
                    <td className="py-3 pr-4">
                      <CurrencyInput value={asset.pct_spouse} onChange={(v) => updateAsset(key, 'pct_spouse', Math.min(100, v))} prefix="" suffix="%" />
                    </td>
                    <td className="py-3 pr-4">
                      <CurrencyInput value={asset.pct_other} onChange={(v) => updateAsset(key, 'pct_other', Math.min(100, v))} prefix="" suffix="%" />
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <span className={`text-sm font-mono ${pctEstate < 0 ? 'text-[var(--accent)]' : 'text-[var(--text-3)]'}`}>
                        {pctEstate.toFixed(0)}%
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </FormCard>

      <FormCard title={`${label} — Policies`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 pr-5 min-w-[160px]">Policy</th>
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 pr-4 text-right min-w-[110px]">Market Value</th>
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 pr-4 text-right min-w-[80px]">% Spouse</th>
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 pr-4 text-right min-w-[80px]">% Other</th>
                <th className="text-xs font-medium uppercase tracking-wider text-[var(--text-3)] pb-4 text-right min-w-[80px]">% Estate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {POLICY_KEYS.map((key, i) => {
                const pol = personData.policies[key]
                const pctEstate = Math.max(0, 100 - pol.pct_spouse - pol.pct_other)
                return (
                  <tr key={key}>
                    <td className="py-3 pr-5">
                      <span className="text-xs font-medium text-[var(--text-2)]">{POLICY_LABELS[i]}</span>
                    </td>
                    <td className="py-3 pr-4">
                      <CurrencyInput value={pol.market_value} onChange={(v) => updatePolicy(key, 'market_value', v)} />
                    </td>
                    <td className="py-3 pr-4">
                      <CurrencyInput value={pol.pct_spouse} onChange={(v) => updatePolicy(key, 'pct_spouse', Math.min(100, v))} prefix="" suffix="%" />
                    </td>
                    <td className="py-3 pr-4">
                      <CurrencyInput value={pol.pct_other} onChange={(v) => updatePolicy(key, 'pct_other', Math.min(100, v))} prefix="" suffix="%" />
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <span className={`text-sm font-mono ${pctEstate < 0 ? 'text-[var(--accent)]' : 'text-[var(--text-3)]'}`}>
                        {pctEstate.toFixed(0)}%
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </FormCard>

      <FormCard title={`${label} — Liabilities & Rates`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <CurrencyInput
            label="Total liabilities"
            value={personData.total_liabilities}
            onChange={(v) => onUpdate({ total_liabilities: v })}
          />
          <CurrencyInput
            label="Executor fee rate"
            value={personData.executor_fee_rate * 100}
            onChange={(v) => onUpdate({ executor_fee_rate: v / 100 })}
            prefix=""
            suffix="%"
          />
          <CurrencyInput
            label="Marginal tax rate (CGT)"
            value={personData.marginal_tax_rate}
            onChange={(v) => onUpdate({ marginal_tax_rate: v })}
            prefix=""
            suffix="%"
          />
        </div>
      </FormCard>

      <div className="flex justify-between">
        <Button variant="secondary" onClick={() => {}}>← Back</Button>
        <Button onClick={onNext}>
          Continue {isSpouse ? '→ Accrual / Results' : '→ Spouse Data'}
        </Button>
      </div>
    </div>
  )
}
