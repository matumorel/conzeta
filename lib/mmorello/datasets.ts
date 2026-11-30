import type { CapexPreset, FinScanCase, ReconcileDataset } from './types'

export const finScanCases: FinScanCase[] = [
  {
    id: 'agroexport',
    company: 'AgroExport Sur S.A.',
    sector: { es: 'Agroindustria & Exportación', en: 'Agribusiness & Grain Export' },
    currency: 'USD',
    period: 'FY 2025 (Audited Summary)',
    rawText: `AGROEXPORT SUR S.A. - RESUMEN ESTADOS CONTABLES FY 2025 (USD)
Ingresos por Ventas: 18,450,000
Costo de Ventas (COGS): 12,915,000
Gastos Operativos (OpEx): 2,210,000
Depreciación y Amortización (D&A): 680,000
Gastos por Intereses: 590,000
Utilidad Neta: 1,420,000

BALANCE GENERAL AL 31/12/2025
Efectivo y Equivalentes: 1,850,000
Cuentas por Cobrar: 3,420,000
Inventarios: 2,980,000
Activo Corriente: 8,250,000
Pasivo Corriente: 4,950,000
Deuda Total: 6,800,000
Patrimonio Neto: 7,900,000`,
  },
  {
    id: 'nordwind',
    company: 'NordWind Renewables SpA',
    sector: { es: 'Energía Renovable & Infraestructura', en: 'Renewable Energy & Infrastructure' },
    currency: 'USD',
    period: 'FY 2025 (Management Report)',
    rawText: `NORDWIND RENEWABLES SPA - INCOME STATEMENT & BALANCE SHEET (USD)
Revenue: 9,600,000
COGS: 4,320,000
OpEx: 1,780,000
D&A: 1,450,000
Interest Expense: 1,320,000
Net Income: 510,000

BALANCE SHEET SNAPSHOT
Cash: 620,000
Receivables: 1,940,000
Inventory: 310,000
Current Assets: 2,870,000
Current Liabilities: 3,420,000
Total Debt: 16,500,000
Equity: 5,200,000`,
  },
  {
    id: 'velologistica',
    company: 'VeloLogística LATAM S.A.',
    sector: { es: 'Logística & Distribución B2B', en: 'B2B Logistics & Fleet Distribution' },
    currency: 'USD',
    period: 'FY 2025 (Q4 Close)',
    rawText: `VELOLOGISTICA LATAM S.A. - CIERRE OPERATIVO ANUAL (USD)
Ingresos: 6,280,000
Costo de Ventas: 4,610,000
Gastos Operativos: 1,240,000
Depreciación: 410,000
Intereses: 285,000
Utilidad Neta: -195,000

SITUACION PATRIMONIAL
Efectivo: 240,000
Cuentas por Cobrar: 1,480,000
Inventarios: 190,000
Activo Corriente: 1,910,000
Pasivo Corriente: 2,380,000
Deuda Total: 4,150,000
Patrimonio Neto: 1,620,000`,
  },
]

