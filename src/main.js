import './style.css'

const sections = {
  1: { name: 'Business Class', short: 'Business', start: 1, price: 480, free: 35, locator: '4%', width: '25%' },
  2: { name: 'Premium', short: 'Premium', start: 9, price: 260, free: 44, locator: '34%', width: '29%' },
  3: { name: 'Economy', short: 'Economy', start: 17, price: 140, free: 39, locator: '67%', width: '29%' },
}

const occupied = new Set(['1B','4B','6A','7C','9F','10C','10D','11A','12E','12F','13B','13C','15D','15E','15F','16A','16B'])
const isMobile = window.matchMedia('(max-width: 700px)').matches
let activeSection = isMobile ? 2 : 1
let selected = isMobile ? ['9A','9B','9C','9D'] : ['1A','2A','3A','4A']
let displayedTotal = selected.length * sections[activeSection].price
let animationFrame
let lastAnimatedSeat = null

const app = document.querySelector('#app')
app.innerHTML = `
  <section class="app-shell">
    <header class="desktop-only flex items-start justify-between">
      <div><h1 class="text-[32px] font-bold tracking-[-.04em]">Choose Seats</h1><p class="microcopy mt-2">BOG → MDE · A320NEO · 12 SEP</p></div>
      <div class="flex items-center gap-4">
        <span class="flex items-center gap-2 rounded-full border border-zinc-200 px-3 py-2 text-[11px] text-zinc-600"><i class="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_4px_#dff8ea]"></i>Check-in abierto</span>
        <span class="relative grid h-10 w-10 place-items-center rounded-full bg-[#eccda7] text-xs">JR<i class="absolute -bottom-0.5 -right-0.5 h-[18px] w-[18px] rounded-full border-2 border-white bg-zinc-950"></i></span>
      </div>
    </header>
    <header class="mobile-header mobile-only">
      <button class="icon-button" aria-label="Volver">←</button>
      <div class="mobile-title"><h1>Choose Seats</h1><p class="microcopy mt-1 text-[7px]">BOG → MDE · 12 SEP</p></div>
      <span class="avatar">JR</span>
    </header>

    <div class="plane-stage" aria-label="Mapa de las secciones del avión">
      <div class="desktop-only absolute left-5 top-[68px] flex flex-col gap-3">
        <button class="icon-button" aria-label="Vista superior"><span class="h-4 w-4 rotate-45 border border-zinc-900"></span></button>
        <button class="icon-button" aria-label="Vista de cabina"><span class="h-3 w-4 rounded-t-full bg-zinc-950"></span></button>
      </div>
      <div class="plane"><div class="wing"></div><div class="plane-fins desktop-only"><i class="fin-main-top"></i><i class="fin-main-bottom"></i><i class="fin-tail-top"></i><i class="fin-tail-bottom"></i></div><div class="fuselage"></div><div class="nose-detail"></div><div id="locator" class="locator" data-label="Premium"><span class="locator-window"><i class="locator-light"></i></span></div><button class="plane-section-button section-1" type="button" data-plane-section="1" aria-label="Ir a la sección 1, Business Class"></button><button class="plane-section-button section-2" type="button" data-plane-section="2" aria-label="Ir a la sección 2, Premium"></button><button class="plane-section-button section-3" type="button" data-plane-section="3" aria-label="Ir a la sección 3, Economy"></button></div>
    </div>

    <div class="sections-row mt-6 flex items-center justify-between gap-5">
      <div class="desktop-only microcopy">Sections</div>
      <div id="sectionTabs" class="section-tabs" role="tablist" aria-label="Secciones del avión"></div>
      <div class="desktop-only ml-auto flex items-center gap-6 text-[10px] text-zinc-500">
        <span class="flex items-center gap-2"><i class="h-2 w-2 rounded-sm bg-[#d8d8de]"></i>Disponible</span>
        <span class="flex items-center gap-2"><i class="h-2 w-2 rounded-sm bg-[#bfc0c7]"></i>Ocupado</span>
        <span class="flex items-center gap-2"><i class="h-2 w-2 rounded-sm bg-violet"></i>Tu selección</span>
      </div>
    </div>

    <div class="booking-layout">
      <aside class="render-card desktop-only">
        <div class="flex justify-between"><span class="dot-icon">${'<i></i>'.repeat(9)}</span><span class="arrow-out">↗</span></div>
        <div class="mt-auto"><h2 class="text-[17px] font-semibold">3D Rendering</h2><p class="mt-2 text-[11px] leading-[1.65] text-zinc-400">Recorre la cabina de tu avión con visualización 3D y siente lo que te espera a bordo.</p></div>
      </aside>
      <section class="seat-card" aria-labelledby="seatMapTitle">
        <div class="seat-card-head"><h2 id="seatMapTitle" class="text-sm font-semibold"></h2><p id="availability" class="available-copy"></p></div>
        <div id="desktopMap" class="desktop-seat-map desktop-only"></div>
        <div class="aisle-edge right desktop-only"></div>
        <div id="mobileMap" class="mobile-only flex-col"></div>
        <div id="checkout" class="checkout-bar">
          <div id="chips" class="seat-chips" aria-live="polite"></div>
          <div class="total-block"><span class="microcopy text-[7px]">Total</span><strong id="total" class="total-number">$0</strong></div>
          <button id="confirm" class="confirm-button" type="button">Confirmar (0)</button>
        </div>
      </section>
    </div>
  </section>
  <div id="toast" class="toast" role="status" aria-live="polite">¡Asientos reservados!</div>
`

