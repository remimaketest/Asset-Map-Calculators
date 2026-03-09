import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import EstateAncForm from '@/components/calculators/EstateAncForm'
import type { CalculatorType, EstateAncInputs } from '@/lib/types'

export default async function SubmissionPage({
  params,
}: {
  params: Promise<{ clientId: string; calcType: string; submissionId: string }>
}) {
  const { clientId, calcType, submissionId } = await params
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

  const { data: submission } = await supabase
    .from('submissions')
    .select('id, input_data, results')
    .eq('id', submissionId)
    .eq('user_id', user!.id)
    .single()

  if (!submission) notFound()

  if (calcType === 'estate_anc') {
    return (
      <EstateAncForm
        clientId={clientId}
        clientName={client.name}
        initialData={submission.input_data as EstateAncInputs}
        submissionId={submissionId}
      />
    )
  }

  return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-[var(--text-2)]">This calculator is coming soon.</p>
    </div>
  )
}
