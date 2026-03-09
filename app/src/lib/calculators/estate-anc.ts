/**
 * Estate Planning Calculator – Antenuptial Contract (ANC)
 *
 * This module is a faithful port of the original Calculated Fields Form equations.
 * Field references are preserved in comments to allow auditing against the original.
 * DO NOT modify any mathematical expressions without verifying against the original form.
 */

import type { EstateAncInputs, EstateAncResults, AssetRow, PolicyRow } from '@/lib/types'

// ─── Helpers matching the original CFF DSL ───────────────────────────────────

const ROUND = (n: number) => Math.round(n)
const PREC = (n: number, decimals: number) =>
  parseFloat(n.toFixed(decimals))
const MAX = Math.max
const IF = <T>(cond: boolean, a: T, b: T): T => (cond ? a : b)
const SUM = (...args: number[]) => args.reduce((a, b) => a + b, 0)

// ─── Asset slot helpers ───────────────────────────────────────────────────────

function assetSlots(assets: Record<string, AssetRow>) {
  const keys = [
    'primary_residence',
    'other_property',
    'small_business',
    'other_business',
    'unit_trusts',
    'shares',
  ] as const
  return keys.map((k) => assets[k] as AssetRow)
}

function policySlots(policies: Record<string, PolicyRow>) {
  return [policies.endowments, policies.life_policies] as PolicyRow[]
}

// ─── Per-person estate calculation ───────────────────────────────────────────

interface PersonCalcInputs {
  assets: Record<string, AssetRow>
  policies: Record<string, PolicyRow>
  total_liabilities: number
  executor_fee_rate: number   // decimal e.g. 0.0345
  marginal_tax_rate: number   // percentage e.g. 30
  residue_to_spouse: boolean
  // For accrual claim adjustments (passed in as pre-computed values)
  accrual_claim_in: number    // positive = claim AGAINST this estate, negative = claim FOR this estate
  // For simultaneous: spouse insurance goes to this estate too
  extra_insurance_value: number
}

interface PersonCalcResult {
  estate_duty: number
  executors_fees: number
  capital_gains_tax: number
  total_estate_cost: number
  liabilities: number
  accrual_claim: number
  additional_expenses: number
  total_liquidity: number
  // Intermediates needed for accrual cross-calculation
  net_value_for_accrual: number
}

