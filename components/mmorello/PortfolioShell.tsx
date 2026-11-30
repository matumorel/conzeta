'use client'

import { useState } from 'react'
import {
  ArrowRight,
  Check,
  Copy,
  FileSearch,
  GitCompare,
  Globe,
  Mail,
  MapPin,
  TrendingUp,
} from 'lucide-react'
import { getCopy } from '@/lib/mmorello/i18n'
import type { DemoId, Locale } from '@/lib/mmorello/types'
import { CapexEvaluatorDemo } from './CapexEvaluatorDemo'
import { FinScanDemo } from './FinScanDemo'
import { ReconcileDemo } from './ReconcileDemo'
import styles from './portfolio.module.css'

const CONTACT_EMAIL = 'matumorello@gmail.com'

export function PortfolioShell() {
  const [locale, setLocale] = useState<Locale>('es')
  const [activeDemo, setActiveDemo] = useState<DemoId>('reconcile')
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false)

  const t = getCopy(locale)

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopiedEmail(true)
      setTimeout(() => setCopiedEmail(false), 1800)
    } catch {
      setCopiedEmail(false)
    }
  }

  return (
    <div className={styles.root}>
      <header className={styles.topbar}>
        <div className={styles.container}>
          <div className={styles.topbarInner}>
            <a href="#top" className={styles.brand}>
              <span className={styles.brandMark}>MM</span>
              <span className={styles.brandText}>Mateo Morello</span>
            </a>

            <nav className={styles.nav} aria-label="Portfolio sections">
              <a href="#demos">{t.nav.demos}</a>
              <a href="#capabilities">{t.nav.capabilities}</a>
              <a href="#background">{t.nav.background}</a>
              <a href="#contact">{t.nav.contact}</a>
            </nav>

            <div className={styles.langToggle} role="group" aria-label="Language switch">
              <Globe size={14} className={styles.langIcon} />
              <button
                type="button"
                onClick={() => setLocale('es')}
                className={locale === 'es' ? styles.langActive : undefined}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={locale === 'en' ? styles.langActive : undefined}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      <main id="top">
        <section className={styles.hero}>
          <div className={styles.container}>
            <p className={styles.eyebrow}>
              <MapPin size={14} />
              <span>{t.hero.eyebrow}</span>
            </p>
            <h1 className={styles.heroTitle}>{t.hero.title}</h1>
            <p className={styles.heroSubtitle}>{t.hero.subtitle}</p>

            <div className={styles.heroActions}>
              <a href="#demos" className={styles.primaryBtn}>
                <span>{t.hero.ctaPrimary}</span>
                <ArrowRight size={16} />
              </a>
              <a href={`mailto:${CONTACT_EMAIL}`} className={styles.secondaryBtn}>
                <Mail size={16} />
                <span>{t.hero.ctaSecondary}</span>
              </a>
            </div>

            <div className={styles.heroMetrics}>
              {t.hero.metrics.map((metric) => (
                <div key={metric.value} className={styles.heroMetricCard}>
                  <strong>{metric.value}</strong>
                  <span>{metric.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="demos" className={styles.section}>
          <div className={styles.container}>
            <div className={styles.sectionHead}>
              <span className={styles.sectionEyebrow}>{t.demos.eyebrow}</span>
              <h2>{t.demos.title}</h2>
              <p>{t.demos.subtitle}</p>
            </div>

            <div className={styles.demoTabs} role="tablist" aria-label={t.demos.title}>
              <button
                type="button"
                role="tab"
                aria-selected={activeDemo === 'reconcile'}
                onClick={() => setActiveDemo('reconcile')}
                className={`${styles.demoTab} ${activeDemo === 'reconcile' ? styles.demoTabActive : ''}`}
              >
                <div className={styles.demoTabTop}>
                  <GitCompare size={17} />
                  <span className={styles.demoTabTag}>{t.demos.tabs.reconcile.tag}</span>
                </div>
                <strong>{t.demos.tabs.reconcile.title}</strong>
                <span>{t.demos.tabs.reconcile.short}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeDemo === 'capex'}
                onClick={() => setActiveDemo('capex')}
                className={`${styles.demoTab} ${activeDemo === 'capex' ? styles.demoTabActive : ''}`}
              >
                <div className={styles.demoTabTop}>
                  <TrendingUp size={17} />
                  <span className={styles.demoTabTag}>{t.demos.tabs.capex.tag}</span>
                </div>
                <strong>{t.demos.tabs.capex.title}</strong>
                <span>{t.demos.tabs.capex.short}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeDemo === 'finscan'}
                onClick={() => setActiveDemo('finscan')}
                className={`${styles.demoTab} ${activeDemo === 'finscan' ? styles.demoTabActive : ''}`}
              >
                <div className={styles.demoTabTop}>
                  <FileSearch size={17} />
                  <span className={styles.demoTabTag}>{t.demos.tabs.finscan.tag}</span>
                </div>
                <strong>{t.demos.tabs.finscan.title}</strong>
                <span>{t.demos.tabs.finscan.short}</span>
              </button>
            </div>

            {activeDemo === 'reconcile' && <ReconcileDemo locale={locale} />}
            {activeDemo === 'capex' && <CapexEvaluatorDemo locale={locale} />}
            {activeDemo === 'finscan' && <FinScanDemo locale={locale} />}
          </div>
        </section>

        <section id="capabilities" className={`${styles.section} ${styles.sectionAlt}`}>
          <div className={styles.container}>
            <div className={styles.sectionHead}>
              <span className={styles.sectionEyebrow}>{t.capabilities.eyebrow}</span>
              <h2>{t.capabilities.title}</h2>
            </div>

            <div className={styles.capGrid}>
              {t.capabilities.items.map((item) => (
                <article key={item.title} className={styles.capCard}>
                  <h3>{item.title}</h3>
                  <ul>
                    {item.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="background" className={styles.section}>
          <div className={styles.container}>
            <div className={styles.sectionHead}>
              <span className={styles.sectionEyebrow}>{t.background.eyebrow}</span>
              <h2>{t.background.title}</h2>
            </div>

            <div className={styles.timeline}>
              {t.background.timeline.map((row) => (
                <div key={`${row.period}-${row.role}`} className={styles.timelineItem}>
                  <div className={styles.timelinePeriod}>{row.period}</div>
                  <div className={styles.timelineBody}>
                    <h3>{row.role}</h3>
                    <p className={styles.timelineOrg}>{row.org}</p>
                    <p className={styles.timelineDetail}>{row.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className={`${styles.section} ${styles.contactSection}`}>
          <div className={styles.container}>
            <div className={styles.contactCard}>
              <span className={styles.sectionEyebrow}>{t.contact.eyebrow}</span>
              <h2>{t.contact.title}</h2>
              <p>{t.contact.subtitle}</p>
              <div className={styles.contactActions}>
                <a href={`mailto:${CONTACT_EMAIL}`} className={styles.primaryBtn}>
                  <Mail size={16} />
                  <span>{t.contact.emailBtn}</span>
                </a>
                <button type="button" onClick={handleCopyEmail} className={styles.secondaryBtn}>
                  {copiedEmail ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copiedEmail ? t.contact.copiedBtn : `${t.contact.copyBtn}: ${CONTACT_EMAIL}`}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <p>{t.contact.footerNote}</p>
        </div>
      </footer>
    </div>
  )
}