export const capexPresets: CapexPreset[] = [
  {
    id: 'solar-santafe',
    name: {
      es: 'Planta Solar Fotovoltaica 5 MW — Santa Fe',
      en: '5 MW Utility Solar PV Plant — Santa Fe',
    },
    industry: { es: 'Energía Renovable / PPA Corporativo', en: 'Renewable Energy / Corporate PPA' },
    summary: {
      es: 'Generación distribuida con contrato PPA privado a 8 años y baja intensidad de OpEx.',
      en: 'Distributed solar generation backed by an 8-year private corporate PPA with low OpEx.',
    },
    inputs: {
      initialCapex: 3800000,
      year1Revenue: 1120000,
      revenueGrowth: 3.5,
      ebitdaMargin: 76,
      taxRate: 30,
      wacc: 11.5,
      horizonYears: 8,
      exitMultiple: 4.5,
    },
  },
  {
    id: 'agro-rosario',
    name: {
      es: 'Planta de Acopio y Acondicionamiento — Rosario',
      en: 'Grain Storage & Conditioning Hub — Rosario',
    },
    industry: { es: 'Agroindustria & Logística Portuaria', en: 'Agribusiness & Port Logistics' },
    summary: {
      es: 'Infraestructura de secado, clasificación y acopio para exportadores del corredor Up-River.',
      en: 'Drying, grading, and storage hub serving Up-River grain exporters.',
    },
    inputs: {
      initialCapex: 2450000,
      year1Revenue: 1380000,
      revenueGrowth: 6.5,
      ebitdaMargin: 44,
      taxRate: 30,
      wacc: 13.0,
      horizonYears: 7,
      exitMultiple: 4.0,
    },
  },
  {
    id: 'b2b-automation',
    name: {
      es: 'Transformación y Automatización Back-Office B2B',
      en: 'B2B Back-Office AI & Automation Rollout',
    },
    industry: { es: 'Servicios Corporativos / SaaS Interno', en: 'Enterprise Operations / Internal AI' },
    summary: {
      es: 'Implementación de pipelines de datos, conciliación automática y reporting para grupo empresario.',
      en: 'Deployment of automated data pipelines, reconciliation, and executive BI across business units.',
    },
    inputs: {
      initialCapex: 185000,
      year1Revenue: 145000,
      revenueGrowth: 12.0,
      ebitdaMargin: 68,
      taxRate: 25,
      wacc: 14.0,
      horizonYears: 5,
      exitMultiple: 2.0,
    },
  },
]