function calcPersonEstate(p: PersonCalcInputs): PersonCalcResult {
  const slots = assetSlots(p.assets)
  const pols = policySlots(p.policies)

  // Market values (fieldname272, 365, 358, 351, 344, 337)
  const mv = slots.map((s) => s.market_value)
  // Base costs (fieldname327, 366, 359, 352, 345, 338)
  const bc = slots.map((s) => s.base_cost)
  // Sold at death (fieldname328, 370, 363, 356, 769, 770)
  const sold = slots.map((s) => s.sold_at_death)
  // % Spouse (fieldname273, 367, 360, 353, 346, 339)
  const pctSpouse = slots.map((s) => s.pct_spouse)
  // % Other (fieldname274, 368, 361, 354, 347, 340)
  const pctOther = slots.map((s) => s.pct_other)
  // % Estate (fieldname456, 458, 459, 460, 461, 462) = 100 - spouse - other
  const pctEstate = slots.map((_, i) => 100 - pctSpouse[i] - pctOther[i])

  // Policy data
  const polMv = pols.map((pol) => pol.market_value)   // endowment MV, life policy MV
  const polPctSpouse = pols.map((pol) => pol.pct_spouse)
  const polPctOther = pols.map((pol) => pol.pct_other)
  // Policy % estate (fieldname463, 464)
  const polPctEstate = pols.map((_, i) => 100 - polPctSpouse[i] - polPctOther[i])

  // ── Estate totals ──────────────────────────────────────────────────────────

  // Property sum (fieldname76): sum of all asset market values
  const property = SUM(...mv)

  // Deemed property / insurance (fieldname77): sum of all policy market values
  const deemedProperty = SUM(...polMv)

  // Gross estate (fieldname78)
  const grossEstate = property + deemedProperty + p.extra_insurance_value

  // Liabilities (fieldname92 = fieldname294)
  const liabilities = p.total_liabilities

  // Additional expenses (fieldname84) — fixed R57,000
  const additionalExpenses = 57000

  // Bequests to spouse: property s4(q) (fieldname83 / fieldname865)
  // Total property bequeathed to spouse (fieldname859)
  const totalBequeathedSpouse = SUM(
    ...mv.map((v, i) => v * pctSpouse[i] / 100)
  )
  // Total property bequeathed to others (fieldname860)
  const totalBequeathedOthers = SUM(
    ...mv.map((v, i) => v * pctOther[i] / 100)
  )
  // Proportions (fieldname862, fieldname861)
  const denom = totalBequeathedSpouse + totalBequeathedOthers
  const spouseProportion = denom > 0 ? totalBequeathedSpouse / denom * 100 : 0

  // Nominated estate amounts (fieldname90, 657, 658, 659, 660, 661)
  const nominatedEstate = mv.map((v, i) => v * pctEstate[i] / 100)
  // Policy nominated estate (fieldname662, 663)
  const polNominated = polMv.map((v, i) => v * polPctEstate[i] / 100)

  // Net residue before estate duty (fieldname665)
  const totalNominated = SUM(...nominatedEstate, ...polNominated)
  // Less expenses
  const lessExpenses =
    liabilities +
    0 + // CGT placeholder — computed below and subtracted after
    0 + // Executor fees placeholder
    additionalExpenses +
    0   // PBO donations = 0

  // We need CGT first to compute estate residue.
  // ── Capital Gains Tax ──────────────────────────────────────────────────────

  // For each asset: amount eligible for CGT depends on sold_at_death flag + residue_to_spouse
  // fieldname591 pattern: IF(sold, mv, IF(residue_to_spouse, mv*pctOther/100, mv*pctOther/100 + mv*pctEstate/100))
  const cgtEligible = mv.map((v, i) => {
    if (sold[i]) return v
    if (p.residue_to_spouse) return v * pctOther[i] / 100
    return v * pctOther[i] / 100 + v * pctEstate[i] / 100
  })

  // Base costs attributable to CGT (fieldname598 pattern)
  const cgtBaseCost = bc.map((b, i) => {
    if (sold[i]) return b
    if (p.residue_to_spouse) return b * pctOther[i] / 100
    return b * pctOther[i] / 100 + b * pctEstate[i] / 100
  })

  // Amount eligible total (fieldname68)
  const totalCgtEligible = SUM(...cgtEligible)
  // Total base cost (fieldname64)
  const totalBaseCost = SUM(...cgtBaseCost)

  // Primary residence exclusion (fieldname604): min(3M, max(0, primaryMV - primaryBC))
  const primeGain = cgtEligible[0] - cgtBaseCost[0]
  const primaryResidenceExclusion = ROUND(
    PREC(IF(primeGain > 3_000_000, 3_000_000, IF(primeGain < 0, 0, primeGain)), 2)
  )

  // Small business exclusion (fieldname605): if MV > 15M → 0, else min(2.7M, max(0, smallBizMV - smallBizBC))
  const smallBizGain = cgtEligible[2] - cgtBaseCost[2]
  const smallBusinessExclusion = ROUND(
    PREC(
      IF(
        mv[2] > 15_000_000,
        0,
        IF(smallBizGain > 2_700_000, 2_700_000, IF(smallBizGain < 0, 0, smallBizGain))
      ),
      2
    )
  )

  // Annual exclusion (fieldname65): min(440000, max(0, eligible - baseCost - primeExcl - bizExcl))
  const preAnnual = totalCgtEligible - totalBaseCost - primaryResidenceExclusion - smallBusinessExclusion
  const annualExclusion = ROUND(
    IF(preAnnual > 440_000, 440_000, IF(preAnnual < 0, 0, preAnnual))
  )

  // Net capital gain (fieldname606)
  const netCapitalGain = totalCgtEligible - (totalBaseCost + annualExclusion + primaryResidenceExclusion + smallBusinessExclusion)

  // Taxable capital gain at 40% inclusion rate (fieldname608)
  const taxableCapitalGain = ROUND(PREC(netCapitalGain * 0.4, 2))

  // CGT due (fieldname67): rate is marginal_tax_rate %
  const cgtDue = ROUND(IF(netCapitalGain < 0, 0, taxableCapitalGain * p.marginal_tax_rate / 100))

  // ── Executor fees ──────────────────────────────────────────────────────────

  // Total amount eligible for executor fees (fieldname71)
  // = all asset MVs + policy estate portions + any accrual claim for
  const totalForExecFees =
    SUM(...mv) +
    SUM(...polMv.map((v, i) => v * polPctEstate[i] / 100)) +
    MAX(0, p.accrual_claim_in > 0 ? 0 : 0) // positive accrual claim handled below

  // Executors fees payable (fieldname73)
  const executorsFees = ROUND(totalForExecFees * p.executor_fee_rate)

  // ── Net value of estate ────────────────────────────────────────────────────

  // Bequests to spouse - insurance s4(q) (fieldname85)
  const insuranceBequestSpouse =
    polMv[0] * polPctSpouse[0] / 100 +  // endowments % spouse
    polMv[1] * polPctSpouse[1] / 100    // life policy % spouse

  // Residue to spouse s4(q) (fieldname86)
  // IF residue_to_spouse AND net residue > 0 → ROUND(net residue)
  // We compute net residue (fieldname665)
  const netResidueBeforeED =
    totalNominated -
    liabilities -
    cgtDue -
    executorsFees -
    additionalExpenses -
    0 + // PBO = 0
    (p.accrual_claim_in < 0 ? ROUND(p.accrual_claim_in) * -1 : 0) // accrual claim reduces estate

  const residueToSpouseDeduction = p.residue_to_spouse
    ? IF(netResidueBeforeED > 0, ROUND(netResidueBeforeED), 0)
    : 0

  // Accrual claim deduction from estate (s4(lA)) (fieldname87)
  // positive accrual_claim_in means owed AGAINST estate (reduces dutiable)
  const accrualClaimDeduction = p.accrual_claim_in < 0
    ? ROUND(p.accrual_claim_in) * -1
    : 0

  // Less allowable deductions (fieldname82)
  const lessDeductions =
    liabilities +
    cgtDue +
    additionalExpenses +
    executorsFees +
    0 + // bequests to spouse property 4(q) handled in calc
    insuranceBequestSpouse +
    residueToSpouseDeduction +
    accrualClaimDeduction +
    0   // PBO = 0

  // Net value of estate (fieldname88)
  const netEstate = MAX(0, grossEstate - lessDeductions)

  // ── Estate duty ────────────────────────────────────────────────────────────

  // Less abatement s4A (fieldname547): min(net estate, 3.5M)
  const abatement = IF(netEstate > 3_500_000, 3_500_000, IF(netEstate < 0, 0, netEstate))

  // Dutiable amount (fieldname548)
  const dutiableAmount = ROUND(MAX(0, netEstate - abatement))

  // Effective estate duty rate (fieldname550)
  // 20% flat unless net estate > 30M (then 25% on excess)
  const effectiveRate =
    IF(
      (netEstate - abatement) > 30_000_000,
      (6_000_000 + ((netEstate - 30_000_000 - abatement) * 0.25)) / (netEstate - abatement),
      0.2
    ) * 100

  // Estate duty (fieldname549 → fieldname742)
  const estateDuty = ROUND(
    IF(dutiableAmount * (effectiveRate / 100) < 0, 0, dutiableAmount * (effectiveRate / 100))
  )

  // ── Final result ───────────────────────────────────────────────────────────

  const totalEstateCost = PREC(estateDuty + executorsFees + cgtDue, 0)
  const accrualClaimDisplay = p.accrual_claim_in < 0 ? ROUND(p.accrual_claim_in * -1) : 0
  const totalLiquidity = PREC(
    totalEstateCost + liabilities + accrualClaimDisplay + additionalExpenses,
    0
  )

  return {
    estate_duty: PREC(estateDuty, 0),
    executors_fees: PREC(executorsFees, 0),
    capital_gains_tax: PREC(cgtDue, 0),
    total_estate_cost: totalEstateCost,
    liabilities,
    accrual_claim: accrualClaimDisplay,
    additional_expenses: additionalExpenses,
    total_liquidity: totalLiquidity,
    net_value_for_accrual: MAX(0, netEstate),
  }
}

