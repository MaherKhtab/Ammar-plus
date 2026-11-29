/* Ammar Plus · the live site. An isometric architect's model of the platform. No library: SVG, CSS, Web Animations. */
(() => {
  const D = window.AMMAR
  const NS = 'http://www.w3.org/2000/svg'
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const fmt = new Intl.NumberFormat('en-US')
  const money = (v) => (v >= 1e6 ? (v / 1e6).toFixed(1) + ' م ر.س' : Math.round(v / 1e3) + ' ألف ر.س')

  /* ---------------- Isometric projection ----------------
     Site units: x and y on the ground (0 to 10), z up. One floor = 0.42 units. */
  const T = 34, K = 0.8660254, FH = 0.42
  const iso = (x, y, z = 0) => [(x - y) * T * K, (x + y) * T * 0.5 - z * T]
  const pts = (...p) => p.map((q) => iso(...q).map((v) => v.toFixed(1)).join(',')).join(' ')
  const el = (name, attrs = {}, parent) => {
    const n = document.createElementNS(NS, name)
    for (const k in attrs) n.setAttribute(k, attrs[k])
    if (parent) parent.appendChild(n)
    return n
  }
  // the three faces a viewer sees: the one facing +y (left), +x (right) and the top
  const box = (g, x, y, z, w, d, h, cls) => {
    const t = z + h
    el('polygon', { class: cls + ' l', points: pts([x, y + d, z], [x + w, y + d, z], [x + w, y + d, t], [x, y + d, t]) }, g)
    el('polygon', { class: cls + ' r', points: pts([x + w, y, z], [x + w, y + d, z], [x + w, y + d, t], [x + w, y, t]) }, g)
    el('polygon', { class: cls + ' t', points: pts([x, y, t], [x + w, y, t], [x + w, y + d, t], [x, y + d, t]) }, g)
  }
  const shadow = (g, x, y, w, d, h) => el('polygon', { class: 'shadow', points: pts([x + w, y, 0], [x + w + h * 0.5, y + h * 0.15, 0], [x + w + h * 0.5, y + d + h * 0.15, 0], [x + w, y + d, 0]) }, g)

  const svg = document.getElementById('scene')
  const motion = []
  let playing = !still.matches
  const L = { ground: el('g', {}, svg), back: el('g', {}, svg), trucks: el('g', {}, svg), front: el('g', {}, svg) }

  /* ---------------- Plinth, streets, lots ---------------- */
  box(L.ground, -0.4, -0.4, -0.55, 10.8, 10.8, 0.55, 'plinth')
  L.ground.querySelectorAll('polygon').forEach((p) => p.setAttribute('class', p.getAttribute('class').replace('plinth ', 'plinth-')))
  let grid = ''
  for (let k = 0; k <= 10; k++) {
    const [a, b] = [iso(k, -0.4), iso(k, 10.4)], [c, e] = [iso(-0.4, k), iso(10.4, k)]
    grid += `M${a}L${b}M${c}L${e}`
  }
  el('path', { class: 'grid', d: grid }, L.ground)
  // main street along x at y 4..5, cross street along y at x 4..5
  el('polygon', { class: 'road', points: pts([-0.4, 4, 0], [10.4, 4, 0], [10.4, 5, 0], [-0.4, 5, 0]) }, L.ground)
  el('polygon', { class: 'road', points: pts([4, -0.4, 0], [5, -0.4, 0], [5, 10.4, 0], [4, 10.4, 0]) }, L.ground)
  el('path', { class: 'curb', d: `M${iso(-0.4, 4)}L${iso(4, 4)}L${iso(4, -0.4)}M${iso(5, -0.4)}L${iso(5, 4)}L${iso(10.4, 4)}M${iso(-0.4, 5)}L${iso(4, 5)}L${iso(4, 10.4)}M${iso(5, 10.4)}L${iso(5, 5)}L${iso(10.4, 5)}` }, L.ground)
  el('path', { class: 'road-mark', d: `M${iso(-0.2, 4.5)}L${iso(4, 4.5)}M${iso(5, 4.5)}L${iso(10.2, 4.5)}M${iso(4.5, -0.2)}L${iso(4.5, 4)}M${iso(4.5, 5)}L${iso(4.5, 10.2)}` }, L.ground)

  /* ---------------- The suppliers' depot ----------------
     Where materials leave from. Decoration only: it claims no figure. */
  const dep = el('g', {}, L.back)
  shadow(dep, 0.6, 0.6, 2.4, 1.5, 1)
  box(dep, 0.6, 0.6, 0, 2.4, 1.5, 0.95, 'dep')
  for (let k = 1; k < 6; k++) el('line', { class: 'roofline', x1: iso(0.6 + k * 0.4, 0.6, 0.95)[0], y1: iso(0.6 + k * 0.4, 0.6, 0.95)[1], x2: iso(0.6 + k * 0.4, 2.1, 0.95)[0], y2: iso(0.6 + k * 0.4, 2.1, 0.95)[1] }, dep)
  for (let k = 0; k < 3; k++) box(dep, 0.7, 2.6 + k * 0.28, 0, 1.4, 0.22, 0.18 + (k % 2) * 0.06, 'rebarpile')
  for (let k = 0; k < 4; k++) box(dep, 2.35 + (k % 2) * 0.42, 2.6 + Math.floor(k / 2) * 0.42, 0, 0.36, 0.36, 0.3 + (k === 1 ? 0.18 : 0), 'bags')
  for (let k = 0; k < 2; k++) box(dep, 3.25, 0.8 + k * 0.55, 0, 0.45, 0.45, 0.36, 'bricks')
  const dl = el('text', { class: 'label', x: iso(1.8, 0.6, 1.4)[0], y: iso(1.8, 0.6, 1.4)[1], 'text-anchor': 'middle' }, dep)
  dl.textContent = 'مستودع الموردين'

  /* ---------------- Projects ----------------
     Floors from the budget (log scale, 3 to 9). Built floors = progress. The rest stands as a dashed ghost with
     scaffolding. A tender is a staked plot with one pin per bid received. */
  const floorsOf = (b) => Math.max(3, Math.min(9, Math.round(3 + 2.8 * Math.log10(b / 1e5))))
  const lots = []
  let order = 0

  D.projects.forEach((p) => {
    const [x, y, w, d] = p.lot
    const front = x + y > 10 || (x > 5 && y > 5)
    const g = el('g', { class: 'house' + (p.status === 'done' ? ' done' : ''), tabindex: 0, role: 'button', 'aria-label': p.name }, front ? L.front : L.back)
    g.dataset.id = p.id
    el('polygon', { class: 'pad', points: pts([x - 0.15, y - 0.15, 0.02], [x + w + 0.15, y - 0.15, 0.02], [x + w + 0.15, y + d + 0.15, 0.02], [x - 0.15, y + d + 0.15, 0.02]) }, g)
    el('polygon', { class: 'pad-edge', points: pts([x - 0.15, y - 0.15, 0.02], [x + w + 0.15, y - 0.15, 0.02], [x + w + 0.15, y + d + 0.15, 0.02], [x - 0.15, y + d + 0.15, 0.02]) }, g)

    if (p.status === 'tender') {
      el('polygon', { class: 'plot' + (p.bids ? '' : ' empty'), points: pts([x, y, 0.03], [x + w, y, 0.03], [x + w, y + d, 0.03], [x, y + d, 0.03]) }, g)
      for (const [sx, sy] of [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]) {
        const a = iso(sx, sy, 0), b = iso(sx, sy, 0.55)
        el('line', { class: 'stake late', x1: a[0], y1: a[1], x2: b[0], y2: b[1], style: `--d:${300 + order * 120}ms` }, g)
        el('polygon', { class: 'flag late', points: `${b[0]},${b[1]} ${b[0] + 7},${b[1] + 2.5} ${b[0]},${b[1] + 5}`, style: `--d:${300 + order * 120}ms` }, g)
      }
      for (let k = 0; k < p.bids; k++) {
        const c = iso(x + ((k + 1) * w) / (p.bids + 1), y + d / 2, 0.03)
        el('circle', { class: 'bidpin late', cx: c[0], cy: c[1], r: 3.6, style: `--d:${700 + k * 110}ms` }, g)
      }
      lots.push({ p, g, top: iso(x + w / 2, y + d / 2, 0.6) })
      order++
      return
    }

    const floors = floorsOf(p.budget)
    const built = Math.max(1, Math.round(floors * p.progress))
    shadow(g, x, y, w, d, built * FH)

    // the crane mast stands behind the building, so it is drawn first
    const crane = p.status === 'build' ? { mx: x - 0.4, my: y + d / 2, H: (floors + 1.1) * FH } : null
    if (crane) mast(g, crane)

    for (let f = 0; f < built; f++) {
      const z = f * FH
      const fg = el('g', { class: 'fl', style: `--d:${order * 90 + f * 70}ms` }, g)
      box(fg, x, y, z, w, d, FH, 'b')
      // windows on the two faces we see
      const cols = (len) => Math.max(2, Math.floor(len / 0.42))
      const lit = (k) => p.status === 'done' && (k * 7 + f * 3) % 5 < 2
      const nx = cols(w), ny = cols(d)
      for (let k = 0; k < nx; k++) {
        const a = x + ((k + 0.25) * w) / nx, b = x + ((k + 0.75) * w) / nx
        el('polygon', { class: 'w l' + (lit(k) ? ' lit' : ''), points: pts([a, y + d, z + 0.1], [b, y + d, z + 0.1], [b, y + d, z + FH - 0.08], [a, y + d, z + FH - 0.08]) }, fg)
      }
      for (let k = 0; k < ny; k++) {
        const a = y + ((k + 0.25) * d) / ny, b = y + ((k + 0.75) * d) / ny
        el('polygon', { class: 'w r' + (lit(k + 3) ? ' lit' : ''), points: pts([x + w, a, z + 0.1], [x + w, b, z + 0.1], [x + w, b, z + FH - 0.08], [x + w, a, z + FH - 0.08]) }, fg)
      }
      el('polyline', { class: 'slabline', points: pts([x, y + d, z], [x + w, y + d, z], [x + w, y, z]) }, fg)
    }

    const top = built * FH
    const doneAt = (order * 90 + built * 70 + 200) + 'ms'
    if (p.status === 'build') {
      const lg = el('g', { class: 'late', style: `--d:${doneAt}` }, g)
      el('polygon', { class: 'pour', points: pts([x, y, top], [x + w, y, top], [x + w, y + d, top], [x, y + d, top]) }, lg)
      el('polyline', { class: 'form-edge', points: pts([x, y + d, top], [x + w, y + d, top], [x + w, y, top]) }, lg)
      for (const [rx, ry] of [[x + 0.08, y + d - 0.08], [x + w - 0.08, y + d - 0.08], [x + w - 0.08, y + 0.08], [x + w / 2, y + d - 0.08]]) {
        const a = iso(rx, ry, top), b = iso(rx, ry, top + 0.28)
        el('line', { class: 'rebar', x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, lg)
      }
      // what is left: a dashed ghost of the finished building, with scaffolding on the visible faces
      const H = floors * FH
      el('polyline', { class: 'ghost', points: pts([x, y + d, top], [x, y + d, H], [x + w, y + d, H], [x + w, y + d, top]) }, lg)
      el('polyline', { class: 'ghost', points: pts([x + w, y + d, H], [x + w, y, H], [x + w, y, top]) }, lg)
      el('polyline', { class: 'ghost', points: pts([x, y + d, H], [x, y, H], [x + w, y, H]) }, lg)
      for (let f = built + 1; f < floors; f++) el('polyline', { class: 'scaff', points: pts([x, y + d, f * FH], [x + w, y + d, f * FH], [x + w, y, f * FH]) }, lg)
      jib(g, crane, { x, y, w, d, top }, doneAt)
    } else {
      // a finished roof: water tanks and plant
      const rg = el('g', { class: 'late', style: `--d:${doneAt}` }, g)
      box(rg, x + 0.2, y + 0.25, top, 0.4, 0.4, 0.22, 'dep')
      box(rg, x + w - 0.6, y + d - 0.65, top, 0.35, 0.45, 0.14, 'dep')
    }
    lots.push({ p, g, top: iso(x + w / 2, y + d / 2, Math.max(top, crane ? 0 : top) + (crane ? (floors + 1.1) * FH * 0.55 : 0.4)) })
    order++
  })

  function mast(g, { mx, my, H }) {
    const [bx, by] = iso(mx, my, 0), [, ty] = iso(mx, my, H)
    let d = `M${bx - 3.2} ${by}V${ty}M${bx + 3.2} ${by}V${ty}`
    for (let yy = by; yy > ty + 7; yy -= 7) d += `M${bx - 3.2} ${yy}L${bx + 3.2} ${yy - 7}`
    el('path', { class: 'steel', d }, g)
  }

  /* The jib, and a work cycle: the trolley runs out, lowers a load onto the slab being poured, lets go, returns.
     All transforms, all compositor. */
  function jib(g, { mx, my, H }, lot, delay) {
    const cg = el('g', { class: 'late', style: `--d:${delay}` }, g)
    const a = iso(mx - 0.65, my, H), b = iso(lot.x + lot.w * 0.85, my, H), a2 = iso(mx - 0.65, my, H + 0.14), b2 = iso(lot.x + lot.w * 0.85, my, H + 0.14)
    const top = iso(mx, my, H + 0.7)
    let d = `M${a}L${b}M${a2}L${b2}`
    const n = 16
    for (let k = 0; k < n; k++) {
      const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], q = (t) => [a2[0] + (b2[0] - a2[0]) * t, a2[1] + (b2[1] - a2[1]) * t]
      d += `M${p(k / n)}L${q((k + 1) / n)}`
    }
    el('path', { class: 'steel', d }, cg)
    el('path', { class: 'steel-thin', d: `M${top}L${b2}M${top}L${a2}M${top}L${iso(mx, my, H)}` }, cg)
    const cwp = iso(mx - 0.6, my, H)
    el('rect', { class: 'cw', x: cwp[0] - 5, y: cwp[1] - 2, width: 12, height: 9, rx: 1 }, cg)
    const cab = iso(mx + 0.15, my, H)
    el('rect', { class: 'cab', x: cab[0] - 3, y: cab[1] + 2, width: 9, height: 8, rx: 1.5 }, cg)

    const near = iso(lot.x + 0.35, my, H), far = iso(lot.x + lot.w * 0.62, my, H)
    const drop = iso(lot.x + lot.w * 0.62, my, lot.top + 0.36)[1] - far[1]
    const tr = el('g', { style: `transform: translate(${near[0]}px, ${near[1]}px)` }, cg)
    el('rect', { class: 'cw', x: -3.5, y: 0, width: 7, height: 3.5, rx: 1 }, tr)
    const cable = el('rect', { class: 'cable', x: -0.6, y: 3.5, width: 1.2, height: 10 }, tr)
    const hook = el('g', {}, tr)
    el('path', { class: 'hookline', d: 'M0 13.5v3a2.5 2.5 0 0 1-5 0' }, hook)
    const load = el('g', {}, hook)
    el('rect', { class: 'load', x: -9, y: 19, width: 18, height: 6, rx: 1 }, load)
    el('rect', { class: 'load2', x: -9, y: 21.5, width: 18, height: 1.5 }, load)

    if (still.matches) return
    const o = { duration: 7600, iterations: Infinity, delay: parseInt(delay) + 400, easing: 'linear' }
    const e = 'cubic-bezier(0.45, 0, 0.25, 1)'
    const at = (p) => `translate(${p[0]}px, ${p[1]}px)`
    motion.push(
      tr.animate([{ transform: at(near) }, { transform: at(near), offset: 0.1 }, { transform: at(far), offset: 0.42, easing: e }, { transform: at(far), offset: 0.88 }, { transform: at(near), easing: e }], o),
      hook.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(0)', offset: 0.46 }, { transform: `translateY(${drop}px)`, offset: 0.64, easing: e }, { transform: `translateY(${drop}px)`, offset: 0.72 }, { transform: 'translateY(0)', offset: 0.86, easing: e }, { transform: 'translateY(0)' }], o),
      cable.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(1)', offset: 0.46 }, { transform: `scaleY(${(10 + drop) / 10})`, offset: 0.64, easing: e }, { transform: `scaleY(${(10 + drop) / 10})`, offset: 0.72 }, { transform: 'scaleY(1)', offset: 0.86, easing: e }, { transform: 'scaleY(1)' }], o),
      load.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.68 }, { opacity: 0, offset: 0.72 }, { opacity: 0 }], o),
    )
  }

  /* ---------------- Trucks ----------------
     One truck per order in transit (the first six). Out of the depot gate, along the streets, to its project, unload,
     back. Each leg is a straight translate; the truck turns at corners by showing the sprite for its new heading.
     Lanes: traffic keeps to one side, so trucks never drive through each other. */
  const GATE = [4.5, 1.5], JUNCTION = [4.5, 4.5]
  const LANE = 0.2
  const laneOff = { px: [0, LANE], nx: [0, -LANE], py: [-LANE, 0], ny: [LANE, 0] }
  const heading = (a, b) => (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? (b[0] > a[0] ? 'px' : 'nx') : b[1] > a[1] ? 'py' : 'ny')
  const route = (p) => (p.stop[0] === 'x' ? [GATE, JUNCTION, [p.stop[1], 4.5]] : [GATE, [4.5, p.stop[1]]])
  // shift every point onto its lane: corners take the offsets of both legs they join
  const laned = (raw) => {
    const hs = raw.slice(1).map((b, i) => heading(raw[i], b))
    return raw.map((pt, i) => {
      const o = [0, 0]
      if (i > 0) o[0] += laneOff[hs[i - 1]][0], o[1] += laneOff[hs[i - 1]][1]
      if (i < hs.length) o[0] += laneOff[hs[i]][0], o[1] += laneOff[hs[i]][1]
      if (i > 0 && i < hs.length) return [pt[0] + o[0], pt[1] + o[1]]
      return [pt[0] + o[0], pt[1] + o[1]]
    })
  }

  function truckSprite(parent, h) {
    const s = el('g', { class: h }, parent)
    const along = h === 'px' || h === 'nx'
    const fwd = h === 'px' || h === 'py' ? 1 : -1
    const part = (from, to, half, height, cls) => {
      const [a, b] = fwd > 0 ? [from, to] : [-to, -from]
      along ? box(s, a, -half, 0.02, b - a, half * 2, height, cls) : box(s, -half, a, 0.02, half * 2, b - a, height, cls)
    }
    // the part further along +x / +y is nearer the viewer: draw it last
    if (fwd > 0) { part(-0.42, 0.12, 0.18, 0.3, 'tc'); part(0.15, 0.4, 0.16, 0.26, 'tk') }
    else { part(0.15, 0.4, 0.16, 0.26, 'tk'); part(-0.42, 0.12, 0.18, 0.3, 'tc') }
    return s
  }

  const tripsEl = document.getElementById('trips')
  const byId = Object.fromEntries(D.projects.map((p) => [p.id, p]))
  const TRUCKS = Math.min(6, D.transit.length)
  const trucks = []

  for (let i = 0; i < TRUCKS; i++) {
    const g = el('g', { class: 'truck px' }, L.trucks)
    el('polygon', { class: 'tshadow', points: pts([-0.5, -0.24, 0], [0.5, -0.24, 0], [0.5, 0.24, 0], [-0.5, 0.24, 0]) }, g)
    for (const h of ['px', 'nx', 'py', 'ny']) truckSprite(g, h)
    const li = document.createElement('li')
    li.innerHTML = '<span class="no"></span><span><b></b><small></small></span><span class="st"></span><span class="track"><i></i></span>'
    tripsEl.append(li)
    const t = { g, li, k: i, bar: li.querySelector('.track i') }
    li.addEventListener('pointerenter', () => { g.classList.add('hl'); li.classList.add('hl') })
    li.addEventListener('pointerleave', () => { g.classList.remove('hl'); li.classList.remove('hl') })
    trucks.push(t)
  }

  const SPEED = 820 // ms per site unit
  const place = (t, p, h) => {
    const [sx, sy] = iso(p[0], p[1], 0)
    t.g.style.transform = `translate(${sx}px, ${sy}px)`
    t.g.setAttribute('class', `truck ${h}${t.g.classList.contains('hl') ? ' hl' : ''}`)
  }
  const setRow = (t, o, state) => {
    const p = byId[o[3]]
    t.li.querySelector('.no').textContent = o[0]
    t.li.querySelector('b').textContent = `${o[1]} · ${o[2]}`
    t.li.querySelector('small').textContent = `إلى ${p.name} · ${p.city}`
    const st = t.li.querySelector('.st')
    st.textContent = state === 'go' ? 'في الطريق' : state === 'ok' ? 'وصلت · تفريغ' : 'عائدة للمستودع'
    st.className = 'st ' + (state === 'back' ? '' : state)
  }

  function drive(t, path, onDone, barFrom = 0) {
    const legs = path.slice(1).map((b, i) => [path[i], b])
    const total = legs.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)
    let done = 0
    const next = (k) => {
      if (k === legs.length) return onDone()
      const [a, b] = legs[k]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      const h = heading(a, b)
      place(t, a, h)
      const [ax, ay] = iso(a[0], a[1]), [bx, by] = iso(b[0], b[1])
      const easing = legs.length === 1 ? 'cubic-bezier(0.45, 0, 0.3, 1)' : k === 0 ? 'cubic-bezier(0.45, 0, 1, 1)' : k === legs.length - 1 ? 'cubic-bezier(0, 0, 0.3, 1)' : 'linear'
      const anim = t.g.animate([{ transform: `translate(${ax}px, ${ay}px)` }, { transform: `translate(${bx}px, ${by}px)` }], { duration: len * SPEED, easing })
      motion.push(anim)
      if (barFrom !== null) {
        const f0 = done / total, f1 = (done + len) / total
        motion.push(t.bar.animate([{ transform: `scaleX(${f0})` }, { transform: `scaleX(${f1})` }], { duration: len * SPEED, easing, fill: 'forwards' }))
      }
      if (!playing) anim.pause()
      done += len
      anim.finished.then(() => { place(t, b, h); forget(anim); next(k + 1) }, () => {})
    }
    next(0)
  }
  const forget = (a) => { const i = motion.indexOf(a); if (i >= 0) motion.splice(i, 1) }
  const wait = (ms) => new Promise((r) => {
    const a = svg.animate([{ opacity: 1 }, { opacity: 1 }], { duration: ms })
    motion.push(a)
    if (!playing) a.pause()
    a.finished.then(() => { forget(a); r() }, () => {})
  })

  async function shift(t) {
    const o = D.transit[t.k % D.transit.length]
    const p = byId[o[3]]
    const out = laned(route(p))
    setRow(t, o, 'go')
    t.bar.getAnimations().forEach((a) => a.cancel())
    t.bar.style.transform = 'scaleX(0)'
    await new Promise((r) => drive(t, out, r))
    t.bar.style.transform = 'scaleX(1)'
    setRow(t, o, 'ok')
    await wait(1800)
    setRow(t, o, 'back')
    await new Promise((r) => drive(t, laned(route(p).slice().reverse()), r, null))
    t.k += TRUCKS
    await wait(900)
    shift(t)
  }

  if (still.matches) {
    // no motion: every truck stands at its project, unloading
    trucks.forEach((t) => {
      const o = D.transit[t.k]
      const path = laned(route(byId[o[3]]))
      const end = path[path.length - 1]
      place(t, end, heading(path[path.length - 2], end))
      setRow(t, o, 'ok')
      t.bar.style.transform = 'scaleX(1)'
    })
  } else {
    trucks.forEach((t, i) => {
      const o = D.transit[t.k]
      place(t, laned([GATE, JUNCTION])[0], 'py')
      setRow(t, o, 'go')
      t.li.querySelector('.st').textContent = 'تُحمَّل في المستودع'
      t.li.querySelector('.st').className = 'st'
      wait(1600 + i * 2300).then(() => shift(t))
    })
  }

  /* ---------------- Play, pause, visibility ----------------
     Motion longer than five seconds needs a pause control. It also stops off screen and in a hidden tab. */
  const btn = document.getElementById('motion')
  let userPaused = false, visible = true
  const sync = () => {
    playing = !still.matches && !userPaused && visible && !document.hidden
    motion.forEach((a) => (playing ? a.play() : a.pause()))
  }
  btn.addEventListener('click', () => {
    userPaused = !userPaused
    btn.setAttribute('aria-pressed', userPaused)
    btn.querySelector('span').textContent = userPaused ? 'تشغيل الحركة' : 'إيقاف الحركة'
    btn.querySelector('use').setAttribute('href', userPaused ? '#i-play' : '#i-pause')
    sync()
  })
  if (still.matches) btn.hidden = true
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync() }, { threshold: 0.1 }).observe(svg)
  document.addEventListener('visibilitychange', sync)

  /* ---------------- Hover a project ---------------- */
  const pop = document.getElementById('pop')
  const box_ = () => svg.viewBox.baseVal
  const show = ({ p, g, top }) => {
    const b = box_()
    pop.style.right = (1 - (top[0] - b.x) / b.width) * 100 + '%'
    pop.style.top = ((top[1] - b.y) / b.height) * 100 + '%'
    if (p.status === 'tender') {
      pop.innerHTML = `<b>${p.name}</b><span class="meta">مناقصة · ${p.city}</span>
        <div class="row"><span>الميزانية</span><span>${money(p.budget)}</span></div>
        <div class="row"><span>العروض</span><span>${p.bids}</span></div>
        <div class="row"><span>تُغلق بعد</span><span${p.bids ? '' : ' class="warn"'}>${p.closes === 1 ? 'يوم واحد' : p.closes + ' أيام'}${p.bids ? '' : ' · بلا عروض'}</span></div>`
    } else {
      const pct = Math.round(p.progress * 100)
      pop.innerHTML = `<b>${p.name}</b><span class="meta">${p.by} · ${p.city}</span>
        <div class="row"><span>الإنجاز</span><span>${pct}%</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="row"><span>الميزانية</span><span>${money(p.budget)}</span></div>
        <div class="row"><span>طلبات سُلِّمت للموقع</span><span>${p.delivered}</span></div>`
    }
    pop.classList.add('on')
    lots.forEach((l) => l.g.classList.toggle('on', l.g === g))
  }
  const hide = () => { pop.classList.remove('on'); lots.forEach((l) => l.g.classList.remove('on')) }
  lots.forEach((l) => {
    l.g.addEventListener('pointerenter', () => show(l))
    l.g.addEventListener('focus', () => show(l))
    l.g.addEventListener('pointerleave', hide)
    l.g.addEventListener('blur', hide)
  })

  const building = D.projects.filter((p) => p.status === 'build')
  document.getElementById('scene-desc').textContent = `مجسّم المنصة: ${building.length} مشاريع قيد التنفيذ (${building.map((p) => `${p.name} ${Math.round(p.progress * 100)}%`).join('، ')})، ومشروع منجز، و${D.projects.filter((p) => p.status === 'tender').length} مناقصتان مفتوحتان، و${TRUCKS} شاحنات تمثّل طلبات قيد التوريد.`

  /* ---------------- Projects list ---------------- */
  document.getElementById('projects').innerHTML = D.projects.map((p, k) => {
    const pct = p.status === 'tender' ? 0 : Math.round(p.progress * 100)
    const right = p.status === 'tender' ? `<span class="pct">${p.bids} عروض</span>` : `<span class="pct">${pct}%</span>`
    const sub = p.status === 'tender' ? `مناقصة · ${p.city} · ${money(p.budget)} · تُغلق بعد ${p.closes === 1 ? 'يوم' : p.closes + ' أيام'}` : `${p.by} · ${p.city} · ${money(p.budget)}`
    return `<li class="${p.status}" style="--k:${k}"><span><b>${p.name}</b><br><small>${sub}</small></span>${right}<span class="rail"><i style="width:${p.status === 'tender' ? Math.min(100, p.bids * 14) : pct}%"></i></span></li>`
  }).join('')

  /* ---------------- Figures count up once ---------------- */
  document.querySelectorAll('[data-count]').forEach((n) => {
    const final = n.textContent, value = Number(final.replace(/,/g, ''))
    if (still.matches || !value) return
    n.style.minWidth = getComputedStyle(n).width
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      let t0
      const step = (t) => {
        t0 ??= t
        const p = Math.min((t - t0) / 1200, 1)
        n.textContent = p === 1 ? final : fmt.format(Math.round(value * (1 - Math.pow(1 - p, 4))))
        if (p < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }, { threshold: 0.6 })
    io.observe(n)
  })

  /* ---------------- Phone menu ---------------- */
  const side = document.getElementById('side'), menu = document.getElementById('menu')
  menu.addEventListener('click', () => { const o = side.classList.toggle('open'); menu.setAttribute('aria-expanded', o) })
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('open')) { side.classList.remove('open'); menu.setAttribute('aria-expanded', false); menu.focus() } })
})()
