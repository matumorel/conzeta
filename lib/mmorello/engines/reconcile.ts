import type { BankEntry, ErpEntry, ReconcileRecord, ReconcileResult } from '../types'

const STOP_WORDS = new Set([
  'sa',
  'srl',
  'spa',
  'inc',
  'corp',
  'gmbh',
  'de',
  'del',
  'la',
  'el',
  'wire',
  'in',
  'out',
  'trf',
  'transf',
  'prov',
  'pago',
  'ach',
  'credit',
  'swift',
  'recibida',
  'servicios',
])

const FEE_PATTERN = /(?:comision|swift|mantenimiento|iibb|sircreb|retencion|wire\s+fee|bank\s+fee|tax|cargo\s+banc)/i

function normalizeTokens(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
}

function similarityScore(bankDesc: string, erpCounterparty: string): number {
  const a = new Set(normalizeTokens(bankDesc))
  const b = new Set(normalizeTokens(erpCounterparty))
  if (a.size === 0 || b.size === 0) return 0

  let overlap = 0
  for (const tokenA of a) {
    for (const tokenB of b) {
      if (tokenA === tokenB || (tokenA.length >= 4 && tokenB.startsWith(tokenA)) || (tokenB.length >= 4 && tokenA.startsWith(tokenB))) {
        overlap += 1
        break
      }
    }
  }
  const unionSize = Math.max(a.size, b.size)
  return overlap / unionSize
}

function daysBetween(dateA: string, dateB: string): number {
  const msA = Date.parse(`${dateA}T00:00:00Z`)
  const msB = Date.parse(`${dateB}T00:00:00Z`)
  if (Number.isNaN(msA) || Number.isNaN(msB)) return 999
  return Math.abs(Math.round((msA - msB) / (1000 * 60 * 60 * 24)))
}