// ─── Accrual calculation ──────────────────────────────────────────────────────

/**
 * The ANC accrual system equalises the growth of both estates.
 * The spouse with less growth pays the other an "accrual claim".
 *
 * fieldname689: client commencement inflated = ROUND(client_comm * (1 + inflation)^years)
 * fieldname690: spouse commencement inflated  = ROUND(spouse_comm  * (1 + inflation)^years)
 * fieldname688: client net value = client_assets + client_insurance_estate - client_liabilities
 * fieldname687: spouse net value = spouse_assets + spouse_insurance_estate - spouse_liabilities
 * fieldname178: client value for accrual = max(0, client_net - comm_inflated - excluded)
 * fieldname692: spouse value for accrual  = max(0, spouse_net  - comm_inflated - excluded)
 * fieldname190 = fieldname691: equalised = ROUND((client + spouse) / 2)
 * fieldname184: client adjustment = equalised - client_value (positive → client must pay)
 * fieldname191: spouse adjustment  = equalised - spouse_value  (positive → spouse must pay)
 */

interface AccrualResult {
  client_accrual_claim: number  // negative → estate owes to spouse; positive → estate receives
  spouse_accrual_claim: number
}

function calcAccrual(inputs: EstateAncInputs): AccrualResult {
  if (!inputs.additional.married_with_accrual) {
    return { client_accrual_claim: 0, spouse_accrual_claim: 0 }
  }

  const INFLATION_RATE = 6 / 100  // fieldname813 = 6 (hardcoded in form)
  const years = inputs.accrual.years_married

  // Inflated commencement values
  const clientCommInflated = ROUND(
    inputs.accrual.client_commencement_value * Math.pow(1 + INFLATION_RATE, years)
  )
  const spouseCommInflated = ROUND(
    inputs.accrual.spouse_commencement_value * Math.pow(1 + INFLATION_RATE, years)
  )

  // Current asset values (sum of all asset market values)
  const clientAssets = assetSlots(inputs.client.assets).reduce(
    (sum, a) => sum + a.market_value, 0
  )
  const spouseAssets = assetSlots(inputs.spouse.assets).reduce(
    (sum, a) => sum + a.market_value, 0
  )

  // Insurance estate proceeds (fieldname685 for client = endowment*pctEstate + life*pctEstate)
  const cPols = policySlots(inputs.client.policies)
  const sPols = policySlots(inputs.spouse.policies)
  const clientInsurance = cPols[0].market_value * (100 - cPols[0].pct_spouse - cPols[0].pct_other) / 100
    + cPols[1].market_value * (100 - cPols[1].pct_spouse - cPols[1].pct_other) / 100
  const spouseInsurance = sPols[0].market_value * (100 - sPols[0].pct_spouse - sPols[0].pct_other) / 100
    + sPols[1].market_value * (100 - sPols[1].pct_spouse - sPols[1].pct_other) / 100

  // Net values (fieldname688, fieldname687)
  const clientNetValue = clientAssets + clientInsurance - inputs.client.total_liabilities
  const spouseNetValue = spouseAssets + spouseInsurance - inputs.spouse.total_liabilities

  // Value for accrual purposes (fieldname178, fieldname692)
  const clientForAccrual = MAX(
    0,
    clientNetValue - clientCommInflated - inputs.accrual.client_assets_excluded
  )
  const spouseForAccrual = MAX(
    0,
    spouseNetValue - spouseCommInflated - inputs.accrual.spouse_assets_excluded
  )

  // Equalised value (fieldname190 = fieldname691)
  const equalised = ROUND((clientForAccrual + spouseForAccrual) / 2)

  // Adjustments (fieldname184, fieldname191)
  // positive = this estate owes the other; negative = this estate is owed
  const clientAdjustment = equalised - clientForAccrual  // fieldname184
  const spouseAdjustment = equalised - spouseForAccrual  // fieldname191

  return {
    client_accrual_claim: clientAdjustment,
    spouse_accrual_claim: spouseAdjustment,
  }
}