function seatIds(section) {
  const { start } = sections[section]
  return Array.from({ length: 8 }, (_, i) => start + i).flatMap(number => 'ABCDEF'.split('').map(letter => `${number}${letter}`))
}

function makeSeat(id) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = `seat${occupied.has(id) ? ' occupied' : ''}${selected.includes(id) ? ' selected' : ''}`
  if (lastAnimatedSeat === id) button.classList.add('just-selected')
  button.dataset.seat = id
  if (selected.includes(id)) button.dataset.order = String(selected.indexOf(id) + 1)
  button.setAttribute('aria-label', `Asiento ${id}${occupied.has(id) ? ', ocupado' : ''}`)
  button.setAttribute('aria-pressed', selected.includes(id).toString())
  button.disabled = occupied.has(id)
  button.addEventListener('click', () => toggleSeat(id))
  return button
}

function renderTabs() {
  const tabs = document.querySelector('#sectionTabs')
  tabs.innerHTML = ''
  Object.keys(sections).forEach(key => {
    const button = document.createElement('button')
    button.className = 'section-tab'
    button.type = 'button'
    button.role = 'tab'
    button.textContent = key
    button.setAttribute('aria-selected', (Number(key) === activeSection).toString())
    button.setAttribute('aria-label', `Sección ${key}: ${sections[key].name}`)
    button.addEventListener('click', () => changeSection(Number(key)))
    tabs.append(button)
  })
}

function renderDesktopMap() {
  const map = document.querySelector('#desktopMap')
  map.innerHTML = '<span class="aisle-edge left"></span><span></span>'
  const data = sections[activeSection]
  for (let n = data.start; n < data.start + 8; n++) map.insertAdjacentHTML('beforeend', `<span class="axis-label">${n}</span>`)
  ;['A','B','C'].forEach(letter => {
    map.insertAdjacentHTML('beforeend', `<span class="axis-label">${letter}</span>`)
    for (let n = data.start; n < data.start + 8; n++) map.append(makeSeat(`${n}${letter}`))
  })
  map.insertAdjacentHTML('beforeend', '<span></span>'.repeat(9))
  ;['D','E','F'].forEach(letter => {
    map.insertAdjacentHTML('beforeend', `<span class="axis-label">${letter}</span>`)
    for (let n = data.start; n < data.start + 8; n++) map.append(makeSeat(`${n}${letter}`))
  })
}

