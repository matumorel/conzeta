import type { Locale } from './types'

export const copy = {
  es: {
    nav: {
      demos: 'Proyectos en vivo',
      capabilities: 'Capacidades',
      background: 'Recorrido',
      contact: 'Contacto',
    },
    hero: {
      eyebrow: 'Santa Fe / Rosario, Argentina · Remoto Global & Disponibilidad para Viajes',
      title: 'Automatización de procesos, IA aplicada y análisis financiero.',
      subtitle:
        'Diseño flujos automatizados, herramientas de auditoría de datos y modelos de evaluación de inversiones que conectan operaciones reales con rentabilidad medible.',
      ctaPrimary: 'Probar proyectos en vivo',
      ctaSecondary: 'Escribir por correo',
      metrics: [
        { value: '77%', label: 'Lic. en Finanzas (40/52 materias)' },
        { value: 'Python · SQL · React', label: 'Stack técnico + APIs & LLMs' },
        { value: 'EN Fluido · IT B1', label: 'Entrevistas y clientes internacionales' },
        { value: 'Remoto / Viajes', label: 'Consultoría, implementación y relevamiento' },
      ],
    },
    demos: {
      eyebrow: 'Laboratorio interactivo',
      title: 'Tres herramientas funcionales con datos editables',
      subtitle:
        'Cada módulo corre en el navegador con lógica real de cálculo y auditoría. Seleccioná un caso precargado, editá variables y descargá los resultados.',
      tabs: {
        reconcile: {
          title: 'ReconcileAI',
          tag: 'Automatización Operativa',
          short: 'Conciliación Banco vs. ERP con detección de duplicados y comisiones ocultas',
        },
        capex: {
          title: 'CapEx & ROI Evaluator',
          tag: 'Evaluación de Proyectos',
          short: 'Flujo de fondos descontados (VAN/TIR), escenarios y matriz de sensibilidad',
        },
        finscan: {
          title: 'FinScan Audit',
          tag: 'IA & Datos Financieros',
          short: 'Extracción estructurada de estados contables, ratios y alertas de riesgo',
        },
      },
    },
    reconcile: {
      datasetLabel: 'Lote operativo',
      windowLabel: 'Ventana de clearing (días)',
      toleranceLabel: 'Tolerancia máx. desvío (%)',
      injectDuplicate: 'Simular cargo duplicado',
      injectFee: 'Simular débito bancario sin registrar',
      reset: 'Restablecer lote',
      exportCsv: 'Exportar excepciones CSV',
      filters: {
        all: 'Todos',
        exact: 'Exactos',
        fuzzy: 'Clearing / Fuzzy',
        fees: 'Comisiones',
        duplicate: 'Duplicados',
        unmatched: 'Sin cruce',
      },
      kpis: {
        matchRate: 'Tasa de conciliación',
        volume: 'Volumen procesado',
        discrepancy: 'Desvíos detectados',
        hoursSaved: 'Ahorro estimado / cierre',
      },
      table: {
        status: 'Estado',
        bank: 'Extracto Bancario',
        erp: 'Registro ERP',
        delta: 'Diferencia',
        confidence: 'Confianza',
        note: 'Diagnóstico',
      },
      statusLabels: {
        exact: 'Cruce exacto',
        fuzzy: 'Cruce aproximado',
        fee_deduction: 'Comisión oculta',
        unrecorded_fee: 'Gasto sin imputar',
        duplicate: 'Cargo duplicado',
        unmatched_bank: 'Solo en banco',
        unmatched_erp: 'Pendiente en banco',
      },
      architectureTitle: 'Implementación en producción',
      architectureBody:
        'En entorno productivo, el motor ingesta extractos bancarios (OFX/CSV/API) y asientos contables vía SQL o webhooks en n8n, aplica reglas determinísticas primero y delega únicamente casos ambiguos a un modelo LLM con salida JSON validada antes de notificar al equipo de tesorería.',
    },
    capex: {
      presetLabel: 'Caso de inversión',
      exportCsv: 'Descargar proyección CSV',
      verdicts: {
        go: 'PROYECTO VIABLE — Crea valor sobre el costo de capital',
        review: 'MARGEN AJUSTADO — Revisar estructura de costos o financiamiento',
        nogo: 'NO VIABLE — Destruye valor bajo los supuestos actuales',
      },
      inputs: {
        initialCapex: 'Inversión inicial (CapEx USD)',
        year1Revenue: 'Ingresos Año 1 (USD)',
        revenueGrowth: 'Crecimiento anual (%)',
        ebitdaMargin: 'Margen EBITDA (%)',
        taxRate: 'Alícuota impuestos (%)',
        wacc: 'Tasa descuento / WACC (%)',
        horizonYears: 'Horizonte (años)',
        exitMultiple: 'Múltiplo de salida (x EBITDA)',
      },
      kpis: {
        npv: 'VAN (NPV)',
        irr: 'TIR (IRR)',
        payback: 'Payback descontado',
        pi: 'Índice rentabilidad (PI)',
      },
      chartTitle: 'Flujo de fondos anual y acumulado (USD)',
      annualLegend: 'FCF anual',
      cumulativeLegend: 'Acumulado',
      scenariosTitle: 'Comparativa de escenarios',
      sensitivityTitle: 'Matriz de sensibilidad del VAN (WACC vs. Crecimiento de ingresos)',
      tableTitle: 'Proyección de flujo de fondos (USD)',
      tableCols: ['Año', 'Ingresos', 'EBITDA', 'Impuestos', 'Valor Term.', 'FCF', 'Valor Presente'],
      notRecovered: 'No recupera',
      yearsSuffix: 'años',
      architectureTitle: 'Criterio financiero aplicado',
      architectureBody:
        'Calcula flujo de caja libre operativo descontado a WACC con depreciación lineal sobre el horizonte, impuesto a las ganancias únicamente sobre EBIT positivo, valor terminal por múltiplo EBITDA y resolución numérica híbrida de TIR.',
    },
    finscan: {
      caseLabel: 'Reporte financiero precargado',
      rawLabel: 'Texto crudo extraído de balance / estado de resultados (editable)',
      runBtn: 'Procesar y auditar',
      exportCsv: 'Exportar ratios CSV',
      copyJson: 'Copiar JSON',
      copied: 'Copiado',
      tabs: {
        ratios: 'Ratios y alertas',
        json: 'Salida JSON (API)',
      },
      kpis: {
        extracted: 'Campos detectados',
        revenue: 'Ingresos',
        ebitda: 'EBITDA calculado',
        netIncome: 'Resultado neto',
      },
      flagsTitle: 'Hallazgos automáticos de auditoría',
      ratiosTitle: 'Indicadores clave y referencia',
      ratioCols: ['Indicador', 'Valor', 'Referencia', 'Estado'],
      statusBadges: {
        healthy: 'Sólido',
        watch: 'Atención',
        risk: 'Riesgo',
        na: 'Sin dato',
      },
      architectureTitle: 'Pipeline en producción',
      architectureBody:
        'En despliegue real, un servicio en Python recibe PDFs de estados contables o balances de gestión, aplica OCR/extracción estructurada con validación contable automática, guarda el JSON normalizado en PostgreSQL/SQL Server y alimenta tableros ejecutivos.',
    },
    capabilities: {
      eyebrow: 'Propuesta de valor',
      title: 'Donde se cruzan procesos, código y finanzas',
      items: [
        {
          title: 'Optimización de procesos & automatización',
          points: [
            'Relevamiento funcional de circuitos administrativos, comerciales y financieros.',
            'Automatización de conciliaciones, reportes recurrentes y carga de datos entre sistemas.',
            'Integración de APIs, webhooks, scripts en Python y flujos con LLMs orientados a salida estructurada.',
          ],
        },
        {
          title: 'Evaluación financiera & métricas de negocio',
          points: [
            'Modelado de proyectos de inversión: flujos de caja, VAN, TIR, payback y sensibilidad.',
            'Lectura e interpretación de estados contables, estructura de costos y capital de trabajo.',
            'Cálculo del retorno económico (ROI) de iniciativas tecnológicas antes de invertir.',
          ],
        },
        {
          title: 'Base técnica & despliegue',
          points: [
            'Lenguajes y datos: Python, SQL (MySQL / SQL Server), MongoDB, JavaScript, PHP.',
            'Interfaces y web: React, Next.js, Django, HTML/CSS, consumo y diseño de APIs REST.',
            'Analítica y operación: Excel avanzado para modelado, Power BI, Git y despliegue cloud.',
          ],
        },
      ],
    },
    background: {
      eyebrow: 'Trayectoria',
      title: 'Formación y experiencia relevante',
      timeline: [
        {
          period: 'Actualidad',
          role: 'Analista Funcional y de Gestión (Colaboración)',
          org: 'ConZeta Consultora · Santa Fe',
          detail:
            'Relevamiento de ineficiencias operativas y articulación entre áreas en PyMEs; asistencia en proyectos de vinculación comercial y diagnóstico de procesos.',
        },
        {
          period: '2018 – Actualidad',
          role: 'Operador y Analista de Mercados Independiente',
          org: 'Cuentas Propias y Privadas · Futuros, Acciones y Derivados',
          detail:
            'Análisis fundamental y cuantitativo de riesgo, seguimiento de derivados y desarrollo de scripts propios para simulación y validación de métricas operativas.',
        },
        {
          period: '2023 – 2027/28 (Est.)',
          role: 'Licenciatura en Finanzas — 40 de 52 materias aprobadas (77%)',
          org: 'Universidad Siglo 21 · Modalidad Distribuida',
          detail:
            'Aprobadas: Análisis de Estados Financieros, Contabilidad Intermedia, Fusiones y Adquisiciones, Inversión en Bienes Raíces, Derivados, Renta Fija/Variable, Estadística I y II y Programación Financiera.',
        },
        {
          period: '2017 – 2023',
          role: 'Formación Complementaria Técnica y de Mercados',
          org: 'Matba Rofex (NOR) · UTN-BA · BYMA Educa',
          detail:
            'Programa Nuevos Operadores Rofex (2023), Experto Universitario en Mercado de Capitales (UTN-BA, 158 hs), Financiamiento Empresarial (BYMA), Python 3 (UTN-BA), Inglés Avanzado e Italiano B1 (PLIDA).',
        },
      ],
    },
    contact: {
      eyebrow: 'Contacto directo',
      title: 'Disponible para roles remotos en USD, consultoría y posiciones con viajes corporativos.',
      subtitle:
        'Base en Santa Fe / corredor Rosario. Si querés ver cómo aplicar una solución similar en tu operación o conversar sobre una vacante, escribime directo.',
      emailBtn: 'Enviar correo',
      copyBtn: 'Copiar email',
      copiedBtn: 'Email copiado',
      footerNote: 'Portfolio técnico de Mateo Manuel Morello · Enlace privado directo',
    },
  },
  en: {
    nav: {
      demos: 'Live Demos',
      capabilities: 'Capabilities',
      background: 'Background',
      contact: 'Contact',
    },
    hero: {
      eyebrow: 'Santa Fe / Rosario, Argentina · Global Remote & Open to Business Travel',
      title: 'Process automation, applied AI, and financial analysis.',
      subtitle:
        'I build automated workflows, financial data audit tools, and investment valuation models that connect day-to-day operations with measurable ROI.',
      ctaPrimary: 'Explore live demos',
      ctaSecondary: 'Email me directly',
      metrics: [
        { value: '77%', label: 'B.S. in Finance (40/52 courses)' },
        { value: 'Python · SQL · React', label: 'Engineering stack + APIs & LLMs' },
        { value: 'Fluent EN · B1 IT', label: 'Client-facing international communication' },
        { value: 'Remote / Travel', label: 'Implementation, discovery & consulting' },
      ],
    },
    demos: {
      eyebrow: 'Interactive Workbench',
      title: 'Three live prototypes with editable data',
      subtitle:
        'Every module runs live in the browser with real financial and reconciliation logic. Switch presets, adjust inputs, and export structured outputs.',
      tabs: {
        reconcile: {
          title: 'ReconcileAI',
          tag: 'Operations Automation',
          short: 'Bank-to-ERP reconciliation detecting duplicates, lag matches, and hidden fees',
        },
        capex: {
          title: 'CapEx & ROI Evaluator',
          tag: 'Investment Valuation',
          short: 'Discounted cash flows (NPV/IRR), scenario analysis, and WACC sensitivity matrix',
        },
        finscan: {
          title: 'FinScan Audit',
          tag: 'AI & Financial Data',
          short: 'Structured financial statement parser with live ratio engine and risk flags',
        },
      },
    },
    reconcile: {
      datasetLabel: 'Operating batch',
      windowLabel: 'Clearing window (days)',
      toleranceLabel: 'Max fee/FX delta (%)',
      injectDuplicate: 'Simulate duplicate charge',
      injectFee: 'Simulate unrecorded bank fee',
      reset: 'Reset batch',
      exportCsv: 'Export exceptions CSV',
      filters: {
        all: 'All',
        exact: 'Exact',
        fuzzy: 'Clearing / Fuzzy',
        fees: 'Fees',
        duplicate: 'Duplicates',
        unmatched: 'Unmatched',
      },
      kpis: {
        matchRate: 'Reconciliation rate',
        volume: 'Processed volume',
        discrepancy: 'Discrepancies caught',
        hoursSaved: 'Est. hours saved / close',
      },
      table: {
        status: 'Status',
        bank: 'Bank Statement',
        erp: 'ERP Ledger',
        delta: 'Delta',
        confidence: 'Confidence',
        note: 'Diagnosis',
      },
      statusLabels: {
        exact: 'Exact match',
        fuzzy: 'Fuzzy match',
        fee_deduction: 'Hidden bank fee',
        unrecorded_fee: 'Unbooked fee',
        duplicate: 'Duplicate charge',
        unmatched_bank: 'Bank only',
        unmatched_erp: 'Pending bank',
      },
      architectureTitle: 'Production deployment architecture',
      architectureBody:
        'In production, this engine ingests bank feeds (OFX/CSV/API) and ERP ledger exports via SQL or n8n webhooks, resolves deterministic rules first, and routes only ambiguous lines to a schema-validated LLM before flagging treasury exceptions.',
    },
    capex: {
      presetLabel: 'Investment case',
      exportCsv: 'Download projection CSV',
      verdicts: {
        go: 'VIABLE PROJECT — Creates value above cost of capital',
        review: 'TIGHT MARGIN — Reassess cost structure or financing terms',
        nogo: 'NO-GO — Destroys value under current assumptions',
      },
      inputs: {
        initialCapex: 'Initial CapEx (USD)',
        year1Revenue: 'Year 1 Revenue (USD)',
        revenueGrowth: 'Annual Revenue Growth (%)',
        ebitdaMargin: 'EBITDA Margin (%)',
        taxRate: 'Corporate Tax Rate (%)',
        wacc: 'Discount Rate / WACC (%)',
        horizonYears: 'Horizon (years)',
        exitMultiple: 'Exit Multiple (x EBITDA)',
      },
      kpis: {
        npv: 'NPV (VAN)',
        irr: 'IRR (TIR)',
        payback: 'Discounted Payback',
        pi: 'Profitability Index',
      },
      chartTitle: 'Annual & cumulative free cash flow (USD)',
      annualLegend: 'Annual FCF',
      cumulativeLegend: 'Cumulative',
      scenariosTitle: 'Scenario comparison',
      sensitivityTitle: 'NPV Sensitivity Matrix (WACC vs. Revenue Growth)',
      tableTitle: 'Cash flow schedule (USD)',
      tableCols: ['Year', 'Revenue', 'EBITDA', 'Taxes', 'Terminal Val.', 'FCF', 'Present Value'],
      notRecovered: 'Not recovered',
      yearsSuffix: 'yrs',
      architectureTitle: 'Financial methodology',
      architectureBody:
        'Computes unlevered free cash flow discounted at WACC with straight-line depreciation across the project horizon, taxes applied only on positive EBIT, EBITDA-multiple exit value, and hybrid numerical IRR solving.',
    },
    finscan: {
      caseLabel: 'Preloaded financial report',
      rawLabel: 'Raw balance sheet / income statement excerpt (editable)',
      runBtn: 'Parse & audit',
      exportCsv: 'Export ratios CSV',
      copyJson: 'Copy JSON',
      copied: 'Copied',
      tabs: {
        ratios: 'Ratios & risk flags',
        json: 'JSON payload (API)',
      },
      kpis: {
        extracted: 'Fields parsed',
        revenue: 'Revenue',
        ebitda: 'Computed EBITDA',
        netIncome: 'Net Income',
      },
      flagsTitle: 'Automated audit findings',
      ratiosTitle: 'Key financial ratios & benchmarks',
      ratioCols: ['Metric', 'Value', 'Benchmark', 'Status'],
      statusBadges: {
        healthy: 'Healthy',
        watch: 'Watch',
        risk: 'Risk',
        na: 'N/A',
      },
      architectureTitle: 'Production pipeline',
      architectureBody:
        'In a live deployment, a Python backend ingests PDF financial statements, executes OCR and schema-enforced extraction with accounting cross-checks, writes normalized JSON into PostgreSQL/SQL Server, and refreshes executive BI dashboards.',
    },
    capabilities: {
      eyebrow: 'Value Proposition',
      title: 'Where operations, code, and corporate finance intersect',
      items: [
        {
          title: 'Process optimization & automation',
          points: [
            'End-to-end operational discovery across finance, admin, and commercial workflows.',
            'Automated reconciliations, recurring management reporting, and cross-system syncing.',
            'API integrations, webhooks, Python pipelines, and structured-output LLM workflows.',
          ],
        },
        {
          title: 'Financial evaluation & business metrics',
          points: [
            'Investment project modeling: cash flows, NPV, IRR, discounted payback, and sensitivity.',
            'Financial statement interpretation, unit economics, cost structure, and working capital.',
            'Quantifying automation ROI and payback before committing implementation budgets.',
          ],
        },
        {
          title: 'Engineering & analytics stack',
          points: [
            'Core & Data: Python, SQL (MySQL / SQL Server), MongoDB, JavaScript, PHP.',
            'Web & APIs: React, Next.js, Django, HTML/CSS, REST API integration and tooling.',
            'Analytics & Delivery: Advanced Excel modeling, Power BI, Git, and cloud deployment.',
          ],
        },
      ],
    },
    background: {
      eyebrow: 'Track Record',
      title: 'Education and relevant experience',
      timeline: [
        {
          period: 'Present',
          role: 'Functional & Management Analyst (Collaboration)',
          org: 'ConZeta Consultora · Santa Fe',
          detail:
            'Identifying operational bottlenecks across SMEs, coordinating cross-functional improvements, and supporting commercial partnership and process efficiency engagements.',
        },
        {
          period: '2018 – Present',
          role: 'Independent Market Operator & Quantitative Analyst',
          org: 'Proprietary & Private Accounts · Futures, Equities & Derivatives',
          detail:
            'Fundamental and quantitative risk evaluation, derivatives analysis, and custom scripting to simulate strategies and monitor execution metrics.',
        },
        {
          period: '2023 – 2027/28 (Exp.)',
          role: 'B.S. in Finance — 40 of 52 courses completed (77%)',
          org: 'Universidad Siglo 21 · Distributed Modality',
          detail:
            'Completed coursework: Financial Statement Analysis, Intermediate Accounting, M&A & Debt Restructuring, Real Estate Investing, Derivatives, Fixed Income & Equities, Statistics I–II, Financial Programming.',
        },
        {
          period: '2017 – 2023',
          role: 'Technical & Capital Markets Certifications',
          org: 'Matba Rofex (NOR) · UTN-BA · BYMA Educa',
          detail:
            'Matba Rofex New Operators Program (2023), Capital Markets Specialist (UTN-BA, 158 hrs), Corporate Financing (BYMA), Python 3 (UTN-BA), Fluent English & Certified Italian (PLIDA B1).',
        },
      ],
    },
    contact: {
      eyebrow: 'Direct Contact',
      title: 'Available for remote USD roles, consulting projects, and client-facing positions with business travel.',
      subtitle:
        'Based in Santa Fe / Rosario corridor, Argentina. Reach out directly to discuss open roles or process automation engagements.',
      emailBtn: 'Send email',
      copyBtn: 'Copy email',
      copiedBtn: 'Email copied',
      footerNote: 'Technical portfolio of Mateo Manuel Morello · Direct unlisted link',
    },
  },
} as const

export function getCopy(locale: Locale) {
  return copy[locale]
}