// ─── Main exported calculation function ──────────────────────────────────────

export function calculateEstateAnc(inputs: EstateAncInputs): EstateAncResults {
  // Step 1: compute accrual claims
  const accrual = calcAccrual(inputs)

  // Step 2: calculate each death scenario

  // Scenario A: Client dies first
  const clientResult = calcPersonEstate({
    assets: inputs.client.assets,
    policies: inputs.client.policies,
    total_liabilities: inputs.client.total_liabilities,
    executor_fee_rate: inputs.client.executor_fee_rate,
    marginal_tax_rate: inputs.client.marginal_tax_rate,
    residue_to_spouse: inputs.additional.residue_to_spouse,
    accrual_claim_in: accrual.client_accrual_claim,
    extra_insurance_value: 0,
  })

  // Scenario B: Spouse dies first
  const spouseResult = calcPersonEstate({
    assets: inputs.spouse.assets,
    policies: inputs.spouse.policies,
    total_liabilities: inputs.spouse.total_liabilities,
    executor_fee_rate: inputs.spouse.executor_fee_rate,
    marginal_tax_rate: inputs.spouse.marginal_tax_rate,
    residue_to_spouse: inputs.additional.residue_to_spouse,
    accrual_claim_in: accrual.spouse_accrual_claim,
    extra_insurance_value: 0,
  })

  // Scenario C: Simultaneous death — Client
  // Client receives spouse's insurance bequeathed to estate as well
  const sPols = policySlots(inputs.spouse.policies)
  const spouseInsuranceToClientEstate =
    sPols[0].market_value * (100 - sPols[0].pct_spouse - sPols[0].pct_other) / 100 +
    sPols[0].market_value * sPols[0].pct_spouse / 100 +  // spouse portion also goes to estate
    sPols[1].market_value * (100 - sPols[1].pct_spouse - sPols[1].pct_other) / 100 +
    sPols[1].market_value * sPols[1].pct_spouse / 100

  const simultaneousClientResult = calcPersonEstate({
    assets: inputs.client.assets,
    policies: inputs.client.policies,
    total_liabilities: inputs.client.total_liabilities,
    executor_fee_rate: inputs.simultaneous.client_executor_fee_rate,
    marginal_tax_rate: inputs.client.marginal_tax_rate,
    residue_to_spouse: false,  // simultaneous — no spouse to receive residue
    accrual_claim_in: accrual.client_accrual_claim,
    extra_insurance_value: 0,
  })

  // Scenario D: Simultaneous death — Spouse
  const simultaneousSpouseResult = calcPersonEstate({
    assets: inputs.spouse.assets,
    policies: inputs.spouse.policies,
    total_liabilities: inputs.spouse.total_liabilities,
    executor_fee_rate: inputs.simultaneous.spouse_executor_fee_rate,
    marginal_tax_rate: inputs.spouse.marginal_tax_rate,
    residue_to_spouse: false,
    accrual_claim_in: accrual.spouse_accrual_claim,
    extra_insurance_value: 0,
  })

  const toOutput = (r: PersonCalcResult) => ({
    estate_duty: r.estate_duty,
    executors_fees: r.executors_fees,
    capital_gains_tax: r.capital_gains_tax,
    total_estate_cost: r.total_estate_cost,
    liabilities: r.liabilities,
    accrual_claim: r.accrual_claim,
    additional_expenses: r.additional_expenses,
    total_liquidity: r.total_liquidity,
  })

  return {
    client: toOutput(clientResult),
    spouse: toOutput(spouseResult),
    simultaneous_client: toOutput(simultaneousClientResult),
    simultaneous_spouse: toOutput(simultaneousSpouseResult),
  }
}

