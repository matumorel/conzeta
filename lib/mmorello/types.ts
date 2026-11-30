export type Locale = 'es' | 'en'

export type DemoId = 'reconcile' | 'capex' | 'finscan'

export interface FinScanCase {
  id: string
  company: string
  sector: Record<Locale, string>
  currency: string
  period: string
  rawText: string
}

export interface ParsedFinancials {
  revenue: number | null
  cogs: number | null
  opex: number | null
  da: number | null
  interestExpense: number | null
  netIncome: number | null
  cash: number | null
  currentAssets: number | null
  currentLiabilities: number | null
  totalDebt: number | null
  equity: number | null
  receivables: number | null
  inventory: number | null
}

export interface FinancialRatio {
  key: string
  label: Record<Locale, string>
  value: number | null
  format: 'percent' | 'multiple' | 'currency'
  benchmark: string
  status: 'healthy' | 'watch' | 'risk' | 'na'
}

export interface AuditFlag {
  id: string
  severity: 'high' | 'medium' | 'ok'
  title: Record<Locale, string>
  detail: Record<Locale, string>
}

export interface FinScanResult {
  fields: ParsedFinancials
  extractedCount: number
  totalFields: number
  ebitda: number | null
  ebit: number | null
  grossProfit: number | null
  ratios: FinancialRatio[]
  flags: AuditFlag[]
}

export interface CapexInputs {
  initialCapex: number
  year1Revenue: number
  revenueGrowth: number
  ebitdaMargin: number
  taxRate: number
  wacc: number
  horizonYears: number
  exitMultiple: number
}

export interface CapexPreset {
  id: string
  name: Record<Locale, string>
  industry: Record<Locale, string>
  summary: Record<Locale, string>
  inputs: CapexInputs
}

export interface YearlyCashFlow {
  year: number
  revenue: number
  ebitda: number
  da: number
  ebit: number
  taxes: number
  terminalValue: number
  fcf: number
  presentValue: number
  cumulativeFcf: number
  cumulativePv: number
}

export interface ScenarioSummary {
  id: 'conservative' | 'base' | 'optimistic'
  label: Record<Locale, string>
  npv: number
  irr: number | null
  paybackYears: number | null
}

export interface SensitivityRow {
  wacc: number
  cells: {
    growth: number
    npv: number
  }[]
}

export interface CapexResult {
  rows: YearlyCashFlow[]
  npv: number
  irr: number | null
  simplePayback: number | null
  discountedPayback: number | null
  profitabilityIndex: number
  totalUndiscountedFcf: number
  verdict: 'go' | 'review' | 'nogo'
  scenarios: ScenarioSummary[]
  sensitivity: SensitivityRow[]
  growthAxis: number[]
}

export interface BankEntry {
  id: string
  date: string
  description: string
  reference: string
  amount: number
}

export interface ErpEntry {
  id: string
  date: string
  counterparty: string
  invoiceRef: string
  amount: number
}

export interface ReconcileDataset {
  id: string
  name: Record<Locale, string>
  period: Record<Locale, string>
  currency: string
  bankEntries: BankEntry[]
  erpEntries: ErpEntry[]
}

export type MatchStatus =
  | 'exact'
  | 'fuzzy'
  | 'fee_deduction'
  | 'unrecorded_fee'
  | 'duplicate'
  | 'unmatched_bank'
  | 'unmatched_erp'

export interface ReconcileRecord {
  id: string
  status: MatchStatus
  confidence: number
  bankEntry: BankEntry | null
  erpEntry: ErpEntry | null
  delta: number
  reason: Record<Locale, string>
}

export interface ReconcileSummary {
  totalBankLines: number
  totalErpLines: number
  exactCount: number
  fuzzyCount: number
  feeCount: number
  duplicateCount: number
  unmatchedCount: number
  matchRate: number
  totalVolume: number
  discrepancyAmount: number
  estimatedHoursSaved: number
}

export interface ReconcileResult {
  records: ReconcileRecord[]
  summary: ReconcileSummary
}
