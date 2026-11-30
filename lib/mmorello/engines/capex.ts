import type {
  CapexInputs,
  CapexResult,
  ScenarioSummary,
  SensitivityRow,
  YearlyCashFlow,
} from '../types'

function computeCashFlows(inputs: CapexInputs): {
  rows: YearlyCashFlow[]
  flows: number[]
  npv: number
  simplePayback: number | null
  discountedPayback: number | null
} {
  const capex = Math.max(1, inputs.initialCapex)
  const horizon = Math.max(2, Math.min(12, Math.round(inputs.horizonYears)))
  const growth = inputs.revenueGrowth / 100
  const margin = inputs.ebitdaMargin / 100
  const tax = inputs.taxRate / 100
  const wacc = inputs.wacc / 100
  const annualDa = capex / horizon

  const rows: YearlyCashFlow[] = []
  const flows: number[] = [-capex]

  let cumulativeFcf = -capex
  let cumulativePv = -capex
  let simplePayback: number | null = null
  let discountedPayback: number | null = null

  for (let year = 1; year <= horizon; year++) {
    const revenue = inputs.year1Revenue * Math.pow(1 + growth, year - 1)
    const ebitda = revenue * margin
    const ebit = ebitda - annualDa
    const taxes = ebit > 0 ? ebit * tax : 0
    const terminalValue = year === horizon ? Math.max(0, ebitda * inputs.exitMultiple) : 0
    const fcf = ebitda - taxes + terminalValue
    const discountFactor = Math.pow(1 + wacc, year)
    const presentValue = fcf / discountFactor

    const prevCumFcf = cumulativeFcf
    const prevCumPv = cumulativePv
    cumulativeFcf += fcf
    cumulativePv += presentValue

    if (simplePayback === null && cumulativeFcf >= 0 && fcf > 0) {
      simplePayback = year - 1 + Math.abs(prevCumFcf) / fcf
    }

    if (discountedPayback === null && cumulativePv >= 0 && presentValue > 0) {
      discountedPayback = year - 1 + Math.abs(prevCumPv) / presentValue
    }

    flows.push(fcf)
    rows.push({
      year,
      revenue,
      ebitda,
      da: annualDa,
      ebit,
      taxes,
      terminalValue,
      fcf,
      presentValue,
      cumulativeFcf,
      cumulativePv,
    })
  }

  return {
    rows,
    flows,
    npv: cumulativePv,
    simplePayback,
    discountedPayback,
  }
}

function npvAtRate(flows: number[], rate: number): number {
  let sum = 0
  for (let t = 0; t < flows.length; t++) {
    sum += flows[t] / Math.pow(1 + rate, t)
  }
  return sum
}

function solveIrr(flows: number[]): number | null {
  const hasPositive = flows.some((v) => v > 0)
  const hasNegative = flows.some((v) => v < 0)
  if (!hasPositive || !hasNegative) return null

  let low = -0.85
  let high = 4.0
  let fLow = npvAtRate(flows, low)
  let fHigh = npvAtRate(flows, high)

  if (fLow * fHigh > 0) {
    return null
  }

  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2
    const fMid = npvAtRate(flows, mid)
    if (Math.abs(fMid) < 1e-4) {
      return mid * 100
    }
    if (fLow * fMid <= 0) {
      high = mid
      fHigh = fMid
    } else {
      low = mid
      fLow = fMid
    }
  }

  return ((low + high) / 2) * 100
}

export function evaluateCapex(inputs: CapexInputs): CapexResult {
  const base = computeCashFlows(inputs)
  const irr = solveIrr(base.flows)
  const totalUndiscountedFcf = base.rows.reduce((acc, r) => acc + r.fcf, 0)
  const totalPvInflows = base.rows.reduce((acc, r) => acc + r.presentValue, 0)
  const profitabilityIndex = totalPvInflows / Math.max(1, inputs.initialCapex)

  const verdict: CapexResult['verdict'] =
    base.npv > inputs.initialCapex * 0.12 && (irr === null || irr > inputs.wacc + 2)
      ? 'go'
      : base.npv >= 0
        ? 'review'
        : 'nogo'

  const conservativeInputs: CapexInputs = {
    ...inputs,
    year1Revenue: inputs.year1Revenue * 0.88,
    ebitdaMargin: Math.max(5, inputs.ebitdaMargin - 4),
    wacc: inputs.wacc + 1.5,
  }
  const optimisticInputs: CapexInputs = {
    ...inputs,
    year1Revenue: inputs.year1Revenue * 1.12,
    ebitdaMargin: Math.min(92, inputs.ebitdaMargin + 3),
    wacc: Math.max(4, inputs.wacc - 1.0),
  }

  const consEval = computeCashFlows(conservativeInputs)
  const optEval = computeCashFlows(optimisticInputs)

  const scenarios: ScenarioSummary[] = [
    {
      id: 'conservative',
      label: { es: 'Conservador', en: 'Conservative' },
      npv: consEval.npv,
      irr: solveIrr(consEval.flows),
      paybackYears: consEval.discountedPayback,
    },
    {
      id: 'base',
      label: { es: 'Base', en: 'Base Case' },
      npv: base.npv,
      irr,
      paybackYears: base.discountedPayback,
    },
    {
      id: 'optimistic',
      label: { es: 'Optimista', en: 'Optimistic' },
      npv: optEval.npv,
      irr: solveIrr(optEval.flows),
      paybackYears: optEval.discountedPayback,
    },
  ]

  const waccSteps = [-2, -1, 0, 1, 2].map((delta) => Math.max(3, Number((inputs.wacc + delta).toFixed(1))))
  const growthAxis = [-4, -2, 0, 2, 4].map((delta) => Number((inputs.revenueGrowth + delta).toFixed(1)))

  const sensitivity: SensitivityRow[] = waccSteps.map((waccVal) => ({
    wacc: waccVal,
    cells: growthAxis.map((growthVal) => {
      const res = computeCashFlows({
        ...inputs,
        wacc: waccVal,
        revenueGrowth: growthVal,
      })
      return { growth: growthVal, npv: res.npv }
    }),
  }))

  return {
    rows: base.rows,
    npv: base.npv,
    irr,
    simplePayback: base.simplePayback,
    discountedPayback: base.discountedPayback,
    profitabilityIndex,
    totalUndiscountedFcf,
    verdict,
    scenarios,
    sensitivity,
    growthAxis,
  }
}
