'use strict'

const one = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

function navigation() {
  const nav = one('#nav')
  const toggle = one('#toggle')
  const langs = one('#langs')
  const locale = one('[aria-controls="langs"]')
  function menu(open) {
    nav.classList.toggle('open', open)
    toggle.setAttribute('aria-expanded', open)
  }
  function languages(open) {
    langs.hidden = !open
    locale.setAttribute('aria-expanded', open)
  }
  toggle.addEventListener('click', () => {
    languages(false)
    menu(!nav.classList.contains('open'))
    if (nav.classList.contains('open')) nav.querySelector('a')?.focus({preventScroll:true})
  })
  locale.addEventListener('click', () => {
    menu(false)
    languages(langs.hidden)
  })
  document.addEventListener('click', e => {
    if (!e.target.closest('#toggle')) menu(false)
    if (!e.target.closest('[aria-controls="langs"]')) languages(false)
  })
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.locale')) languages(false)
    if (!e.target.closest('#nav, #toggle')) menu(false)
  })
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return
    if (!langs.hidden) {
      languages(false)
      locale.focus()
    } else if (nav.classList.contains('open')) {
      menu(false)
      toggle.focus()
    }
  })
}

function showcase() {
  const slides = all('.slide')
  const viewport = one('.slides')
  let index = 0
  function advance(direction) {
    index = (index + direction + slides.length) % slides.length
    slides.forEach((slide, i) => { slide.hidden = i !== index })
  }
  all('.showcase [data-move]').forEach(button => {
    button.addEventListener('click', () => advance(Number(button.dataset.move)))
  })
  let start = null
  viewport.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null
  }, {passive:true})
  viewport.addEventListener('touchcancel', () => { start = null })
  viewport.addEventListener('touchend', e => {
    if (!start) return
    const dx = e.changedTouches[0].clientX - start.clientX
    const dy = e.changedTouches[0].clientY - start.clientY
    start = null
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (e.cancelable) e.preventDefault()
      advance(dx < 0 ? 1 : -1)
    }
  }, {passive:false})
}

function portfolio() {
  const filters = all('[data-filter]')
  const search = one('#search')
  const total = one('#total')
  const reset = one('#reset')
  const empty = one('.empty')
  const en = document.documentElement.lang === 'en'
  const normalize = str => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const cards = all('#galeria [data-kind]').map(card=>({
    card,
    href:card.getAttribute('href'),
    terms:normalize(card.dataset.terms+' '+card.textContent)
  }))
  const alternate = one('#langs a:not([aria-current])')
  const localized = alternate.getAttribute('href')
  const params = new URLSearchParams(location.search)
  const type = params.get('tipo')
  let kind = filters.some(button => button.dataset.filter === type) ? type : 'all'
  search.value = (params.get('q')||'').slice(0,75)
  function display(remember=true) {
    const terms = normalize(search.value.trim()).split(/\s+/).filter(Boolean)
    const query = new URLSearchParams()
    if(kind !== 'all') query.set('tipo',kind)
    if(terms.length) query.set('q',search.value.trim())
    const suffix = query.size ? '?'+query : ''
    filters.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === kind))
    let count = 0
    cards.forEach(({card,terms:source,href}) => {
      card.hidden = (kind !== 'all' && kind !== card.dataset.kind) || !terms.every(term => source.includes(term))
      card.setAttribute('href',href+suffix)
      if(!card.hidden) count++
    })
    total.textContent = en ? count+' of '+cards.length+' projects' : count+' de '+cards.length+' proyectos'
    reset.hidden = !suffix
    empty.hidden = count>0
    alternate.setAttribute('href',localized+suffix)
    // Some browsers prevent query-string changes on local files.
    if(remember) {
      try { history.replaceState(null,'',location.pathname+suffix) } catch {}
    }
  }
  filters.forEach(b=>b.addEventListener('click',()=>{kind=b.dataset.filter;display()}))
  search.addEventListener('input',()=>display())
  reset.addEventListener('click',()=>{
    search.value=''
    kind='all'
    display()
    search.focus({preventScroll:true})
  })
  display(false)
  if(/^#item-C?\d{3}$/.test(location.hash)){
    const card = document.getElementById(location.hash.slice(1))
    if(card && !card.hidden) card.focus({preventScroll:true})
  }
}
function backToGallery() {
  const back = one('#returnGallery')
  const url = new URL(back.href)
  const params = new URLSearchParams(location.search)
  for (const key of ['tipo','q']) {
    if(params.has(key)) url.searchParams.set(key,params.get(key).slice(0,75))
  }
  back.href=url.href
  const alt=one('#langs a:not([aria-current])')
  if(url.search) alt.href+=url.search
}
function testimonials() {
  const quotes = one('.quotes')
  const cards = all('.quotes .bubble')
  if (cards.length < 2) return
  all('#resenas [data-move]').forEach(button => {
    button.addEventListener('click', () => {
      const direction = Number(button.dataset.move)
      const width = cards[1].offsetLeft - cards[0].offsetLeft
      const limit = quotes.scrollWidth - quotes.clientWidth
      const current = quotes.scrollLeft
      let left = current + width * direction
      if (direction > 0 && current >= limit - 2) left = 0
      if (direction < 0 && current <= 2) left = limit
      quotes.scrollTo({left, behavior:reducedMotion.matches ? 'instant' : 'smooth'})
    })
  })
}

