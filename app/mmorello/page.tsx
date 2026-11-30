import type { Metadata } from 'next'
import { PortfolioShell } from '@/components/mmorello/PortfolioShell'

export const metadata: Metadata = {
  title: 'Mateo Morello | Process Automation, Applied AI & Financial Analysis',
  description:
    'Interactive portfolio featuring live prototypes in bank-to-ERP reconciliation, CapEx investment valuation (DCF/IRR), and automated financial statement auditing.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
}

export default function MateoMorelloPortfolioPage() {
  return <PortfolioShell />
}
