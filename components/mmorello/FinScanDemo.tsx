'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Check, CheckCircle2, Copy, Download } from 'lucide-react'
import { finScanCases } from '@/lib/mmorello/datasets'
import { runFinScan } from '@/lib/mmorello/engines/finscan'
import { downloadCsv, formatCurrency, formatMultiple, formatPercent } from '@/lib/mmorello/format'
import { getCopy } from '@/lib/mmorello/i18n'
import type { Locale } from '@/lib/mmorello/types'
import styles from './portfolio.module.css'

interface FinScanDemoProps {
  locale: Locale
}

export function FinScanDemo({ locale }: FinScanDemoProps) {
  const t = getCopy(locale).finscan
  const [caseId, setCaseId] = useState<string>(finScanCases[0].id)
  const [rawText, setRawText] = useState<string>(finScanCases[0].rawText)
  const [activeTab, setActiveTab] = useState<'ratios' | 'json'>('ratios')
  const [copiedJson, setCopiedJson] = useState<boolean>(false)

  const activeCase = useMemo(
    () => finScanCases.find((c) => c.id === caseId) ?? finScanCases[0],
    [caseId],
  )

  const result = useMemo(() => runFinScan(rawText), [rawText])

  const handleSelectCase = (id: string) => {
    const found = finScanCases.find((c) => c.id === id)
    if (!found) return
    setCaseId(id)
    setRawText(found.rawText)
  }

  const jsonPayload = useMemo(
    () =>
      JSON.stringify(
        {
          entity: activeCase.company,
          period: activeCase.period,
          currency: activeCase.currency,
          extractionCoverage: `${result.extractedCount}/${result.totalFields}`,
          normalizedLineItems: result.fields,
          derivedMetrics: {
            grossProfit: result.grossProfit,
            ebitda: result.ebitda,
            ebit: result.ebit,
          },
          ratios: Object.fromEntries(
            result.ratios.map((r) => [r.key, r.value !== null ? Number(r.value.toFixed(2)) : null]),
          ),
          auditFlags: result.flags.map((f) => ({
            id: f.id,
            severity: f.severity,
            title: f.title[locale],
          })),
        },
        null,
        2,
      ),
    [activeCase.company, activeCase.currency, activeCase.period, locale, result],
  )

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonPayload)
      setCopiedJson(true)
      setTimeout(() => setCopiedJson(false), 1800)
    } catch {
      setCopiedJson(false)
    }
  }

  const handleExportCsv = () => {
    const headers = t.ratioCols as unknown as string[]
    const rows = result.ratios.map((r) => [
      r.label[locale],
      r.value === null
        ? 'N/A'
        : r.format === 'percent'
          ? formatPercent(r.value, 1)
          : formatMultiple(r.value),
      r.benchmark,
      t.statusBadges[r.status],
    ])
    downloadCsv(`finscan-ratios-${activeCase.id}.csv`, headers, rows)
  }

  return (
    <div className={styles.workbench}>
      <div className={styles.controlBar}>
        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>{t.caseLabel}</span>
          <div className={styles.presetRow}>
            {finScanCases.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectCase(item.id)}
                className={`${styles.presetBtn} ${item.id === caseId ? styles.presetBtnActive : ''}`}
              >
                {item.company}
              </button>
            ))}
          </div>
          <p className={styles.presetSub}>
            <strong>{activeCase.sector[locale]}</strong> · {activeCase.period}
          </p>
        </div>

        <button type="button" onClick={handleExportCsv} className={styles.primaryBtnSmall}>
          <Download size={15} />
          <span>{t.exportCsv}</span>
        </button>
      </div>

      <div className={styles.finscanGrid}>
        <div className={styles.editorCol}>
          <label htmlFor="finscan-raw-input" className={styles.controlLabel}>
            {t.rawLabel}
          </label>
          <textarea
            id="finscan-raw-input"
            className={styles.rawTextarea}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={16}
            spellCheck={false}
          />
        </div>

        <div className={styles.resultsCol}>
          <div className={styles.kpiGrid}>
            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>{t.kpis.extracted}</span>
              <strong className={styles.kpiValue}>
                {result.extractedCount}/{result.totalFields}
              </strong>
            </div>
            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>{t.kpis.revenue}</span>
              <strong className={styles.kpiValue}>
                {result.fields.revenue !== null ? formatCurrency(result.fields.revenue, 'USD', true) : '—'}
              </strong>
            </div>
            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>{t.kpis.ebitda}</span>
              <strong className={styles.kpiValue}>
                {result.ebitda !== null ? formatCurrency(result.ebitda, 'USD', true) : '—'}
              </strong>
            </div>
            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>{t.kpis.netIncome}</span>
              <strong
                className={`${styles.kpiValue} ${
                  result.fields.netIncome !== null && result.fields.netIncome < 0
                    ? styles.textRisk
                    : styles.textOk
                }`}
              >
                {result.fields.netIncome !== null ? formatCurrency(result.fields.netIncome, 'USD', true) : '—'}
              </strong>
            </div>
          </div>

          <div className={styles.subTabRow}>
            <button
              type="button"
              onClick={() => setActiveTab('ratios')}
              className={`${styles.subTabBtn} ${activeTab === 'ratios' ? styles.subTabBtnActive : ''}`}
            >
              {t.tabs.ratios}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('json')}
              className={`${styles.subTabBtn} ${activeTab === 'json' ? styles.subTabBtnActive : ''}`}
            >
              {t.tabs.json}
            </button>
          </div>

          {activeTab === 'ratios' ? (
            <>
              <div className={styles.flagsStack}>
                {result.flags.map((flag) => (
                  <div
                    key={flag.id}
                    className={`${styles.flagCard} ${
                      flag.severity === 'high'
                        ? styles.flagHigh
                        : flag.severity === 'medium'
                          ? styles.flagMed
                          : styles.flagOk
                    }`}
                  >
                    <div className={styles.flagIcon}>
                      {flag.severity === 'ok' ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
                    </div>
                    <div>
                      <strong className={styles.flagTitle}>{flag.title[locale]}</strong>
                      <p className={styles.flagDetail}>{flag.detail[locale]}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className={styles.tableWrap}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>{t.ratioCols[0]}</th>
                      <th className={styles.alignRight}>{t.ratioCols[1]}</th>
                      <th className={styles.alignRight}>{t.ratioCols[2]}</th>
                      <th className={styles.alignRight}>{t.ratioCols[3]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.ratios.map((ratio) => {
                      const badgeCls =
                        ratio.status === 'healthy'
                          ? styles.badgeOk
                          : ratio.status === 'watch'
                            ? styles.badgeWarn
                            : ratio.status === 'risk'
                              ? styles.badgeRisk
                              : styles.badgeMuted
                      return (
                        <tr key={ratio.key}>
                          <td>{ratio.label[locale]}</td>
                          <td className={`${styles.alignRight} ${styles.mono}`}>
                            <strong>
                              {ratio.value === null
                                ? '—'
                                : ratio.format === 'percent'
                                  ? formatPercent(ratio.value, 1)
                                  : formatMultiple(ratio.value)}
                            </strong>
                          </td>
                          <td className={`${styles.alignRight} ${styles.mono} ${styles.textMuted}`}>
                            {ratio.benchmark}
                          </td>
                          <td className={styles.alignRight}>
                            <span className={`${styles.badge} ${badgeCls}`}>
                              {t.statusBadges[ratio.status]}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className={styles.jsonBox}>
              <div className={styles.jsonHeader}>
                <span className={styles.mono}>application/json</span>
                <button type="button" onClick={handleCopyJson} className={styles.ghostBtn}>
                  {copiedJson ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedJson ? t.copied : t.copyJson}</span>
                </button>
              </div>
              <pre className={styles.jsonPre}>{jsonPayload}</pre>
            </div>
          )}
        </div>
      </div>

      <div className={styles.architectureNote}>
        <strong>{t.architectureTitle}:</strong> {t.architectureBody}
      </div>
    </div>
  )
}