function inquiry() {
  const form = one('#brief')
  const topic = one('#topic')
  const message = one('#message')
  const feedback = form.querySelector('.feedback')
  const manual = one('#manual')
  const en = document.documentElement.lang === 'en'
  const params = new URLSearchParams(location.search)
  const service = params.get('servicio')
  if ([...topic.options].some(option => option.value === service)) topic.value = service

  const reference=JSON.parse(form.dataset.cases).find(([kind,name])=>
    kind===service && name===params.get('caso'))
  const referenceText=reference ? form.dataset.ref + ': ' + reference[1] : ''
  const referenceLabel = document.createElement('small')
  referenceLabel.textContent = referenceText
  referenceLabel.hidden = !reference
  topic.after(referenceLabel)

  form.addEventListener('input', () => {
    feedback.textContent = ''
    referenceLabel.hidden = !reference || topic.value !== service
    message.setCustomValidity('')
    manual.hidden = true
  })
  form.addEventListener('submit', async e => {
    e.preventDefault()
    const body = message.value.trim()
    if (!body) {
      message.setCustomValidity(en ? 'A project description is required.' : 'Falta la descripción del proyecto.')
      message.reportValidity()
      return
    }
    const choice = topic.selectedOptions[0].textContent
    const formatted = choice.startsWith('CFD') ? choice : choice[0].toLowerCase() + choice.slice(1)
    const lines = [form.dataset.intro + ' ' + formatted + '.']
    if (!referenceLabel.hidden) lines.push(referenceText)
    lines.push(body)
    manual.value = lines.join('\n\n')
    let copied = false
    try {
      await navigator.clipboard.writeText(manual.value)
      copied = true
    } catch {
      // Local files or embedded browsers may expose only selection-based copy.
      manual.hidden = false
      manual.focus({preventScroll:true})
      manual.select()
      try { copied = document.execCommand('copy') } catch { /* Leave the selection visible. */ }
      if (copied) form.querySelector('button').focus({preventScroll:true})
    }
    manual.hidden = copied
    feedback.textContent = copied ? form.dataset.copied : form.dataset.manual
  })
}

function projectViewer() {
  const switches = all('[data-layer]')
  switches.forEach(button => button.addEventListener('click', () => {
    switches.forEach(item => {
      item.setAttribute('aria-pressed', item === button)
      document.getElementById(item.dataset.layer).hidden = item !== button
    })
  }))
  const dialog = one('#zoom')
  const viewport = dialog.querySelector('div')
  all('.art').forEach(button => button.addEventListener('click', () => {
    const img = button.querySelector('img').cloneNode(false)
    img.loading = 'eager'
    viewport.replaceChildren(img)
    dialog.setAttribute('aria-label', img.alt)
    dialog.showModal()
    viewport.scrollTo(0,0)
    img.addEventListener('click', e => {
      const x = e.offsetX / img.clientWidth
      const y = e.offsetY / img.clientHeight
      if (img.classList.toggle('magnified')) {
        viewport.scrollTo(x * img.clientWidth - viewport.clientWidth/2,
                          y * img.clientHeight - viewport.clientHeight/2)
      } else viewport.scrollTo(0,0)
    })
  }))
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target === viewport || e.target.closest('button')) dialog.close()
  })
  dialog.addEventListener('close', () => viewport.replaceChildren())
}

navigation()
if (one('.showcase')) showcase()
if (one('#galeria')) portfolio()
if (one('#returnGallery')) backToGallery()
if (one('.quotes')) testimonials()
if (one('#brief')) inquiry()
if (one('#zoom')) projectViewer()
