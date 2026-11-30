'use client'

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { capexPresets } from '@/lib/mmorello/datasets'
import { evaluateCapex } from '@/lib/mmorello/engines/capex'
import { downloadCsv, formatCurrency, formatMultiple, formatPercent } from '@/lib/mmorello/format'
import { getCopy } from '@/lib/mmorello/i18n'
import type { CapexInputs, Locale } from '@/lib/mmorello/types'
import styles from './portfolio.module.css'

interface CapexEvaluatorDemoProps {
  locale: Locale
}

export function CapexEvaluatorDemo({ locale }: CapexEvaluatorDemoProps) {
  const t = getCopy(locale).capex
  const [presetId, setPresetId] = useState<string>(capexPresets[0].id)
  const [inputs, setInputs] = useState<CapexInputs>(capexPresets[0].inputs)

  const activePreset = useMemo(
    () => capexPresets.find((p) => p.id === presetId) ?? capexPresets[0],
    [presetId],
  )

  const result = useMemo(() => evaluateCapex(inputs), [inputs])

  const handleSelectPreset = (id: string) => {
    const found = capexPresets.find((p) => p.id === id)
    if (!found) return
    setPresetId(id)
    setInputs(found.inputs)
  }

  const updateInput = <K extends keyof CapexInputs>(key: K, value: number) => {
    setInputs((prev) => ({
      ...prev,
      [key]: Number.isFinite(value) ? value : prev[key],
    }))
  }

  const handleExport = () => {
    const headers = t.tableCols as unknown as string[]
    const rows = result.rows.map((row) => [
      `Y${row.year}`,
      Math.round(row.revenue),
      Math.round(row.ebitda),
      Math.round(row.taxes),
      Math.round(row.terminalValue),
      Math.round(row.fcf),
      Math.round(row.presentValue),
    ])
    downloadCsv(`capex-valuation-${presetId}.csv`, headers, rows)
  }

  const chartPoints = useMemo(() => {
    const series = [
      { label: 'Y0', fcf: -inputs.initialCapex, cum: -inputs.initialCapex },
      ...result.rows.map((r) => ({ label: `Y${r.year}`, fcf: r.fcf, cum: r.cumulativeFcf })),
    ]
    const allVals = series.flatMap((s) => [s.fcf, s.cum, 0])
    const maxVal = Math.max(...allVals, 1)
    const minVal = Math.min(...allVals, -1)
    const span = maxVal - minVal || 1
    return { series, maxVal, minVal, span }
  }, [inputs.initialCapex, result.rows])

  const verdictClass =
    result.verdict === 'go'
      ? styles.verdictGo
      : result.verdict === 'review'
        ? styles.verdictReview
        : styles.verdictNogo

  const svgWidth = 640
  const svgHeight = 220
  const padX = 46
  const padY = 20
  const plotW = svgWidth - padX * 2
  const plotH = svgHeight - padY * 2
  const yScale = (val: number) => padY + ((chartPoints.maxVal - val) / chartPoints.span) * plotH
  const zeroY = yScale(0)
  const stepW = plotW / chartPoints.series.length

  const cumLinePoints = chartPoints.series
    .map((pt, idx) => `${(padX + idx * stepW + stepW / 2).toFixed(1)},${yScale(pt.cum).toFixed(1)}`)
    .join(' ')

  return (
    <div className={styles.workbench}>
      <div className={styles.controlBar}>
        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>{t.presetLabel}</span>
          <div className={styles.presetRow}>
            {capexPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`${styles.presetBtn} ${preset.id === presetId ? styles.presetBtnActive : ''}`}
              >
                {preset.name[locale]}
              </button>
            ))}
          </div>
          <p className={styles.presetSub}>
            <strong>{activePreset.industry[locale]}</strong> — {activePreset.summary[locale]}
          </p>
        </div>

        <button type="button" onClick={handleExport} className={styles.primaryBtnSmall}>
          <Download size={15} />
          <span>{t.exportCsv}</span>
        </button>
      </div>

      <div className={`${styles.verdictBanner} ${verdictClass}`}>{t.verdicts[result.verdict]}</div>

      <div className={styles.capexLayout}>
        <div className={styles.inputsPanel}>
          <label className={styles.fieldControl}>
            <div className={styles.fieldTop}>
              <span>{t.inputs.initialCapex}</span>
              <strong className={styles.mono}>{formatCurrency(inputs.initialCapex)}</strong>
            </div>
            <input
              type="number"
              min={10000}
              step={25000}
              value={inputs.initialCapex}
              onChange={(e) => updateInput('initialCapex', Math.max(10000, Number(e.target.value)))}
            />
          </label>

          <label className={styles.fieldControl}>
            <div className={styles.fieldTop}>
              <span>{t.inputs.year1Revenue}</span>
              <strong className={styles.mono}>{formatCurrency(inputs.year1Revenue)}</strong>
            </div>
            <input
              type="number"
              min={10000}
              step={20000}
              value={inputs.year1Revenue}
              onChange={(e) => updateInput('year1Revenue', Math.max(10000, Number(e.target.value)))}
            />
          </label>

          <label className={styles.fieldControl}>
            <div className={styles.fieldTop}>
              <span>{t.inputs.revenueGrowth}</span>
              <strong className={styles.mono}>{formatPercent(inputs.revenueGrowth, 1)}</strong>
            </div>
            <input
              type="range"
              min={-5}
              max={25}
              step={0.5}
              value={inputs.revenueGrowth}
              onChange={(e) => updateInput('revenueGrowth', Number(e.target.value))}
            />
          </label>

          <label className={styles.fieldControl}>
            <div className={styles.fieldTop}>
              <span>{t.inputs.ebitdaMargin}</span>
              <strong className={styles.mono}>{formatPercent(inputs.ebitdaMargin, 0)}</strong>
            </div>
            <input
              type="range"
              min={10}
              max={85}
              step={1}
              value={inputs.ebitdaMargin}
              onChange={(e) => updateInput('ebitdaMargin', Number(e.target.value))}
            />
          </label>

          <label className={styles.fieldControl}>
            <div className={styles.fieldTop}>
              <span>{t.inputs.wacc}</span>
              <strong className={styles.mono}>{formatPercent(inputs.wacc, 1)}</strong>
            </div>
            <input
              type="range"
              min={5}
              max={24}
              step={0.5}
              value={inputs.wacc}
              onChange={(e) => updateInput('wacc', Number(e.target.value))}
            />
          </label>

          <div className={styles.twoColFields}>
            <label className={styles.fieldControl}>
              <div className={styles.fieldTop}>
                <span>{t.inputs.taxRate}</span>
                <strong className={styles.mono}>{inputs.taxRate}%</strong>
              </div>
              <input
                type="number"
                min={0}
                max={45}
                value={inputs.taxRate}
                onChange={(e) => updateInput('taxRate', Math.max(0, Math.min(45, Number(e.target.value))))}
              />
            </label>

            <label className={styles.fieldControl}>
              <div className={styles.fieldTop}>
                <span>{t.inputs.horizonYears}</span>
                <strong className={styles.mono}>{inputs.horizonYears}</strong>
              </div>
              <input
                type="number"
                min={3}
                max={10}
                value={inputs.horizonYears}
                onChange={(e) => updateInput('horizonYears', Math.max(3, Math.min(10, Number(e.target.value))))}
              />
            </label>
          </div>

          <label className={styles.fieldControl}>
            <div className={styles.fieldTop}>
              <span>{t.inputs.exitMultiple}</span>
              <strong className={styles.mono}>{inputs.exitMultiple.toFixed(1)}x</strong>
            </div>
            <input
              type="range"
              min={0}
              max={8}
              step={0.5}
              value={inputs.exitMultiple}
              onChange={(e) => updateInput('exitMultiple', Number(e.target.value))}
            />
          </label>
        </div>

        <div className={styles.outputsPanel}>
          <div className={styles.kpiGrid}>
            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>{t.kpis.npv}</span>
              <strong className={`${styles.kpiValue} ${result.npv >= 0 ? styles.textOk : styles.textRisk}`}>
                {formatCurrency(result.npv, 'USD', true)}
              </strong>
            </div>
            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>{t.kpis.irr}</span>
              <strong className={styles.kpiValue}>
                {result.irr !== null ? formatPercent(result.irr, 1) : 'N/A'}
              </strong>
            </div>
            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>{t.kpis.payback}</span>
              <strong className={styles.kpiValue}>
                {result.discountedPayback !== null
                  ? `${result.discountedPayback.toFixed(1)} ${t.yearsSuffix}`
                  : t.notRecovered}
              </strong>
            </div>
            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>{t.kpis.pi}</span>
              <strong className={styles.kpiValue}>{formatMultiple(result.profitabilityIndex)}</strong>
            </div>
          </div>

          <div className={styles.chartCard}>
            <div className={styles.chartHeader}>
              <span className={styles.subHeading}>{t.chartTitle}</span>
              <div className={styles.chartLegend}>
                <span>
                  <i className={styles.legendBar} /> {t.annualLegend}
                </span>
                <span>
                  <i className={styles.legendLine} /> {t.cumulativeLegend}
                </span>
              </div>
            </div>
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className={styles.chartSvg} role="img" aria-label={t.chartTitle}>
              <line x1={padX} y1={zeroY} x2={svgWidth - padX} y2={zeroY} stroke="#cbd5e1" strokeWidth="1" />
              {chartPoints.series.map((pt, idx) => {
                const barW = Math.max(16, stepW * 0.46)
                const x = padX + idx * stepW + (stepW - barW) / 2
                const barTop = pt.fcf >= 0 ? yScale(pt.fcf) : zeroY
                const barH = Math.max(2, Math.abs(yScale(pt.fcf) - zeroY))
                return (
                  <g key={pt.label}>
                    <rect
                      x={x}
                      y={barTop}
                      width={barW}
                      height={barH}
                      rx={3}
                      fill={pt.fcf >= 0 ? '#0f766e' : '#dc2626'}
                      fillOpacity={0.82}
                    />
                    <text
                      x={x + barW / 2}
                      y={svgHeight - 4}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#475569"
                    >
                      {pt.label}
                    </text>
                  </g>
                )
              })}
              <polyline
                fill="none"
                stroke="#0f172a"
                strokeWidth="2.2"
                points={cumLinePoints}
              />
              {chartPoints.series.map((pt, idx) => (
                <circle
                  key={`dot-${pt.label}`}
                  cx={padX + idx * stepW + stepW / 2}
                  cy={yScale(pt.cum)}
                  r="3.2"
                  fill="#0f172a"
                />
              ))}
            </svg>
          </div>

          <div className={styles.scenariosGrid}>
            {result.scenarios.map((sc) => (
              <div
                key={sc.id}
                className={`${styles.scenarioCard} ${sc.id === 'base' ? styles.scenarioCardBase : ''}`}
              >
                <span className={styles.scenarioTitle}>{sc.label[locale]}</span>
                <strong className={`${styles.mono} ${sc.npv >= 0 ? styles.textOk : styles.textRisk}`}>
                  {formatCurrency(sc.npv, 'USD', true)}
                </strong>
                <span className={styles.cellMeta}>
                  IRR: {sc.irr !== null ? formatPercent(sc.irr, 1) : 'N/A'} ·{' '}
                  {sc.paybackYears !== null ? `${sc.paybackYears.toFixed(1)} ${t.yearsSuffix}` : t.notRecovered}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.subBlock}>
        <h4 className={styles.subHeading}>{t.sensitivityTitle}</h4>
        <div className={styles.tableWrap}>
          <table className={styles.matrixTable}>
            <thead>
              <tr>
                <th>WACC \ Growth</th>
                {result.growthAxis.map((g) => (
                  <th key={g} className={styles.alignRight}>
                    {formatPercent(g, 1)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.sensitivity.map((row) => (
                <tr key={row.wacc}>
                  <td className={styles.mono}>
                    <strong>{formatPercent(row.wacc, 1)}</strong>
                  </td>
                  {row.cells.map((cell) => {
                    const isBase =
                      Math.abs(row.wacc - inputs.wacc) < 0.01 &&
                      Math.abs(cell.growth - inputs.revenueGrowth) < 0.01
                    const cellTone =
                      cell.npv > inputs.initialCapex * 0.15
                        ? styles.heatStrong
                        : cell.npv >= 0
                          ? styles.heatMild
                          : styles.heatNeg
                    return (
                      <td
                        key={`${row.wacc}-${cell.growth}`}
                        className={`${styles.alignRight} ${styles.mono} ${cellTone} ${isBase ? styles.heatBase : ''}`}
                      >
                        {formatCurrency(cell.npv, 'USD', true)}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={styles.subBlock}>
        <h4 className={styles.subHeading}>{t.tableTitle}</h4>
        <div className={styles.tableWrap}>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                {t.tableCols.map((col, idx) => (
                  <th key={col} className={idx > 0 ? styles.alignRight : undefined}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr key={row.year}>
                  <td className={styles.mono}>Y{row.year}</td>
                  <td className={`${styles.alignRight} ${styles.mono}`}>{formatCurrency(row.revenue)}</td>
                  <td className={`${styles.alignRight} ${styles.mono}`}>{formatCurrency(row.ebitda)}</td>
                  <td className={`${styles.alignRight} ${styles.mono}`}>{formatCurrency(row.taxes)}</td>
                  <td className={`${styles.alignRight} ${styles.mono}`}>
                    {row.terminalValue > 0 ? formatCurrency(row.terminalValue) : '—'}
                  </td>
                  <td className={`${styles.alignRight} ${styles.mono}`}>
                    <strong>{formatCurrency(row.fcf)}</strong>
                  </td>
                  <td className={`${styles.alignRight} ${styles.mono}`}>{formatCurrency(row.presentValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={styles.architectureNote}>
        <strong>{t.architectureTitle}:</strong> {t.architectureBody}
      </div>
    </div>
  )
}
