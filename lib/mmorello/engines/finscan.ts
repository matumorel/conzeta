import type { AuditFlag, FinancialRatio, FinScanResult, ParsedFinancials } from '../types'

const FIELD_PATTERNS: { key: keyof ParsedFinancials; patterns: RegExp[] }[] = [
  {
    key: 'revenue',
    patterns: [
      /(?:ingresos?(?:\s+por\s+ventas)?|ventas\s+netas|revenue|total\s+revenue|sales)/i,
    ],
  },
  {
    key: 'cogs',
    patterns: [/(?:costo\s+de\s+ventas|cogs|cost\s+of\s+goods\s+sold|cost\s+of\s+revenue)/i],
  },
  {
    key: 'opex',
    patterns: [/(?:gastos\s+operativos|opex|operating\s+expenses?|sg&a)/i],
  },
  {
    key: 'da',
    patterns: [/(?:depreciaci[oó]n(?:\s+y\s+amortizaci[oó]n)?|d&a|depreciation)/i],
  },
  {
    key: 'interestExpense',
    patterns: [/(?:gastos\s+por\s+intereses|intereses|interest\s+expense|finance\s+costs?)/i],
  },
  {
    key: 'netIncome',
    patterns: [/(?:utilidad\s+neta|resultado\s+neto|ganancia\s+neta|net\s+income|net\s+profit)/i],
  },
  {
    key: 'cash',
    patterns: [/(?:efectivo(?:\s+y\s+equivalentes)?|caja\s+y\s+bancos|cash(?:\s+and\s+equivalents)?)/i],
  },
  {
    key: 'receivables',
    patterns: [/(?:cuentas\s+por\s+cobrar|cr[eé]ditos\s+por\s+ventas|receivables|accounts\s+receivable)/i],
  },
  {
    key: 'inventory',
    patterns: [/(?:inventarios?|bienes\s+de\s+cambio|stock|inventory)/i],
  },
  {
    key: 'currentAssets',
    patterns: [/(?:activo\s+corriente|activos\s+corrientes|current\s+assets)/i],
  },
  {
    key: 'currentLiabilities',
    patterns: [/(?:pasivo\s+corriente|pasivos\s+corrientes|current\s+liabilities)/i],
  },
  {
    key: 'totalDebt',
    patterns: [/(?:deuda\s+total|deuda\s+financiera|total\s+debt|financial\s+debt)/i],
  },
  {
    key: 'equity',
    patterns: [/(?:patrimonio\s+neto|capital\s+contable|shareholders'?\s+equity|total\s+equity|equity)/i],
  },
]

function parseNumberToken(raw: string): number | null {
  const cleaned = raw.trim()
  if (!cleaned) return null

  const negativeByParens = cleaned.startsWith('(') && cleaned.endsWith(')')
  let core = cleaned.replace(/[()$€\s]|USD|ARS/gi, '')
  let multiplier = 1

  if (/m$/i.test(core)) {
    multiplier = 1_000_000
    core = core.slice(0, -1)
  } else if (/k$/i.test(core)) {
    multiplier = 1_000
    core = core.slice(0, -1)
  }

  const hasComma = core.includes(',')
  const hasDot = core.includes('.')

  if (hasComma && hasDot) {
    if (core.lastIndexOf(',') > core.lastIndexOf('.')) {
      core = core.replace(/\./g, '').replace(',', '.')
    } else {
      core = core.replace(/,/g, '')
    }
  } else if (hasComma) {
    const parts = core.split(',')
    if (parts[parts.length - 1].length === 3) {
      core = core.replace(/,/g, '')
    } else {
      core = core.replace(',', '.')
    }
  } else if (hasDot) {
    const parts = core.split('.')
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && parts[0].length <= 3)) {
      core = core.replace(/\./g, '')
    }
  }

  const parsed = Number(core)
  if (!Number.isFinite(parsed)) return null
  const signed = negativeByParens ? -Math.abs(parsed) : parsed
  return signed * multiplier
}

function extractLineValue(line: string): number | null {
  const afterDelimiter = line.includes(':') ? line.slice(line.indexOf(':') + 1) : line
  const match = afterDelimiter.match(/\(?-?(?:USD\s*)?\$?\s*\d[\d.,]*\s*[kKmM]?\)?/)
  if (!match) return null
  return parseNumberToken(match[0])
}