export const reconcileDatasets: ReconcileDataset[] = [
  {
    id: 'comex-marzo',
    name: {
      es: 'Tesorería & Comercio Exterior — Marzo',
      en: 'Treasury & Trade Ops — March Close',
    },
    period: { es: '01 Mar – 31 Mar', en: 'Mar 01 – Mar 31' },
    currency: 'USD',
    bankEntries: [
      { id: 'BNK-101', date: '2026-03-03', description: 'WIRE IN ACEROS DEL PARANA SA', reference: 'INV-8841', amount: 24500.0 },
      { id: 'BNK-102', date: '2026-03-06', description: 'TRF PROV LOGISTICA FLUVIAL SRL', reference: 'OP-402', amount: -8750.0 },
      { id: 'BNK-103', date: '2026-03-09', description: 'SWIFT CREDIT GRANOS DEL LITORAL', reference: 'SWF-9910', amount: 14685.0 },
      { id: 'BNK-104', date: '2026-03-11', description: 'DEBITO COMISION SWIFT Y MANTENIMIENTO', reference: 'FEE-0311', amount: -145.5 },
      { id: 'BNK-105', date: '2026-03-14', description: 'PAGO SERVICIOS NUBE AWS EMCS', reference: 'AWS-0326', amount: -1290.0 },
      { id: 'BNK-106', date: '2026-03-15', description: 'PAGO SERVICIOS NUBE AWS EMCS', reference: 'AWS-0326B', amount: -1290.0 },
      { id: 'BNK-107', date: '2026-03-19', description: 'TRANSF RECIBIDA MOLINOS SUR SA', reference: 'TRF-7721', amount: 19200.0 },
      { id: 'BNK-108', date: '2026-03-22', description: 'RETENCION IIBB SIRCREB BANCARIO', reference: 'TAX-0322', amount: -412.8 },
      { id: 'BNK-109', date: '2026-03-25', description: 'TRF PROV DESPACHANTE ADUANA ROSARIO', reference: 'OP-418', amount: -3480.0 },
      { id: 'BNK-110', date: '2026-03-29', description: 'DEPOSITO SIN IDENTIFICAR SUC 014', reference: 'DEP-014', amount: 2150.0 },
    ],
    erpEntries: [
      { id: 'ERP-501', date: '2026-03-03', counterparty: 'Aceros del Paraná S.A.', invoiceRef: 'INV-8841', amount: 24500.0 },
      { id: 'ERP-502', date: '2026-03-05', counterparty: 'Logística Fluvial S.R.L.', invoiceRef: 'OP-402', amount: -8750.0 },
      { id: 'ERP-503', date: '2026-03-07', counterparty: 'Granos del Litoral Export', invoiceRef: 'INV-8852', amount: 15000.0 },
      { id: 'ERP-504', date: '2026-03-14', counterparty: 'AWS Cloud Infrastructure', invoiceRef: 'AWS-0326', amount: -1290.0 },
      { id: 'ERP-505', date: '2026-03-17', counterparty: 'Molinos del Sur S.A.', invoiceRef: 'INV-8860', amount: 19200.0 },
      { id: 'ERP-506', date: '2026-03-25', counterparty: 'Despachante Aduana Rosario', invoiceRef: 'OP-418', amount: -3480.0 },
      { id: 'ERP-507', date: '2026-03-30', counterparty: 'Terminal Puerto San Lorenzo', invoiceRef: 'INV-8894', amount: 11400.0 },
    ],
  },
  {
    id: 'saas-abril',
    name: {
      es: 'Cobranzas B2B & Proveedores — Abril',
      en: 'B2B Collections & AP — April Close',
    },
    period: { es: '01 Abr – 30 Abr', en: 'Apr 01 – Apr 30' },
    currency: 'USD',
    bankEntries: [
      { id: 'BNK-201', date: '2026-04-02', description: 'ACH CREDIT NORTHSTAR RETAIL INC', reference: 'INV-2091', amount: 12500.0 },
      { id: 'BNK-202', date: '2026-04-05', description: 'STRIPE PAYOUT BATCH 0405', reference: 'STR-405', amount: 8820.0 },
      { id: 'BNK-203', date: '2026-04-08', description: 'WIRE OUT DATAHOSTING EU GMBH', reference: 'AP-910', amount: -4200.0 },
      { id: 'BNK-204', date: '2026-04-09', description: 'WIRE OUT DATAHOSTING EU GMBH', reference: 'AP-910-DUP', amount: -4200.0 },
      { id: 'BNK-205', date: '2026-04-12', description: 'BANK WIRE FEE INTERNATIONAL', reference: 'FEE-0412', amount: -65.0 },
      { id: 'BNK-206', date: '2026-04-16', description: 'ACH IN HORIZON FINTECH CORP', reference: 'ACH-7712', amount: 16400.0 },
      { id: 'BNK-207', date: '2026-04-21', description: 'PAYROLL CONTRACTOR TRANSFER', reference: 'PR-0421', amount: -6800.0 },
      { id: 'BNK-208', date: '2026-04-26', description: 'UNALLOCATED WIRE REF 90211', reference: 'WIRE-902', amount: 3100.0 },
    ],
    erpEntries: [
      { id: 'ERP-601', date: '2026-04-02', counterparty: 'Northstar Retail Inc.', invoiceRef: 'INV-2091', amount: 12500.0 },
      { id: 'ERP-602', date: '2026-04-04', counterparty: 'Stripe Merchant Settlement', invoiceRef: 'STR-BATCH-1', amount: 9000.0 },
      { id: 'ERP-603', date: '2026-04-08', counterparty: 'DataHosting EU GmbH', invoiceRef: 'AP-910', amount: -4200.0 },
      { id: 'ERP-604', date: '2026-04-14', counterparty: 'Horizon Fintech Corp', invoiceRef: 'INV-2104', amount: 16400.0 },
      { id: 'ERP-605', date: '2026-04-21', counterparty: 'Payroll Contractors April', invoiceRef: 'PR-0421', amount: -6800.0 },
      { id: 'ERP-606', date: '2026-04-28', counterparty: 'Apex Logistics Partners', invoiceRef: 'INV-2119', amount: 7950.0 },
    ],
  },
]