export function runReconciliation(
  bankEntries: BankEntry[],
  erpEntries: ErpEntry[],
  clearingWindowDays = 4,
  maxFeePct = 3.5,
): ReconcileResult {
  const records: ReconcileRecord[] = []
  const usedBankIds = new Set<string>()
  const usedErpIds = new Set<string>()

  // Pass 1: Detect duplicate charges inside the bank statement
  const seenBank = new Map<string, BankEntry[]>()
  for (const entry of bankEntries) {
    const key = `${entry.amount.toFixed(2)}|${normalizeTokens(entry.description).slice(0, 3).join('-')}`
    const existing = seenBank.get(key)
    if (existing) {
      const closeDuplicate = existing.find((prev) => daysBetween(prev.date, entry.date) <= 2)
      if (closeDuplicate) {
        usedBankIds.add(entry.id)
        records.push({
          id: `dup-${entry.id}`,
          status: 'duplicate',
          confidence: 97,
          bankEntry: entry,
          erpEntry: null,
          delta: entry.amount,
          reason: {
            es: `Posible cargo duplicado respecto a ${closeDuplicate.id} (${closeDuplicate.date}) por igual importe.`,
            en: `Likely duplicate charge matching ${closeDuplicate.id} (${closeDuplicate.date}) for the exact same amount.`,
          },
        })
        continue
      }
      existing.push(entry)
    } else {
      seenBank.set(key, [entry])
    }
  }

  // Pass 2: Exact matches (amount equal + matching reference or same-day/1-day + vendor)
  for (const bank of bankEntries) {
    if (usedBankIds.has(bank.id)) continue
    const match = erpEntries.find((erp) => {
      if (usedErpIds.has(erp.id)) return false
      const amountEqual = Math.abs(bank.amount - erp.amount) <= 0.01
      if (!amountEqual) return false
      const refExact = bank.reference.toLowerCase() === erp.invoiceRef.toLowerCase()
      const dateClose = daysBetween(bank.date, erp.date) <= 2
      const nameSim = similarityScore(bank.description, erp.counterparty)
      return refExact || (dateClose && nameSim >= 0.45)
    })

    if (match) {
      usedBankIds.add(bank.id)
      usedErpIds.add(match.id)
      const lag = daysBetween(bank.date, match.date)
      records.push({
        id: `exact-${bank.id}`,
        status: 'exact',
        confidence: 100,
        bankEntry: bank,
        erpEntry: match,
        delta: 0,
        reason: {
          es:
            lag === 0
              ? 'Coincidencia exacta de importe, fecha y referencia.'
              : `Coincidencia exacta de importe y referencia (${lag} día(s) de clearing).`,
          en:
            lag === 0
              ? 'Exact match on amount, date, and invoice reference.'
              : `Exact match on amount and reference (${lag} day clearing lag).`,
        },
      })
    }
  }

  // Pass 3: Fuzzy clearing-lag matches and hidden bank fee / FX deductions
  for (const bank of bankEntries) {
    if (usedBankIds.has(bank.id)) continue

    let bestCandidate: { erp: ErpEntry; sim: number; lag: number; pctDiff: number } | null = null

    for (const erp of erpEntries) {
      if (usedErpIds.has(erp.id)) continue
      if (Math.sign(bank.amount) !== Math.sign(erp.amount)) continue

      const lag = daysBetween(bank.date, erp.date)
      if (lag > clearingWindowDays) continue

      const sim = similarityScore(bank.description, erp.counterparty)
      if (sim < 0.3) continue

      const absDiff = Math.abs(bank.amount - erp.amount)
      const pctDiff = (absDiff / Math.max(1, Math.abs(erp.amount))) * 100

      if (pctDiff <= maxFeePct) {
        if (!bestCandidate || sim > bestCandidate.sim || (sim === bestCandidate.sim && pctDiff < bestCandidate.pctDiff)) {
          bestCandidate = { erp, sim, lag, pctDiff }
        }
      }
    }

    if (bestCandidate) {
      const { erp, sim, lag, pctDiff } = bestCandidate
      usedBankIds.add(bank.id)
      usedErpIds.add(erp.id)
      const delta = Number((bank.amount - erp.amount).toFixed(2))

      if (Math.abs(delta) <= 0.01) {
        const confidence = Math.min(96, Math.round(78 + sim * 20 - lag * 2))
        records.push({
          id: `fuzzy-${bank.id}`,
          status: 'fuzzy',
          confidence,
          bankEntry: bank,
          erpEntry: erp,
          delta: 0,
          reason: {
            es: `Cruce por similitud de contraparte sin referencia de factura (${lag} días de diferencia).`,
            en: `Counterparty similarity match without invoice reference (${lag}-day clearing gap).`,
          },
        })
      } else {
        const confidence = Math.min(94, Math.round(75 + sim * 18))
        records.push({
          id: `fee-${bank.id}`,
          status: 'fee_deduction',
          confidence,
          bankEntry: bank,
          erpEntry: erp,
          delta,
          reason: {
            es: `Acreditación neta inferior en ${pctDiff.toFixed(2)}% al registro ERP (comisión bancaria o spread FX).`,
            en: `Net bank settlement is ${pctDiff.toFixed(2)}% below ERP invoice (bank wire fee or FX spread).`,
          },
        })
      }
    }
  }

  // Pass 4: Remaining bank entries -> classify unrecorded bank fees vs unmatched bank
  for (const bank of bankEntries) {
    if (usedBankIds.has(bank.id)) continue
    usedBankIds.add(bank.id)

    if (bank.amount < 0 && FEE_PATTERN.test(bank.description)) {
      records.push({
        id: `unbooked-fee-${bank.id}`,
        status: 'unrecorded_fee',
        confidence: 95,
        bankEntry: bank,
        erpEntry: null,
        delta: bank.amount,
        reason: {
          es: 'Débito bancario de comisión o impuesto no contabilizado en el ERP.',
          en: 'Bank commission or tax debit missing from ERP ledger.',
        },
      })
    } else {
      records.push({
        id: `unmatched-bank-${bank.id}`,
        status: 'unmatched_bank',
        confidence: 0,
        bankEntry: bank,
        erpEntry: null,
        delta: bank.amount,
        reason: {
          es: 'Movimiento en extracto bancario sin contrapartida en el ERP.',
          en: 'Bank statement entry with no corresponding ERP record.',
        },
      })
    }
  }

  // Pass 5: Remaining ERP entries -> pending settlement in bank
  for (const erp of erpEntries) {
    if (usedErpIds.has(erp.id)) continue
    usedErpIds.add(erp.id)
    records.push({
      id: `unmatched-erp-${erp.id}`,
      status: 'unmatched_erp',
      confidence: 0,
      bankEntry: null,
      erpEntry: erp,
      delta: -erp.amount,
      reason: {
        es: 'Comprobante registrado en ERP pendiente de acreditación o débito bancario.',
        en: 'ERP ledger entry not yet cleared in the bank statement.',
      },
    })
  }

  const exactCount = records.filter((r) => r.status === 'exact').length
  const fuzzyCount = records.filter((r) => r.status === 'fuzzy').length
  const feeCount = records.filter((r) => r.status === 'fee_deduction' || r.status === 'unrecorded_fee').length
  const duplicateCount = records.filter((r) => r.status === 'duplicate').length
  const unmatchedCount = records.filter(
    (r) => r.status === 'unmatched_bank' || r.status === 'unmatched_erp',
  ).length

  const matchedErpCount = exactCount + fuzzyCount + records.filter((r) => r.status === 'fee_deduction').length
  const matchRate = erpEntries.length > 0 ? (matchedErpCount / erpEntries.length) * 100 : 0

  const totalVolume = bankEntries.reduce((acc, item) => acc + Math.abs(item.amount), 0)
  const discrepancyAmount = records
    .filter((r) => r.status !== 'exact' && r.status !== 'fuzzy')
    .reduce((acc, r) => acc + Math.abs(r.delta), 0)

  const estimatedHoursSaved = Number(((bankEntries.length + erpEntries.length) * 0.42).toFixed(1))

  return {
    records,
    summary: {
      totalBankLines: bankEntries.length,
      totalErpLines: erpEntries.length,
      exactCount,
      fuzzyCount,
      feeCount,
      duplicateCount,
      unmatchedCount,
      matchRate,
      totalVolume,
      discrepancyAmount,
      estimatedHoursSaved,
    },
  }
}