export function runFinScan(rawText: string): FinScanResult {
  const fields: ParsedFinancials = {
    revenue: null,
    cogs: null,
    opex: null,
    da: null,
    interestExpense: null,
    netIncome: null,
    cash: null,
    currentAssets: null,
    currentLiabilities: null,
    totalDebt: null,
    equity: null,
    receivables: null,
    inventory: null,
  }

  const lines = rawText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)

  for (const line of lines) {
    for (const def of FIELD_PATTERNS) {
      if (fields[def.key] !== null) continue
      if (def.patterns.some((pattern) => pattern.test(line))) {
        const val = extractLineValue(line)
        if (val !== null) {
          fields[def.key] = val
          break
        }
      }
    }
  }

  const extractedCount = Object.values(fields).filter((v) => v !== null).length
  const totalFields = Object.keys(fields).length

  const grossProfit =
    fields.revenue !== null && fields.cogs !== null ? fields.revenue - fields.cogs : null

  const ebitda =
    grossProfit !== null && fields.opex !== null ? grossProfit - fields.opex : null

  const ebit =
    ebitda !== null && fields.da !== null ? ebitda - fields.da : ebitda

  const grossMargin =
    grossProfit !== null && fields.revenue && fields.revenue !== 0
      ? (grossProfit / fields.revenue) * 100
      : null

  const ebitdaMargin =
    ebitda !== null && fields.revenue && fields.revenue !== 0
      ? (ebitda / fields.revenue) * 100
      : null

  const netMargin =
    fields.netIncome !== null && fields.revenue && fields.revenue !== 0
      ? (fields.netIncome / fields.revenue) * 100
      : null

  const currentRatio =
    fields.currentAssets !== null && fields.currentLiabilities && fields.currentLiabilities !== 0
      ? fields.currentAssets / fields.currentLiabilities
      : null

  const debtToEquity =
    fields.totalDebt !== null && fields.equity && fields.equity !== 0
      ? fields.totalDebt / fields.equity
      : null

  const debtToEbitda =
    fields.totalDebt !== null && ebitda && ebitda > 0 ? fields.totalDebt / ebitda : null

  const interestCoverage =
    ebit !== null && fields.interestExpense && fields.interestExpense > 0
      ? ebit / fields.interestExpense
      : null

  const roe =
    fields.netIncome !== null && fields.equity && fields.equity > 0
      ? (fields.netIncome / fields.equity) * 100
      : null

  const ratios: FinancialRatio[] = [
    {
      key: 'grossMargin',
      label: { es: 'Margen Bruto', en: 'Gross Margin' },
      value: grossMargin,
      format: 'percent',
      benchmark: '>= 25.0%',
      status:
        grossMargin === null ? 'na' : grossMargin >= 25 ? 'healthy' : grossMargin >= 15 ? 'watch' : 'risk',
    },
    {
      key: 'ebitdaMargin',
      label: { es: 'Margen EBITDA', en: 'EBITDA Margin' },
      value: ebitdaMargin,
      format: 'percent',
      benchmark: '>= 15.0%',
      status:
        ebitdaMargin === null ? 'na' : ebitdaMargin >= 15 ? 'healthy' : ebitdaMargin >= 8 ? 'watch' : 'risk',
    },
    {
      key: 'netMargin',
      label: { es: 'Margen Neto', en: 'Net Margin' },
      value: netMargin,
      format: 'percent',
      benchmark: '>= 6.0%',
      status: netMargin === null ? 'na' : netMargin >= 6 ? 'healthy' : netMargin > 0 ? 'watch' : 'risk',
    },
    {
      key: 'currentRatio',
      label: { es: 'Liquidez Corriente', en: 'Current Ratio' },
      value: currentRatio,
      format: 'multiple',
      benchmark: '>= 1.25x',
      status:
        currentRatio === null ? 'na' : currentRatio >= 1.25 ? 'healthy' : currentRatio >= 1.0 ? 'watch' : 'risk',
    },
    {
      key: 'debtToEquity',
      label: { es: 'Deuda / Patrimonio', en: 'Debt / Equity' },
      value: debtToEquity,
      format: 'multiple',
      benchmark: '<= 1.50x',
      status:
        debtToEquity === null ? 'na' : debtToEquity <= 1.5 ? 'healthy' : debtToEquity <= 2.5 ? 'watch' : 'risk',
    },
    {
      key: 'debtToEbitda',
      label: { es: 'Deuda / EBITDA', en: 'Debt / EBITDA' },
      value: debtToEbitda,
      format: 'multiple',
      benchmark: '<= 3.00x',
      status:
        debtToEbitda === null ? 'na' : debtToEbitda <= 3.0 ? 'healthy' : debtToEbitda <= 4.5 ? 'watch' : 'risk',
    },
    {
      key: 'interestCoverage',
      label: { es: 'Cobertura de Intereses (EBIT/Int)', en: 'Interest Coverage (EBIT/Int)' },
      value: interestCoverage,
      format: 'multiple',
      benchmark: '>= 3.00x',
      status:
        interestCoverage === null
          ? 'na'
          : interestCoverage >= 3.0
            ? 'healthy'
            : interestCoverage >= 1.5
              ? 'watch'
              : 'risk',
    },
    {
      key: 'roe',
      label: { es: 'Retorno sobre Patrimonio (ROE)', en: 'Return on Equity (ROE)' },
      value: roe,
      format: 'percent',
      benchmark: '>= 12.0%',
      status: roe === null ? 'na' : roe >= 12 ? 'healthy' : roe > 0 ? 'watch' : 'risk',
    },
  ]

  const flags: AuditFlag[] = []

  if (currentRatio !== null && currentRatio < 1.0) {
    flags.push({
      id: 'liquidity',
      severity: 'high',
      title: {
        es: 'Tensión de liquidez de corto plazo',
        en: 'Short-term liquidity pressure',
      },
      detail: {
        es: `La liquidez corriente (${currentRatio.toFixed(2)}x) es inferior a 1.0x: el pasivo corriente supera al activo corriente.`,
        en: `Current ratio (${currentRatio.toFixed(2)}x) sits below 1.0x, indicating current liabilities exceed current assets.`,
      },
    })
  }

  if (debtToEbitda !== null && debtToEbitda > 4.0) {
    flags.push({
      id: 'leverage',
      severity: 'high',
      title: {
        es: 'Apalancamiento elevado frente a generación de caja',
        en: 'Elevated leverage relative to operating cash flow',
      },
      detail: {
        es: `Deuda / EBITDA en ${debtToEbitda.toFixed(2)}x supera el umbral prudencial de 4.0x para crédito corporativo.`,
        en: `Debt / EBITDA at ${debtToEbitda.toFixed(2)}x exceeds the 4.0x corporate credit threshold.`,
      },
    })
  }

  if (interestCoverage !== null && interestCoverage < 2.0) {
    flags.push({
      id: 'coverage',
      severity: 'high',
      title: {
        es: 'Cobertura ajustada de carga financiera',
        en: 'Tight interest coverage ratio',
      },
      detail: {
        es: `El resultado operativo cubre solo ${interestCoverage.toFixed(2)}x los intereses anuales, reduciendo margen ante subas de tasa.`,
        en: `Operating income covers only ${interestCoverage.toFixed(2)}x of annual interest expense, limiting buffer against rate hikes.`,
      },
    })
  }

  if (netMargin !== null && netMargin <= 0) {
    flags.push({
      id: 'net-loss',
      severity: 'high',
      title: {
        es: 'Resultado neto negativo en el ejercicio',
        en: 'Negative bottom-line profitability',
      },
      detail: {
        es: `Margen neto de ${netMargin.toFixed(1)}%. Revisar estructura de OpEx, costos financieros y pricing.`,
        en: `Net margin at ${netMargin.toFixed(1)}%. Review OpEx structure, financing burden, and unit pricing.`,
      },
    })
  } else if (ebitdaMargin !== null && ebitdaMargin < 12) {
    flags.push({
      id: 'margin-watch',
      severity: 'medium',
      title: {
        es: 'Compresión de margen operativo',
        en: 'Operating margin compression',
      },
      detail: {
        es: `Margen EBITDA de ${ebitdaMargin.toFixed(1)}% por debajo del rango objetivo; conviene auditar costos directos.`,
        en: `EBITDA margin of ${ebitdaMargin.toFixed(1)}% trails target range; direct cost efficiency should be audited.`,
      },
    })
  }

  if (flags.length === 0) {
    flags.push({
      id: 'clean',
      severity: 'ok',
      title: {
        es: 'Perfil financiero equilibrado sin alertas críticas',
        en: 'Balanced financial profile with no critical alerts',
      },
      detail: {
        es: 'Liquidez, apalancamiento y cobertura operativa dentro de parámetros saludables para financiamiento o expansión.',
        en: 'Liquidity, leverage, and operating coverage sit within healthy thresholds for credit or expansion.',
      },
    })
  }

  return {
    fields,
    extractedCount,
    totalFields,
    ebitda,
    ebit,
    grossProfit,
    ratios,
    flags,
  }
}
