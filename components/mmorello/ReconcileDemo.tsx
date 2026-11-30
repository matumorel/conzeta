'use client'

import { useMemo, useState } from 'react'
import { Download, PlusCircle, RefreshCw } from 'lucide-react'
import { reconcileDatasets } from '@/lib/mmorello/datasets'
import { runReconciliation } from '@/lib/mmorello/engines/reconcile'
import { downloadCsv, formatCurrency, formatPercent } from '@/lib/mmorello/format'
import { getCopy } from '@/lib/mmorello/i18n'
import type { BankEntry, Locale, MatchStatus } from '@/lib/mmorello/types'
import styles from './portfolio.module.css'

type FilterKey = 'all' | 'exact' | 'fuzzy' | 'fees' | 'duplicate' | 'unmatched'

interface ReconcileDemoProps {
  locale: Locale
}

export function ReconcileDemo({ locale }: ReconcileDemoProps) {
  const t = getCopy(locale).reconcile
  const [datasetId, setDatasetId] = useState<string>(reconcileDatasets[0].id)
  const [clearingWindow, setClearingWindow] = useState<number>(4)
  const [maxFeePct, setMaxFeePct] = useState<number>(3.5)
  const [extraBankEntries, setExtraBankEntries] = useState<BankEntry[]>([])
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all')

  const activeDataset = useMemo(
    () => reconcileDatasets.find((d) => d.id === datasetId) ?? reconcileDatasets[0],
    [datasetId],
  )

  const combinedBankEntries = useMemo(
    () => [...activeDataset.bankEntries, ...extraBankEntries],
    [activeDataset.bankEntries, extraBankEntries],
  )

  const result = useMemo(
    () => runReconciliation(combinedBankEntries, activeDataset.erpEntries, clearingWindow, maxFeePct),
    [combinedBankEntries, activeDataset.erpEntries, clearingWindow, maxFeePct],
  )

  const filteredRecords = useMemo(() => {
    if (activeFilter === 'all') return result.records
    if (activeFilter === 'exact') return result.records.filter((r) => r.status === 'exact')
    if (activeFilter === 'fuzzy') return result.records.filter((r) => r.status === 'fuzzy')
    if (activeFilter === 'fees') {
      return result.records.filter((r) => r.status === 'fee_deduction' || r.status === 'unrecorded_fee')
    }
    if (activeFilter === 'duplicate') return result.records.filter((r) => r.status === 'duplicate')
    return result.records.filter((r) => r.status === 'unmatched_bank' || r.status === 'unmatched_erp')
  }, [activeFilter, result.records])

  const handleSelectDataset = (id: string) => {
    setDatasetId(id)
    setExtraBankEntries([])
    setActiveFilter('all')
  }

  const handleInjectDuplicate = () => {
    const firstOutgoing = activeDataset.bankEntries.find((entry) => entry.amount < 0)
    if (!firstOutgoing) return
    const nextIdx = extraBankEntries.length + 1
    setExtraBankEntries((prev) => [
      ...prev,
      {
        id: `SIM-DUP-${nextIdx}`,
        date: firstOutgoing.date,
        description: firstOutgoing.description,
        reference: `${firstOutgoing.reference}-R${nextIdx}`,
        amount: firstOutgoing.amount,
      },
    ])
  }

  const handleInjectFee = () => {
    const nextIdx = extraBankEntries.length + 1
    setExtraBankEntries((prev) => [
      ...prev,
      {
        id: `SIM-FEE-${nextIdx}`,
        date: activeDataset.bankEntries[activeDataset.bankEntries.length - 1]?.date ?? '2026-03-30',
        description: 'COMISION MANTENIMIENTO CUENTA CORPORATIVA',
        reference: `FEE-SIM-${nextIdx}`,
        amount: -185.0,
      },
    ])
  }

  const handleExport = () => {
    const headers = ['ID', 'Status', 'Bank Date', 'Bank Description', 'Bank Amount', 'ERP Date', 'ERP Counterparty', 'ERP Amount', 'Delta', 'Confidence %', 'Notes']
    const rows = result.records.map((rec) => [
      rec.id,
      t.statusLabels[rec.status],
      rec.bankEntry?.date ?? '-',
      rec.bankEntry?.description ?? '-',
      rec.bankEntry ? rec.bankEntry.amount.toFixed(2) : '-',
      rec.erpEntry?.date ?? '-',
      rec.erpEntry?.counterparty ?? '-',
      rec.erpEntry ? rec.erpEntry.amount.toFixed(2) : '-',
      rec.delta.toFixed(2),
      rec.confidence,
      rec.reason[locale],
    ])
    downloadCsv(`reconcile-audit-${activeDataset.id}.csv`, headers, rows)
  }

  const getBadgeClass = (status: MatchStatus): string => {
    if (status === 'exact') return styles.badgeOk
    if (status === 'fuzzy') return styles.badgeInfo
    if (status === 'fee_deduction' || status === 'unrecorded_fee') return styles.badgeWarn
    return styles.badgeRisk
  }

  const filterCounts: Record<FilterKey, number> = {
    all: result.records.length,
    exact: result.summary.exactCount,
    fuzzy: result.summary.fuzzyCount,
    fees: result.summary.feeCount,
    duplicate: result.summary.duplicateCount,
    unmatched: result.summary.unmatchedCount,
  }

  return (
    <div className={styles.workbench}>
      <div className={styles.controlBar}>
        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>{t.datasetLabel}</span>
          <div className={styles.presetRow}>
            {reconcileDatasets.map((ds) => (
              <button
                key={ds.id}
                type="button"
                onClick={() => handleSelectDataset(ds.id)}
                className={`${styles.presetBtn} ${ds.id === datasetId ? styles.presetBtnActive : ''}`}
              >
                {ds.name[locale]}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.inlineControls}>
          <label className={styles.miniControl}>
            <span>{t.windowLabel}</span>
            <input
              type="number"
              min={1}
              max={10}
              value={clearingWindow}
              onChange={(e) => setClearingWindow(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
            />
          </label>
          <label className={styles.miniControl}>
            <span>{t.toleranceLabel}</span>
            <input
              type="number"
              min={0.5}
              max={8}
              step={0.5}
              value={maxFeePct}
              onChange={(e) => setMaxFeePct(Math.max(0.5, Math.min(8, Number(e.target.value) || 0.5)))}
            />
          </label>
        </div>
      </div>

      <div className={styles.actionStrip}>
        <div className={styles.actionLeft}>
          <button type="button" onClick={handleInjectDuplicate} className={styles.ghostBtn}>
            <PlusCircle size={15} />
            <span>{t.injectDuplicate}</span>
          </button>
          <button type="button" onClick={handleInjectFee} className={styles.ghostBtn}>
            <PlusCircle size={15} />
            <span>{t.injectFee}</span>
          </button>
          {extraBankEntries.length > 0 && (
            <button type="button" onClick={() => setExtraBankEntries([])} className={styles.ghostBtn}>
              <RefreshCw size={15} />
              <span>{t.reset}</span>
            </button>
          )}
        </div>
        <button type="button" onClick={handleExport} className={styles.primaryBtnSmall}>
          <Download size={15} />
          <span>{t.exportCsv}</span>
        </button>
      </div>

      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>{t.kpis.matchRate}</span>
          <strong className={styles.kpiValue}>{formatPercent(result.summary.matchRate, 1)}</strong>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>{t.kpis.volume}</span>
          <strong className={styles.kpiValue}>{formatCurrency(result.summary.totalVolume)}</strong>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>{t.kpis.discrepancy}</span>
          <strong className={`${styles.kpiValue} ${styles.textWarn}`}>
            {formatCurrency(result.summary.discrepancyAmount)}
          </strong>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>{t.kpis.hoursSaved}</span>
          <strong className={styles.kpiValue}>{result.summary.estimatedHoursSaved} h</strong>
        </div>
      </div>

      <div className={styles.filterBar}>
        {(['all', 'exact', 'fuzzy', 'fees', 'duplicate', 'unmatched'] as FilterKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveFilter(key)}
            className={`${styles.filterPill} ${activeFilter === key ? styles.filterPillActive : ''}`}
          >
            <span>{t.filters[key]}</span>
            <span className={styles.filterCount}>{filterCounts[key]}</span>
          </button>
        ))}
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>{t.table.status}</th>
              <th>{t.table.bank}</th>
              <th>{t.table.erp}</th>
              <th className={styles.alignRight}>{t.table.delta}</th>
              <th className={styles.alignRight}>{t.table.confidence}</th>
              <th>{t.table.note}</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.map((rec) => (
              <tr key={rec.id}>
                <td>
                  <span className={`${styles.badge} ${getBadgeClass(rec.status)}`}>
                    {t.statusLabels[rec.status]}
                  </span>
                </td>
                <td>
                  {rec.bankEntry ? (
                    <div className={styles.cellStack}>
                      <span className={styles.cellTitle}>{rec.bankEntry.description}</span>
                      <span className={styles.cellMeta}>
                        {rec.bankEntry.date} · {rec.bankEntry.reference} ·{' '}
                        <strong className={styles.mono}>{formatCurrency(rec.bankEntry.amount)}</strong>
                      </span>
                    </div>
                  ) : (
                    <span className={styles.mutedDash}>—</span>
                  )}
                </td>
                <td>
                  {rec.erpEntry ? (
                    <div className={styles.cellStack}>
                      <span className={styles.cellTitle}>{rec.erpEntry.counterparty}</span>
                      <span className={styles.cellMeta}>
                        {rec.erpEntry.date} · {rec.erpEntry.invoiceRef} ·{' '}
                        <strong className={styles.mono}>{formatCurrency(rec.erpEntry.amount)}</strong>
                      </span>
                    </div>
                  ) : (
                    <span className={styles.mutedDash}>—</span>
                  )}
                </td>
                <td className={`${styles.alignRight} ${styles.mono}`}>
                  <span className={rec.delta !== 0 ? styles.textRisk : styles.textMuted}>
                    {rec.delta === 0 ? '$0' : formatCurrency(rec.delta)}
                  </span>
                </td>
                <td className={`${styles.alignRight} ${styles.mono}`}>
                  {rec.confidence > 0 ? `${rec.confidence}%` : '—'}
                </td>
                <td className={styles.noteCell}>{rec.reason[locale]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.architectureNote}>
        <strong>{t.architectureTitle}:</strong> {t.architectureBody}
      </div>
    </div>
  )
}
