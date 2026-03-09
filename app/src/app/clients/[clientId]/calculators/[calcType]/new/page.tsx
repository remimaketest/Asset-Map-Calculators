import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import EstateAncForm from '@/components/calculators/EstateAncForm'
import { defaultEstateAncInputs } from '@/lib/calculators/estate-anc'
import type { CalculatorType } from '@/lib/types'

export default async function NewCalculationPage({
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

  // Pre-fill prepared_by from profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, practice_name')
    .eq('id', user!.id)
    .single()

  const defaults = defaultEstateAncInputs()
  defaults.planner.prepared_by = profile?.full_name ?? ''
  defaults.planner.practice = profile?.practice_name ?? ''
  defaults.personal.client_name = client.name

  if (calcType === 'estate_anc') {
    return (
      <EstateAncForm
        clientId={clientId}
        clientName={client.name}
        initialData={defaults}
        submissionId={null}
      />
    )
  }

  return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-[var(--text-2)]">This calculator is coming soon.</p>
    </div>
  )
}
