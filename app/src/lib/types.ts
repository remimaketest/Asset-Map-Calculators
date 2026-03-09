export type CalculatorType =
  | 'estate_anc'
  | 'estate_cop'
  | 'estate_single'
  | 'income_tax'
  | 'loan_repayment'

export const CALCULATOR_LABELS: Record<CalculatorType, string> = {
  estate_anc: 'Estate Planning (ANC)',
  estate_cop: 'Estate Planning (COP)',
  estate_single: 'Estate Planning (Single)',
  income_tax: 'Income Tax',
  loan_repayment: 'Loan Repayment',
}

export interface Profile {
  id: string
  full_name: string | null
  practice_name: string | null
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  user_id: string
  name: string
  notes: string | null
  is_archived: boolean
  created_at: string
  updated_at: string
}

export interface Submission {
  id: string
  client_id: string
  user_id: string
  calculator_type: CalculatorType
  label: string | null
  input_data: Record<string, unknown>
  results: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

// Estate ANC specific types
export interface AssetRow {
  market_value: number
  base_cost: number
  sold_at_death: boolean
  pct_spouse: number
  pct_other: number
}

export interface PolicyRow {
  market_value: number
  pct_spouse: number
  pct_other: number
}

export interface EstateAncInputs {
  planner: {
    prepared_by: string
    practice: string
    date: string
  }
  personal: {
    client_name: string
    spouse_name: string
  }
  additional: {
    residue_to_spouse: boolean
    married_with_accrual: boolean
  }
  accrual: {
    client_commencement_value: number
    client_assets_excluded: number
    spouse_commencement_value: number
    spouse_assets_excluded: number
    years_married: number
  }
  client: {
    assets: {
      primary_residence: AssetRow
      other_property: AssetRow
      small_business: AssetRow
      other_business: AssetRow
      unit_trusts: AssetRow
      shares: AssetRow
    }
    policies: {
      endowments: PolicyRow
      life_policies: PolicyRow
    }
    total_liabilities: number
    executor_fee_rate: number
    marginal_tax_rate: number
  }
  spouse: {
    assets: {
      primary_residence: AssetRow
      other_property: AssetRow
      small_business: AssetRow
      other_business: AssetRow
      unit_trusts: AssetRow
      shares: AssetRow
    }
    policies: {
      endowments: PolicyRow
      life_policies: PolicyRow
    }
    total_liabilities: number
    executor_fee_rate: number
    marginal_tax_rate: number
  }
  simultaneous: {
    client_executor_fee_rate: number
    spouse_executor_fee_rate: number
  }
}

export interface EstateAncResults {
  client: {
    estate_duty: number
    executors_fees: number
    capital_gains_tax: number
    total_estate_cost: number
    liabilities: number
    accrual_claim: number
    additional_expenses: number
    total_liquidity: number
  }
  spouse: {
    estate_duty: number
    executors_fees: number
    capital_gains_tax: number
    total_estate_cost: number
    liabilities: number
    accrual_claim: number
    additional_expenses: number
    total_liquidity: number
  }
  simultaneous_client: {
    estate_duty: number
    executors_fees: number
    capital_gains_tax: number
    total_estate_cost: number
    liabilities: number
    accrual_claim: number
    additional_expenses: number
    total_liquidity: number
  }
  simultaneous_spouse: {
    estate_duty: number
    executors_fees: number
    capital_gains_tax: number
    total_estate_cost: number
    liabilities: number
    accrual_claim: number
    additional_expenses: number
    total_liquidity: number
  }
}
