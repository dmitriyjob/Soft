/* ion_inf · №18 — библиотека: решатель ДП, таблица в стиле LibreOffice, стены, робот, путь */
(() => {
'use strict';
const DP = window.DP = {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = () => document.getElementById('app');
DP.$ = $; DP.$$ = $$;
DP.wait = ms => new Promise(r => setTimeout(r, ms));
DP.reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
DP.fmt = n => Number(n).toLocaleString('ru-RU').replace(/\s/g, ' ');
DP.colName = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
DP.addr = (r, c) => DP.colName(c) + (r + 1);
DP.task = () => { let t = 0; return { next: () => ++t, alive: k => k === t, stop: () => ++t }; };
DP.countUp = (el, to, ms = 1000, from = 0) => {
  const t0 = performance.now(), tok = (el._cu = (el._cu || 0) + 1);
  if (DP.reduced()) { el.textContent = DP.fmt(to); return; }
  const tick = now => {
    if (tok !== el._cu) return;
    const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    el.textContent = DP.fmt(Math.round(from + (to - from) * e));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
DP.setNum = (el, v) => { el._cu = (el._cu || 0) + 1; el.textContent = DP.fmt(v); };
DP.confetti = (n = 90) => {
  if (DP.reduced()) return;
  const cols = ['#B9521D', '#FFD8BE', '#2F855A', '#2B6CB0', '#6B46C1', '#B7791F', '#1D1D1F'], A = app();
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div'); d.className = 'confetti';
    d.style.left = (Math.random() * 1600) + 'px'; d.style.background = cols[i % cols.length];
    A.appendChild(d);
    const dx = (Math.random() - .5) * 300, rot = Math.random() * 720;
    d.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${dx}px, ${920 + Math.random() * 120}px) rotate(${rot}deg)` }],
      { duration: 1800 + Math.random() * 1400, easing: 'cubic-bezier(.2,.6,.4,1)', delay: Math.random() * 300 }).onfinish = () => d.remove();
  }
};
DP.toast = msg => { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1700); };
/* детерминированный генератор — чтобы «случайное» поле было одинаковым при каждом показе */
DP.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ================= модель поля ================= */
DP.parse = txt => txt.trim().split('\n').map(l => l.trim().split(/\s+/).map(Number));
/* walls: v: [[c, r0, r1]] — стена справа от столбца c в строках r0..r1; h: [[r, c0, c1]] — стена под строкой r */
DP.grid = (coins, walls = {}) => {
  const n = coins.length, g = { n, coins, V: new Set(), H: new Set() };
  (walls.v || []).forEach(([c, a, b]) => { for (let r = a; r <= b; r++) g.V.add(r + ',' + c); });
  (walls.h || []).forEach(([r, a, b]) => { for (let c = a; c <= b; c++) g.H.add(r + ',' + c); });
  return g;
};
DP.copyGrid = g => ({ n: g.n, coins: g.coins.map(r => r.slice()), V: new Set(g.V), H: new Set(g.H) });
DP.DIRS = {
  tl: { name: 'из левой верхней', dr: 1, dc: 1, mv: ['вправо', 'вниз'], ar: ['→', '↓'] },
  tr: { name: 'из правой верхней', dr: 1, dc: -1, mv: ['влево', 'вниз'], ar: ['←', '↓'] },
  bl: { name: 'из левой нижней', dr: -1, dc: 1, mv: ['вправо', 'вверх'], ar: ['→', '↑'] },
  br: { name: 'из правой нижней', dr: -1, dc: -1, mv: ['влево', 'вверх'], ar: ['←', '↑'] }
};
DP.startOf = (g, st) => ({ r: DP.DIRS[st].dr > 0 ? 0 : g.n - 1, c: DP.DIRS[st].dc > 0 ? 0 : g.n - 1 });
/* есть ли стена (или граница) между соседними клетками */
DP.blocked = (g, r1, c1, r2, c2) => {
  const n = g.n;
  if (r2 < 0 || c2 < 0 || r2 >= n || c2 >= n) return true;
  if (r1 === r2) return g.V.has(r1 + ',' + Math.min(c1, c2));
  return g.H.has(Math.min(r1, r2) + ',' + c1);
};
/* решение: значение в каждой клетке, откуда пришли, конечные клетки, лучший финиш и путь */
DP.solve = (g, o = {}) => {
  const st = o.start || 'tl', D = DP.DIRS[st], n = g.n, mode = o.mode || 'max', s0 = DP.startOf(g, st);
  const pick = mode === 'max' ? (a, b) => a > b : (a, b) => a < b;
  const val = [...Array(n)].map(() => Array(n).fill(null)), from = [...Array(n)].map(() => Array(n).fill(null));
  const resp = o.respect || (() => !o.ignoreWalls), skip = o.skip || new Set();
  const wall = (r1, c1, r2, c2) => resp(r1, c1) ? DP.blocked(g, r1, c1, r2, c2) : (r2 < 0 || c2 < 0 || r2 >= n || c2 >= n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const r = s0.r + D.dr * i, c = s0.c + D.dc * j;
    if (i === 0 && j === 0) { val[r][c] = g.coins[r][c]; continue; }
    if (skip.has(r + ',' + c)) continue;
    let best = null, bf = null;
    const pv = r - D.dr, ph = c - D.dc;
    if (i > 0 && !wall(r, c, pv, c) && val[pv][c] !== null) { best = val[pv][c]; bf = 'v'; }
    if (j > 0 && !wall(r, c, r, ph) && val[r][ph] !== null && (best === null || pick(val[r][ph], best))) { best = val[r][ph]; bf = 'h'; }
    if (best !== null) { val[r][c] = best + g.coins[r][c]; from[r][c] = bf; }
  }
  let ends;
  if (o.ends === 'stuck') {
    ends = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (val[r][c] === null) continue;
      if (wall(r, c, r + D.dr, c) && wall(r, c, r, c + D.dc)) ends.push({ r, c, v: val[r][c] });
    }
  } else {
    const r = D.dr > 0 ? n - 1 : 0, c = D.dc > 0 ? n - 1 : 0;
    ends = val[r][c] === null ? [] : [{ r, c, v: val[r][c] }];
  }
  let best = null;
  ends.forEach(e => { if (!best || pick(e.v, best.v)) best = e; });
  const pathTo = (r, c) => { const p = [[r, c]]; while (from[r][c]) { if (from[r][c] === 'v') r -= D.dr; else c -= D.dc; p.unshift([r, c]); } return p; };
  return { val, from, ends, best, path: best ? pathTo(best.r, best.c) : [], pathTo, start: s0, D, mode };
};
/* разметка: какие клетки берут значение только по вертикали / только по горизонтали, какие недостижимы */
DP.marks = (g, st, sol) => {
  const D = DP.DIRS[st], n = g.n, onlyV = new Set(), onlyH = new Set(), dead = new Set();
  sol = sol || DP.solve(g, { start: st });
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const k = r + ',' + c;
    if (sol.val[r][c] === null) { dead.add(k); continue; }
    const hb = DP.blocked(g, r, c, r, c - D.dc), vb = DP.blocked(g, r, c, r - D.dr, c);
    if (hb) onlyV.add(k);
    if (vb) onlyH.add(k);
  }
  return { onlyV, onlyH, dead };
};
DP.paths = n => { let a = 1n; for (let k = 1n; k <= BigInt(n - 1); k++) a = a * (BigInt(n - 1) + k) / k; return a; };

/* ================= таблица в стиле LibreOffice ================= */
const REFC = ['#1F6FEB', '#D6336C', '#7048E8', '#2F855A'];
DP.REFC = REFC;
const BOT = '<svg viewBox="0 0 64 64" aria-hidden="true"><line x1="32" y1="17" x2="32" y2="9" stroke="#1D1D1F" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="7.5" r="4.4" fill="#B9521D"/><rect x="7" y="27" width="7" height="13" rx="3.5" fill="#B9521D"/><rect x="50" y="27" width="7" height="13" rx="3.5" fill="#B9521D"/><rect x="12" y="16" width="40" height="33" rx="11" fill="#1D1D1F"/><rect x="18" y="23" width="28" height="16" rx="7" fill="#33353B"/><circle class="eye" cx="25.5" cy="31" r="3.6" fill="#FFD8BE"/><circle class="eye" cx="38.5" cy="31" r="3.6" fill="#FFD8BE"/><path d="M26 43.5q6 3 12 0" stroke="#FFD8BE" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="20" y="49" width="8" height="8" rx="3" fill="#1D1D1F"/><rect x="36" y="49" width="8" height="8" rx="3" fill="#1D1D1F"/></svg>';
DP.BOT = BOT;
class Sheet {
  constructor(el, o) {
    o = this.o = Object.assign({ rows: 10, cols: 10, cw: 56, ch: 26, heads: true, chrome: false, look: 'sheet', file: '', r0: 0, c0: 0, hw: 36, hh: 22 }, o);
    this.el = el;
    const hw = this.hw = o.heads ? o.hw : 0, hh = this.hh = o.heads ? o.hh : 0;
    const W = this.W = hw + o.cols * o.cw, H = this.H = hh + o.rows * o.ch;
    el.classList.add('lo', 'look-' + o.look);
    let h = '';
    if (o.chrome) h += `<div class="lo-top"><i class="lo-doc"></i><b>${o.file}</b><span class="lo-tb">${'<u></u>'.repeat(14)}</span></div><div class="lo-fx"><span class="lo-nb">A1</span><span class="lo-ic"><i>ƒx</i>Σ<b>=</b></span><span class="lo-f"></span></div>`;
    h += `<div class="lo-g" style="width:${W}px;height:${H}px">`;
    if (o.heads) {
      h += `<div class="lo-corner" style="width:${hw}px;height:${hh}px"></div>`;
      for (let c = 0; c < o.cols; c++) h += `<div class="lo-ch" data-c="${c}" style="left:${hw + c * o.cw}px;width:${o.cw}px;height:${hh}px">${DP.colName(c + o.c0)}</div>`;
      for (let r = 0; r < o.rows; r++) h += `<div class="lo-rh" data-r="${r}" style="top:${hh + r * o.ch}px;height:${o.ch}px;width:${hw}px">${r + 1 + o.r0}</div>`;
    }
    h += '<div class="lo-cells">';
    for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) h += `<div class="lc" data-r="${r}" data-c="${c}" style="left:${hw + c * o.cw}px;top:${hh + r * o.ch}px;width:${o.cw}px;height:${o.ch}px"><span></span></div>`;
    h += `</div><svg class="lo-svg" width="${W}" height="${H}"><g class="lo-frames"></g><g class="lo-walls"></g><g class="lo-paths"></g></svg><div class="lo-refs"></div><div class="lo-sel" hidden><i></i></div><div class="lo-fly"></div></div>`;
    el.innerHTML = h;
    this.g = $('.lo-g', el); this.svg = $('.lo-svg', el);
    this.cells = [...Array(o.rows)].map((_, r) => [...Array(o.cols)].map((_, c) => $(`.lc[data-r="${r}"][data-c="${c}"]`, el)));
    this.nb = $('.lo-nb', el); this.fxEl = $('.lo-f', el);
  }
  c(r, c) { return this.cells[r] && this.cells[r][c]; }
  v(r, c, t) { const e = this.c(r, c); if (e) e.firstChild.textContent = t === null || t === undefined ? '' : t; return e; }
  get(r, c) { const e = this.c(r, c); return e ? e.firstChild.textContent : ''; }
  cls(r, c, name, on = true) { const e = this.c(r, c); if (e) e.classList.toggle(name, on); return e; }
  clear(...names) { names.forEach(n => $$('.lc.' + n, this.el).forEach(e => e.classList.remove(n))); }
  each(fn) { this.cells.forEach((row, r) => row.forEach((e, c) => fn(e, r, c))); }
  load(arr, R0 = 0, C0 = 0, f = x => x) { arr.forEach((row, r) => row.forEach((v, c) => this.v(R0 + r, C0 + c, v === null ? '' : f(v)))); }
  blank(R0, C0, n, m = n) { for (let r = 0; r < n; r++) for (let c = 0; c < m; c++) this.v(R0 + r, C0 + c, ''); }
  x(c) { return this.hw + c * this.o.cw; }
  y(r) { return this.hh + r * this.o.ch; }
  center(r, c) { return { x: this.x(c) + this.o.cw / 2, y: this.y(r) + this.o.ch / 2 }; }
  svgEl(tag, attrs, parent) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); (parent || this.svg).appendChild(e); return e; }
  frame(r0, c0, r1, c1, cls = 'fr') { return this.svgEl('rect', { class: cls, x: this.x(c0), y: this.y(r0), width: (c1 - c0 + 1) * this.o.cw, height: (r1 - r0 + 1) * this.o.ch }, $('.lo-frames', this.svg)); }
  clearFrames() { $('.lo-frames', this.svg).innerHTML = ''; }
  walls(g, R0 = 0, C0 = 0, cls = 'wl') {
    const G = $('.lo-walls', this.svg), cw = this.o.cw, ch = this.o.ch;
    const seg = (x1, y1, x2, y2) => this.svgEl('line', { class: cls, x1, y1, x2, y2 }, G);
    g.V.forEach(k => { const [r, c] = k.split(',').map(Number); const x = this.x(C0 + c + 1), y = this.y(R0 + r); seg(x, y, x, y + ch); });
    g.H.forEach(k => { const [r, c] = k.split(',').map(Number); const y = this.y(R0 + r + 1), x = this.x(C0 + c); seg(x, y, x + cw, y); });
    this.svgEl('rect', { class: cls + ' out', x: this.x(C0), y: this.y(R0), width: g.n * cw, height: g.n * ch }, G);
  }
  clearWalls() { $('.lo-walls', this.svg).innerHTML = ''; }
  sel(r0, c0, r1 = r0, c1 = c0, quiet) {
    const s = $('.lo-sel', this.el); s.hidden = false;
    const a = Math.min(r0, r1), b = Math.min(c0, c1);
    s.style.cssText = `left:${this.x(b)}px;top:${this.y(a)}px;width:${(Math.abs(c1 - c0) + 1) * this.o.cw}px;height:${(Math.abs(r1 - r0) + 1) * this.o.ch}px`;
    if (this.nb && !quiet) this.nb.textContent = this.name(r0, c0) + (r1 !== r0 || c1 !== c0 ? ':' + this.name(r1, c1) : '');
  }
  unsel() { $('.lo-sel', this.el).hidden = true; }
  name(r, c) { return DP.colName(c + this.o.c0) + (r + 1 + this.o.r0); }
  /* формула: строка с ссылками {A1} → цветные; refs — [[r,c], ...] */
  fx(text, refs = []) {
    if (!this.fxEl) return;
    let k = 0;
    this.fxEl.innerHTML = text.replace(/\{([^}]+)\}/g, (_, a) => `<b style="color:${REFC[k++ % REFC.length]}">${a}</b>`);
    this.refs(refs);
  }
  async typeFx(text, refs, alive) {
    if (!this.fxEl) return;
    const plain = text.replace(/[{}]/g, '');
    if (DP.reduced()) { this.fx(text, refs); return; }
    this.refs([]);
    for (let i = 1; i <= plain.length; i++) {
      this.fxEl.innerHTML = '';
      this.fxEl.textContent = plain.slice(0, i);
      this.fxEl.insertAdjacentHTML('beforeend', '<i class="caret"></i>');
      await DP.wait(plain[i - 1] === '=' ? 140 : 55);
      if (alive && !alive()) return;
    }
    this.fx(text, refs);
  }
  refs(list) {
    const L = $('.lo-refs', this.el);
    L.innerHTML = list.map(([r, c, r1 = r, c1 = c], i) => `<div class="lo-ref" style="--rc:${REFC[i % REFC.length]};left:${this.x(c)}px;top:${this.y(r)}px;width:${(c1 - c + 1) * this.o.cw}px;height:${(r1 - r + 1) * this.o.ch}px"></div>`).join('');
  }
  /* «растягивание» ячейки: выделение растёт от (r0,c0) до (r1,c1), значения появляются по пути */
  async drag(r0, c0, r1, c1, reveal, alive, ms = 70) {
    const dr = Math.sign(r1 - r0), dc = Math.sign(c1 - c0), steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
    const fl = $('.lo-sel', this.el); fl.classList.add('dragging');
    for (let k = 1; k <= steps; k++) {
      const rr = dr ? r0 + dr * k : r1, cc = dc ? c0 + dc * k : c1;
      this.sel(r0, c0, dr ? rr : r1, dc ? cc : c1, true);
      reveal(dr ? rr : null, dc ? cc : null);
      if (!DP.reduced()) await DP.wait(ms);
      if (alive && !alive()) { fl.classList.remove('dragging'); return; }
    }
    fl.classList.remove('dragging');
  }
  path(cells, cls = 'pth', draw = true) {
    const pts = cells.map(([r, c]) => { const p = this.center(r, c); return p.x + ',' + p.y; }).join(' ');
    const pl = this.svgEl('polyline', { class: cls, points: pts }, $('.lo-paths', this.svg));
    if (draw && !DP.reduced()) {
      const L = pl.getTotalLength ? pl.getTotalLength() : 1000;
      pl.style.strokeDasharray = L; pl.style.strokeDashoffset = L;
      pl.getBoundingClientRect();
      pl.style.transition = `stroke-dashoffset ${Math.min(2600, 120 * cells.length)}ms cubic-bezier(.4,0,.2,1)`;
      pl.style.strokeDashoffset = 0;
    }
    return pl;
  }
  clearPaths() { $('.lo-paths', this.svg).innerHTML = ''; }
  bot(r, c, show = true, id = 'a') {
    this._bots = this._bots || {};
    let b = this._bots[id];
    if (!b) { b = this._bots[id] = document.createElement('div'); b.className = 'lo-bot bot-' + id; b.innerHTML = BOT; this.g.appendChild(b); }
    const s = Math.min(this.o.cw, this.o.ch) * (this.o.look === 'board' ? 0.92 : 1.25);
    b.style.width = b.style.height = s + 'px';
    b.hidden = !show;
    if (r !== null && r !== undefined) { const p = this.center(r, c); b.style.transform = `translate(${p.x - s / 2}px, ${p.y - s * 0.62}px)`; }
    return b;
  }
  hideBots(keep = 'a') { Object.entries(this._bots || {}).forEach(([k, b]) => { if (k !== keep) b.hidden = true; }); }
  async walk(cells, onStep, alive, ms = 230, id = 'a') {
    const b = this.bot(cells[0][0], cells[0][1], true, id);
    b.classList.add('walking');
    for (let i = 0; i < cells.length; i++) {
      const [r, c] = cells[i];
      this.bot(r, c, true, id);
      onStep && onStep(r, c, i);
      if (!DP.reduced()) await DP.wait(ms);
      if (alive && !alive()) break;
    }
    b.classList.remove('walking');
  }
  pop(r, c, text, cls = '') {
    if (DP.reduced()) return;
    const p = this.center(r, c), d = document.createElement('div');
    d.className = 'lo-pop ' + cls; d.textContent = text; d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
    $('.lo-fly', this.el).appendChild(d);
    setTimeout(() => d.remove(), 1100);
  }
  onHover(fn) {
    const L = $('.lo-cells', this.el);
    L.addEventListener('mouseover', e => { const c = e.target.closest('.lc'); if (c) fn(+c.dataset.r, +c.dataset.c, c); });
    L.addEventListener('mouseleave', () => fn(null, null));
  }
}
DP.Sheet = Sheet;
/* волна заполнения: клетки по удалённости от старта */
DP.waveOrder = (n, st, R0 = 0, C0 = 0) => {
  const D = DP.DIRS[st], out = [];
  for (let d = 0; d <= 2 * (n - 1); d++) {
    const batch = [];
    for (let i = 0; i <= d; i++) { const j = d - i; if (i < n && j < n) batch.push([R0 + (D.dr > 0 ? i : n - 1 - i), C0 + (D.dc > 0 ? j : n - 1 - j)]); }
    out.push(batch);
  }
  return out;
};
DP.wave = async (sheet, order, fill, alive, ms = 45) => {
  for (const batch of order) {
    batch.forEach(([r, c]) => { fill(r, c); const e = sheet.c(r, c); if (e && !DP.reduced()) { e.classList.remove('wv'); void e.offsetWidth; e.classList.add('wv'); } });
    if (!DP.reduced()) await DP.wait(ms);
    if (alive && !alive()) return false;
  }
  return true;
};
/* покраска разметки на листе */
DP.paintMarks = (sheet, g, st, o = {}) => {
  const R0 = o.R0 || 0, C0 = o.C0 || 0, sol = o.sol || DP.solve(g, { start: st }), m = DP.marks(g, st, sol);
  const yl = o.yellow === 'h' ? m.onlyH : m.onlyV, or = o.yellow === 'h' ? m.onlyV : m.onlyH;
  sheet.clear('y', 'o', 'red', 'st', 'fin', 'both');
  const s0 = DP.startOf(g, st);
  for (let r = 0; r < g.n; r++) for (let c = 0; c < g.n; c++) {
    const k = r + ',' + c, R = R0 + r, C = C0 + c;
    if (r === s0.r && c === s0.c) { sheet.cls(R, C, 'st'); continue; }
    if (m.dead.has(k)) { if (o.dead !== false) sheet.cls(R, C, 'red'); continue; }
    if (o.yellowOn !== false && yl.has(k)) sheet.cls(R, C, 'y');
    if (o.orangeOn !== false && or.has(k)) sheet.cls(R, C, 'o');
    if (yl.has(k) && or.has(k)) sheet.cls(R, C, 'both');
  }
  (o.ends || []).forEach(e => sheet.cls(R0 + e.r, C0 + e.c, 'fin'));
  return m;
};

/* часть стен для фрагмента листа */
DP.subGrid = (g, r0, c0, rows, cols) => {
  const V = new Set(), H = new Set();
  g.V.forEach(k => { const [r, c] = k.split(',').map(Number); if (r >= r0 && r < r0 + rows && c >= c0 && c < c0 + cols - 1) V.add((r - r0) + ',' + (c - c0)); });
  g.H.forEach(k => { const [r, c] = k.split(',').map(Number); if (r >= r0 && r < r0 + rows - 1 && c >= c0 && c < c0 + cols) H.add((r - r0) + ',' + (c - c0)); });
  return { n: Math.max(rows, cols), V, H, part: true };
};
/* проход робота по пути со счётчиком */
DP.walkPath = async (sh, g, path, o = {}) => {
  const R0 = o.R0 || 0, C0 = o.C0 || 0, cells = path.map(([r, c]) => [r + R0, c + C0]);
  if (!o.keep) { sh.clearPaths(); sh.clear('got'); }
  if (o.trail) o.trail.innerHTML = '';
  const total = path.reduce((a, [r, c]) => a + g.coins[r][c], 0);
  sh.path(cells, o.cls || 'pth', !!o.animate);
  if (!o.animate || DP.reduced()) {
    cells.forEach(([r, c]) => sh.cls(r, c, 'got'));
    if (o.sum) DP.setNum(o.sum, total);
    if (o.trail) o.trail.innerHTML = path.map(([r, c]) => `<span>${g.coins[r][c]}</span>`).join('');
    const [er, ec] = cells[cells.length - 1]; sh.bot(er, ec, true, o.id || 'a');
    return total;
  }
  let sum = 0;
  await sh.walk(cells, (r, c) => {
    const v = g.coins[r - R0][c - C0]; sum += v;
    sh.cls(r, c, 'got'); sh.pop(r, c, (o.sign || '+') + v, o.min ? 'min' : '');
    if (o.sum) DP.setNum(o.sum, sum);
    if (o.trail) o.trail.insertAdjacentHTML('beforeend', `<span>${v}</span>`);
  }, o.alive, o.ms || 210, o.id || 'a');
  return total;
};

/* ---- страница КИМ с «камерой» ---- */
const offIn = (e, root) => { let x = 0, y = 0; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y }; };
DP.kim = {
  step(el, s) {
    const view = $('.kimv', el), page = $('.kimp', el), zones = $$('.kz', page);
    const VW = view.clientWidth, VH = view.clientHeight, PW = page.offsetWidth, PH = page.offsetHeight;
    let k, tx, ty, rot = 0;
    if (!s) { k = Math.min(VH * 0.95 / PH, VW * 0.95 / PW, 1.3); tx = (VW - PW * k) / 2; ty = (VH - PH * k) / 2 + 4; rot = -0.9; }
    else {
      const z = zones[Math.min(s, zones.length) - 1], p = offIn(z, page), w = z.offsetWidth, h = z.offsetHeight;
      k = Math.min(VW * 0.92 / w, VH * 0.86 / h, 1.75); tx = VW / 2 - (p.x + w / 2) * k; ty = VH / 2 - (p.y + h / 2) * k;
      ty = Math.min(18, Math.max(ty, VH - PH * k - 18));
    }
    page.style.transform = `translate(${tx}px,${ty}px) scale(${k}) rotate(${rot}deg)`;
    zones.forEach((z, i) => { z.classList.toggle('on', i === s - 1); z.classList.toggle('read', i < s); });
  }
};

/* ---- квиз ---- */
DP.quiz = QUIZ => ({
  ans: [],
  init(el) {
    $('#qzDots', el).innerHTML = QUIZ.map(() => '<i></i>').join('');
    QUIZ.forEach((q, qi) => { const order = q.opts.map((_, i) => i); const rot = (qi * 3 + 1) % 4; q.order = order.slice(rot).concat(order.slice(0, rot)); });
  },
  render(el, s) {
    const box = $('#qzBox', el), dots = $$('#qzDots i', el);
    dots.forEach((d, i) => { d.className = this.ans[i] === undefined ? (i === s ? 'cur' : '') : (this.ans[i] === QUIZ[i].a ? 'ok' : 'bad'); });
    if (s >= QUIZ.length) {
      const ok = this.ans.filter((a, i) => a === QUIZ[i].a).length;
      $('#qzNum', el).textContent = 'Итог';
      box.innerHTML = `<h1 style="margin-top:30px">${ok === QUIZ.length ? 'Идеально!' : ok >= 4 ? 'Отлично!' : 'Есть над чем поработать'}</h1><div style="display:flex;align-items:baseline;gap:20px;margin-top:20px"><div class="big" style="color:var(--accent)">${ok}</div><div class="lead">из ${QUIZ.length} правильно</div></div><button class="btn" id="qzAgain" style="margin-top:28px">Пройти заново</button>`;
      $('#qzAgain', el).addEventListener('click', e => { e.currentTarget.blur(); this.ans = []; window.__deck.show(window.__deck.cur, 0, -1); });
      if (ok >= 5) DP.confetti(110);
      return;
    }
    const q = QUIZ[s], a = this.ans[s], done = a !== undefined;
    $('#qzNum', el).textContent = `Вопрос ${s + 1} из ${QUIZ.length}`;
    box.innerHTML = `<h1 class="qzh">${q.q}</h1><div class="qz${done ? ' done' : ''}">${q.order.map((oi, k) => `<button data-o="${oi}" class="${done ? (oi === q.a ? 'right' : (oi === a ? 'wrong' : '')) : ''}"><i>${'АБВГ'[k]}</i>${q.opts[oi]}</button>`).join('')}</div><div class="expl${done ? ' on' : ''}">${q.ex}</div>`;
    $$('.qz button', box).forEach(b => b.addEventListener('click', e => { e.currentTarget.blur(); if (this.ans[s] !== undefined) return; this.ans[s] = +b.dataset.o; this.render(el, s); if (this.ans[s] === q.a) DP.confetti(30); }));
  },
  step(el, s) { this.render(el, s); }
});

/* ---- песочница: стены кликом, всё пересчитывается вживую ---- */
DP.sandbox = (opt = {}) => ({
  init(el) {
    const n = this.n = opt.n || 7, cw = opt.cw || 74;
    this.el = el; this.seed = opt.seed || 11; this.st = opt.start || 'tl'; this.ends = opt.ends || 'corner'; this.mode = 'max'; this.sums = true; this.T = DP.task();
    this.coinsNew();
    this.g = DP.grid(this.coins, opt.walls || {});
    const host = $('.sbx-b', el);
    this.sh = new DP.Sheet(host, { rows: n, cols: n, cw, ch: cw, heads: false, look: 'board' });
    this.sh.each(e => e.insertAdjacentHTML('beforeend', '<b></b>'));
    let h = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n - 1; c++) h += `<div class="edge v" data-k="v${r},${c}" style="left:${(c + 1) * cw - 9}px;top:${r * cw + 8}px;width:18px;height:${cw - 16}px"></div>`;
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n; c++) h += `<div class="edge h" data-k="h${r},${c}" style="left:${c * cw + 8}px;top:${(r + 1) * cw - 9}px;width:${cw - 16}px;height:18px"></div>`;
    this.sh.g.insertAdjacentHTML('beforeend', h);
    $$('.edge', host).forEach(e => e.addEventListener('click', ev => {
      ev.stopPropagation();
      const k = e.dataset.k, set = k[0] === 'v' ? this.g.V : this.g.H, key = k.slice(1);
      set.has(key) ? set.delete(key) : set.add(key);
      this.render();
    }));
    const on = (sel, fn) => $$(sel, el).forEach(b => b.addEventListener('click', e => { e.currentTarget.blur(); fn(b); }));
    on('[data-mode]', b => { this.mode = b.dataset.mode; this.render(); });
    on('[data-act="run"]', () => this.run());
    on('[data-act="walls"]', () => { this.randomWalls(); this.render(); });
    on('[data-act="coins"]', () => { this.seed++; this.coinsNew(); this.g.coins = this.coins; this.render(); });
    on('[data-act="clear"]', () => { this.g.V.clear(); this.g.H.clear(); this.render(); });
    on('[data-act="sums"]', b => { this.sums = !this.sums; b.classList.toggle('on', this.sums); this.render(); });
    on('[data-start]', b => { this.st = b.dataset.start; this.render(); });
    on('[data-ends]', b => { this.ends = b.dataset.ends; this.render(); });
    this.render();
  },
  coinsNew() { const rnd = DP.rng(this.seed * 7919), n = this.n; this.coins = [...Array(n)].map(() => [...Array(n)].map(() => 1 + Math.floor(rnd() * 99))); },
  randomWalls() {
    const rnd = DP.rng(Date.now() & 0xffff), n = this.n; this.g.V.clear(); this.g.H.clear();
    for (let k = 0; k < 3; k++) {
      if (rnd() < .5) { const c = Math.floor(rnd() * (n - 1)), a = Math.floor(rnd() * (n - 2)), L = 2 + Math.floor(rnd() * 3); for (let r = a; r < Math.min(n, a + L); r++) this.g.V.add(r + ',' + c); }
      else { const r = Math.floor(rnd() * (n - 1)), a = Math.floor(rnd() * (n - 2)), L = 2 + Math.floor(rnd() * 3); for (let c = a; c < Math.min(n, a + L); c++) this.g.H.add(r + ',' + c); }
    }
  },
  step(el, s, o) { if (o.enter) this.render(); },
  leave() { this.T.stop(); },
  render() {
    this.T.stop();
    const { sh, g, n, el } = this, st = this.st;
    const ends = this.ends === 'stuck' ? 'stuck' : 'corner';
    const A = DP.solve(g, { start: st, mode: 'max', ends }), B = DP.solve(g, { start: st, mode: 'min', ends }), S = this.mode === 'max' ? A : B;
    this.sol = S;
    sh.clearWalls(); sh.walls(g); sh.clearPaths(); sh.clear('got');
    $('.sbx-b', el).classList.toggle('nosum', !this.sums);
    DP.paintMarks(sh, g, st, { sol: A, ends: A.ends, yellow: opt.yellow });
    sh.each((e, r, c) => { sh.v(r, c, g.coins[r][c]); e.lastChild.textContent = S.val[r][c] === null ? '—' : S.val[r][c]; });
    $$('.edge', el).forEach(e => { const k = e.dataset.k, set = k[0] === 'v' ? g.V : g.H; e.classList.toggle('on', set.has(k.slice(1))); });
    if (S.path.length) sh.path(S.path, this.mode === 'min' ? 'pth min thin' : 'pth thin', false);
    const s0 = DP.startOf(g, st); sh.bot(s0.r, s0.c);
    $$('[data-mode]', el).forEach(b => b.classList.toggle('on', b.dataset.mode === this.mode));
    $$('[data-start]', el).forEach(b => b.classList.toggle('on', b.dataset.start === st));
    $$('[data-ends]', el).forEach(b => b.classList.toggle('on', b.dataset.ends === this.ends));
    const mx = $('[data-res="max"]', el), mn = $('[data-res="min"]', el);
    if (mx) mx.textContent = A.best ? DP.fmt(A.best.v) : '—';
    if (mn) mn.textContent = B.best ? DP.fmt(B.best.v) : '—';
    const m = DP.marks(g, st, A), msg = $('.sbx-msg', el);
    let t = '', bad = false;
    if (!A.best) { t = 'Финиш недостижим — стены перекрыли все пути. На ЕГЭ так не бывает.'; bad = true; }
    else if (m.dead.size) t = `<b>Красная зона:</b> ${m.dead.size} кл. — робот туда не попадёт. В таблице их удаляем.`;
    else t = 'Нажми между клетками — поставишь или уберёшь стену. Всё пересчитается сразу.';
    if (this.ends === 'stuck' && A.ends.length) t += ` Финишей: <b>${A.ends.length}</b> (${A.ends.map(e => DP.addr(e.r, e.c)).join(', ')}).`;
    msg.innerHTML = t; msg.classList.toggle('bad', bad);
  },
  async run() {
    const S = this.sol; if (!S || !S.path.length) return;
    const k = this.T.next();
    await DP.walkPath(this.sh, this.g, S.path, { animate: true, cls: this.mode === 'min' ? 'pth min thin' : 'pth thin', min: this.mode === 'min', alive: () => this.T.alive(k), ms: 260 });
  }
});
})();