function renderMobileMap() {
  const map = document.querySelector('#mobileMap')
  const data = sections[activeSection]
  map.innerHTML = `<div class="mobile-labels"><span>A</span><span>B</span><span>C</span><span></span><span>D</span><span>E</span><span>F</span></div>`
  const grid = document.createElement('div')
  grid.className = 'mobile-seat-map'
  for (let n = data.start; n < data.start + 8; n++) {
    'ABC'.split('').forEach(letter => grid.append(makeSeat(`${n}${letter}`)))
    grid.insertAdjacentHTML('beforeend', `<span class="row-number">${n}</span>`)
    'DEF'.split('').forEach(letter => grid.append(makeSeat(`${n}${letter}`)))
  }
  map.append(grid)
}

function renderCheckout(animate = true, fromTotal = displayedTotal) {
  const chips = document.querySelector('#chips')
  chips.innerHTML = selected.length ? '' : '<span class="text-[11px] text-zinc-400">Selecciona hasta 4 asientos</span>'
  selected.forEach(id => {
    const chip = document.createElement('span')
    chip.className = 'chip'
    chip.innerHTML = `${id}<button type="button" aria-label="Quitar asiento ${id}">×</button>`
    chip.querySelector('button').addEventListener('click', () => toggleSeat(id))
    chips.append(chip)
  })
  const target = selected.reduce((sum, id) => sum + sections[Math.floor((parseInt(id) - 1) / 8) + 1].price, 0)
  document.querySelector('#confirm').textContent = `Confirmar (${selected.length})`
  document.querySelector('#confirm').disabled = selected.length === 0
  if (animate) animateTotal(fromTotal, target)
  else setTotal(target)
}

function setTotal(value) {
  displayedTotal = value
  document.querySelector('#total').textContent = `$${Math.round(value).toLocaleString('en-US')}`
}

function animateTotal(from, to) {
  cancelAnimationFrame(animationFrame)
  const output = document.querySelector('#total')
  const started = performance.now()
  const duration = 520
  output.classList.remove('bump')
  void output.offsetWidth
  output.classList.add('bump')
  const tick = now => {
    const progress = Math.min((now - started) / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    setTotal(from + (to - from) * eased)
    if (progress < 1) animationFrame = requestAnimationFrame(tick)
  }
  animationFrame = requestAnimationFrame(tick)
}

function toggleSeat(id) {
  const before = selected.reduce((sum, seat) => sum + sections[Math.floor((parseInt(seat) - 1) / 8) + 1].price, 0)
  if (selected.includes(id)) {
    selected = selected.filter(seat => seat !== id)
    lastAnimatedSeat = null
  } else {
    selected = [...(selected.length === 4 ? selected.slice(1) : selected), id]
    lastAnimatedSeat = id
    setTimeout(() => { if (lastAnimatedSeat === id) lastAnimatedSeat = null }, 700)
  }
  renderMaps()
  renderCheckout(true, before)
}

function changeSection(section) {
  if (section === activeSection) return
  activeSection = section
  const data = sections[section]
  const locator = document.querySelector('#locator')
  locator.style.left = data.locator
  locator.style.width = data.width
  locator.dataset.label = data.short
  locator.classList.remove('is-moving')
  void locator.offsetWidth
  locator.classList.add('is-moving')
  renderTabs()
  renderMaps()
}

function renderMaps() {
  const data = sections[activeSection]
  document.querySelector('#seatMapTitle').textContent = `Section ${activeSection} (${data.name})`
  document.querySelector('#availability').textContent = `${data.free} libres · $${data.price} / asiento`
  renderDesktopMap()
  renderMobileMap()
}

document.querySelector('#confirm').addEventListener('click', () => {
  const toast = document.querySelector('#toast')
  toast.textContent = `¡${selected.length} asiento${selected.length === 1 ? '' : 's'} reservado${selected.length === 1 ? '' : 's'}!`
  toast.classList.add('show')
  setTimeout(() => toast.classList.remove('show'), 2400)
})

document.querySelectorAll('[data-plane-section]').forEach(button => {
  button.addEventListener('click', () => changeSection(Number(button.dataset.planeSection)))
})

renderTabs()
renderMaps()
renderCheckout(false)
const initialLocator = document.querySelector('#locator')
initialLocator.style.left = sections[activeSection].locator
initialLocator.style.width = sections[activeSection].width
initialLocator.dataset.label = sections[activeSection].short
