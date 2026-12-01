import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Mesa Financiera | Mateo Morello',
  description:
    'Tres herramientas financieras interactivas para analizar crédito PyME, estructurar financiamiento de proyectos y gestionar tesorería.',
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
  return (
    <main aria-label="Mesa Financiera" style={{ minHeight: '100dvh' }}>
      <iframe
        title="Mesa Financiera — herramientas de análisis financiero"
        src="/mmorello-static/index.html"
        loading="eager"
        style={{ display: 'block', width: '100%', height: '100dvh', border: 0 }}
      />
    </main>
  )
}