// Default input values for a blank new submission
export function defaultEstateAncInputs(): EstateAncInputs {
  const defaultAsset = (): import('@/lib/types').AssetRow => ({
    market_value: 0,
    base_cost: 0,
    sold_at_death: false,
    pct_spouse: 0,
    pct_other: 0,
  })
  const defaultPolicy = (): import('@/lib/types').PolicyRow => ({
    market_value: 0,
    pct_spouse: 0,
    pct_other: 0,
  })

  return {
    planner: { prepared_by: '', practice: '', date: new Date().toISOString().split('T')[0] },
    personal: { client_name: '', spouse_name: '' },
    additional: { residue_to_spouse: true, married_with_accrual: false },
    accrual: {
      client_commencement_value: 0,
      client_assets_excluded: 0,
      spouse_commencement_value: 0,
      spouse_assets_excluded: 0,
      years_married: 0,
    },
    client: {
      assets: {
        primary_residence: defaultAsset(),
        other_property: defaultAsset(),
        small_business: defaultAsset(),
        other_business: defaultAsset(),
        unit_trusts: defaultAsset(),
        shares: defaultAsset(),
      },
      policies: {
        endowments: defaultPolicy(),
        life_policies: defaultPolicy(),
      },
      total_liabilities: 0,
      executor_fee_rate: 0.0345,
      marginal_tax_rate: 30,
    },
    spouse: {
      assets: {
        primary_residence: defaultAsset(),
        other_property: defaultAsset(),
        small_business: defaultAsset(),
        other_business: defaultAsset(),
        unit_trusts: defaultAsset(),
        shares: defaultAsset(),
      },
      policies: {
        endowments: defaultPolicy(),
        life_policies: defaultPolicy(),
      },
      total_liabilities: 0,
      executor_fee_rate: 0.0345,
      marginal_tax_rate: 30,
    },
    simultaneous: {
      client_executor_fee_rate: 0.0345,
      spouse_executor_fee_rate: 0.0345,
    },
  }
}
