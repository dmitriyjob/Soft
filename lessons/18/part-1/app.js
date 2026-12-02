/* ion_inf · №18 часть 1 — виджеты урока */
(() => {
'use strict';
const { $, $$, wait, Sheet } = DP;
const W = {};

/* ---------- данные с занятия ---------- */
const G0 = DP.grid(DP.parse(`51 21 93 48 45 100 67 39 18 29
57 43 97 51 92 10 93 32 19 58
63 16 31 16 78 88 90 72 37 67
10 57 64 25 96 50 81 65 91 69
99 43 95 7 40 76 18 34 5 65
35 19 71 77 64 38 62 56 10 2
100 57 27 26 51 33 100 11 53 1
11 79 49 46 37 69 80 31 25 39
22 71 20 23 11 12 39 16 64 34
4 25 87 84 30 48 77 13 40 33`));
const S0 = DP.solve(G0, { start: 'bl', mode: 'max' }), S0n = DP.solve(G0, { start: 'bl', mode: 'min' });
const G87 = DP.grid(DP.parse(`53 93 54 68 96 12 25 89 43 54 41 68 14 99 88 85
38 8 53 52 40 79 43 10 99 74 31 86 72 83 61 56
85 89 94 12 35 27 33 72 81 35 14 22 42 18 44 36
89 95 91 92 82 21 65 98 58 74 47 69 7 8 3 36
82 68 73 14 90 81 95 79 66 8 96 5 23 81 70 34
87 23 22 86 29 47 27 86 21 94 43 30 4 58 32 41
64 34 4 26 21 77 100 77 60 19 43 95 29 18 23 75
16 88 40 9 16 58 9 93 32 89 64 72 16 86 10 67
97 53 39 28 96 27 10 87 12 21 47 68 20 62 66 61
49 64 35 43 12 18 36 99 9 74 96 27 93 56 22 88
76 40 10 6 52 25 89 21 75 53 11 34 38 16 46 84
48 90 1 77 36 84 49 72 14 11 82 50 77 62 91 27
82 72 86 18 19 59 24 29 14 62 53 73 20 29 25 77
48 2 80 67 79 88 73 50 49 60 90 5 20 52 15 4
45 4 4 55 83 89 30 20 32 82 77 77 37 37 96 44
44 58 10 82 26 28 55 2 71 98 75 92 91 44 67 98`), { v: [[13, 3, 9]], h: [[8, 0, 3], [9, 9, 13]] });
const S87 = DP.solve(G87, { start: 'tl', mode: 'max' }), S87n = DP.solve(G87, { start: 'tl', mode: 'min' });
const M87 = DP.marks(G87, 'tl', S87);
const N0 = 10;
const keyOf = (r, c) => r + ',' + c;

/* ---------- титул: живое поле ---------- */
W.hero = {
  init(el) { this.T = DP.task(); this.seed = 3; this.el = el; this.build(); },
  build() {
    const n = 7, rnd = DP.rng(this.seed * 101);
    this.g = DP.grid([...Array(n)].map(() => [...Array(n)].map(() => 1 + Math.floor(rnd() * 99))));
    this.sol = DP.solve(this.g, { start: 'bl' });
    const host = $('#hero', this.el); host.innerHTML = ''; host.className = '';
    this.sh = new Sheet(host, { rows: n, cols: n, cw: 78, ch: 78, heads: false, look: 'board' });
  },
  step(el, s, o) { if (o.enter) this.loop(); },
  leave() { this.T.stop(); },
  async loop() {
    const k = this.T.next(), alive = () => this.T.alive(k), sum = $('#heroSum', this.el);
    while (alive()) {
      const { sh, g, sol } = this, n = g.n;
      sh.load(g.coins); sh.clearPaths(); sh.clear('got', 'hot'); sh.cls(n - 1, 0, 'st'); sh.cls(0, n - 1, 'fin');
      sh.bot(n - 1, 0); sum.textContent = '0';
      await wait(1100); if (!alive()) return;
      if (!(await DP.wave(sh, DP.waveOrder(n, 'bl'), (r, c) => { sh.v(r, c, sol.val[r][c]); sh.cls(r, c, 'hot'); }, alive, 150))) return;
      await wait(700); if (!alive()) return;
      sh.clear('hot'); sh.load(g.coins);
      await DP.walkPath(sh, g, sol.path, { animate: true, sum, alive, ms: 330 });
      if (!alive()) return;
      await wait(2600); if (!alive()) return;
      this.seed++; this.build();
    }
  }
};

/* ---------- платная лестница: вопрос, затем ответ ---------- */
const STAIR_COSTS = [0, 5, 2, 1, 7, 3, 4];
const STAIR_BEST = [0], STAIR_FROM = [null];
for (let i = 1; i < STAIR_COSTS.length; i++) {
  const from = i === 1 || STAIR_BEST[i - 1] < STAIR_BEST[i - 2] ? i - 1 : i - 2;
  STAIR_BEST[i] = STAIR_BEST[from] + STAIR_COSTS[i]; STAIR_FROM[i] = from;
}
const STAIR_ROUTE = [6];
while (STAIR_ROUTE[0] > 0) STAIR_ROUTE.unshift(STAIR_FROM[STAIR_ROUTE[0]]);
const stairX = i => 75 + i * 138;
const stairY = i => 480 - i * 60;
const stairArrow = (from, to, winner) => {
  const x1 = stairX(from), y1 = stairY(from) - 17, x2 = stairX(to), y2 = stairY(to) - 17;
  return `<path class="stair-arrow${winner ? ' win' : ''}" d="M${x1} ${y1} Q${(x1+x2)/2} ${y2-90} ${x2} ${y2}" marker-end="url(#stair-${winner ? 'win' : 'candidate'})"/>`;
};
W.stairs = {
  step(el, s) {
    const finished = s === 13, current = s > 0 && !finished ? Math.ceil(s / 2) : 0;
    const revealed = current > 0 && s % 2 === 0;
    const known = finished ? 6 : current ? current - Number(!revealed) : 0;
    const candidates = current ? [current - 2, current - 1].filter(i => i >= 0) : [];
    const winner = current ? STAIR_FROM[current] : null;
    const head = $('#stairHead', el), side = $('#stairSide', el);
    el.dataset.btn = s === 0 ? 'Начать' : !revealed ? 'Показать ответ' : current === 6 ? 'Показать путь' : 'Следующая ступенька';
    let svg = '<defs><marker id="stair-candidate" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2B6CB0"/></marker><marker id="stair-win" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="#B9521D"/></marker></defs>';
    svg += `<path class="stair-ground" d="M16 480H974"/><text class="stair-start" x="${stairX(0)}" y="464">0 ₽</text><text class="stair-number" x="${stairX(0)}" y="516">Старт</text>`;
    STAIR_COSTS.slice(1).forEach((cost, j) => {
      const i = j + 1, x = stairX(i), y = stairY(i);
      const cls = ['stair-step', current === i ? 'current' : '', candidates.includes(i) ? 'candidate' : '', ((revealed && i === winner) || (finished && STAIR_ROUTE.includes(i))) ? 'selected' : ''].filter(Boolean).join(' ');
      svg += `<g class="${cls}" data-stair="${i}" aria-label="Ступенька ${i}, цена ${cost} рублей"><rect x="${x-58}" y="${y}" width="116" height="${480-y}" rx="8"/><text class="stair-price" x="${x}" y="${y+42}">${cost} ₽</text><text class="stair-number" x="${x}" y="516">${i}</text></g>`;
    });
    if (finished) STAIR_ROUTE.slice(1).forEach((v, j) => { svg += stairArrow(STAIR_ROUTE[j], v, true); });
    else candidates.forEach(from => { svg += stairArrow(from, current, revealed && from === winner); });
    $('#stairSvg', el).innerHTML = svg;
    $('#stairSums', el).innerHTML = STAIR_COSTS.map((_, i) => {
      const value = i <= known ? STAIR_BEST[i] + ' ₽' : i === current ? '?' : '—';
      const cls = ['stair-sum', i === current ? 'current' : '', candidates.includes(i) ? 'candidate' : '', ((revealed && i === winner) || (finished && STAIR_ROUTE.includes(i))) ? 'selected' : ''].filter(Boolean).join(' ');
      return `<div class="${cls}" data-total="${i}"><span>${i ? i + '-я' : 'Старт'}</span><b>${value}</b></div>`;
    }).join('');
    if (!s) {
      head.innerHTML = 'Как подняться <em>дешевле</em>?';
      side.innerHTML = '<h2>Доберись до 6-й</h2><p>За минимальную сумму.</p><div class="stair-intro">Начинаем перед лестницей.<br>Пока потратили <b>0 ₽</b>.</div>';
    } else if (finished) {
      head.innerHTML = `Самый дешёвый путь — <em>${STAIR_BEST[6]} ₽</em>`;
      side.innerHTML = `<h2>Наш маршрут</h2><p class="stair-route">${STAIR_ROUTE.map(i=>i||'Старт').join(' → ')}</p><p class="stair-final-sum">${STAIR_ROUTE.slice(1).map(i=>STAIR_COSTS[i]).join(' + ')} = <b>${STAIR_BEST[6]} ₽</b></p>`;
    } else {
      head.innerHTML = !revealed ? current === 1 ? 'Сколько заплатим на <em>1-й</em>?' : `Откуда выгоднее прийти на <em>${current}-ю</em>?`
        : `До <em>${current}-й</em> ступеньки — <em>${STAIR_BEST[current]} ₽</em>`;
      side.innerHTML = `<h2>На ${current}-ю ступеньку</h2>` + candidates.map(from => {
        const best = revealed && from === winner;
        return `<div class="stair-option${best ? ' best' : revealed ? ' other' : ''}" data-from="${from}"><span>${from ? 'С ' + from + '-й ступеньки' : 'Со старта'}</span><div><b>${STAIR_BEST[from]} + ${STAIR_COSTS[current]}</b><strong>= ${revealed ? STAIR_BEST[from] + STAIR_COSTS[current] + ' ₽' : '?'}</strong></div></div>`;
      }).join('') + `<p class="stair-result">Минимум: <b>${revealed ? STAIR_BEST[current] + ' ₽' : '?'}</b></p>`;
    }
  }
};

/* ---------- граф А → Л ---------- */
const GN = { 'А': [363, 527], 'Б': [515, 212], 'В': [485, 730], 'Г': [653, 524], 'Д': [768, 210], 'Ж': [1208, 217], 'Е': [968, 508], 'Л': [1265, 508], 'И': [783, 730], 'К': [1130, 730] };
const GE = [['А', 'Б', 40], ['А', 'Г', 90], ['А', 'В', 60], ['Б', 'Д', 80], ['Б', 'Г', 30], ['В', 'Г', 20], ['В', 'И', 80], ['Г', 'Д', 70], ['Г', 'И', 50],
  ['Д', 'Ж', 100], ['Д', 'Е', 80], ['Д', 'Л', 120], ['И', 'Е', 70], ['И', 'К', 30], ['Е', 'Л', 30], ['Е', 'К', 40], ['Ж', 'Л', 50], ['К', 'Л', 50]];
const GORD = ['В', 'Б', 'Г', 'И', 'Д', 'Ж', 'Е', 'К', 'Л'];
const GD = (() => { const d = { 'А': 0 }, pr = {}; GORD.forEach(v => { GE.filter(e => e[1] === v).forEach(([a, , w]) => { if (d[a] !== undefined && (d[v] === undefined || d[a] + w < d[v])) { d[v] = d[a] + w; pr[v] = a; } }); }); return { d, pr }; })();
const GPATHS = (() => { const out = [], go = (v, p, s) => { if (v === 'Л') { out.push([p, s]); return; } GE.filter(e => e[0] === v).forEach(([, b, w]) => go(b, p.concat(b), s + w)); }; go('А', ['А'], 0); return out; })();
const BEST = (() => { const p = ['Л']; while (p[0] !== 'А') p.unshift(GD.pr[p[0]]); return p; })();
const GRAPH_RESULT = 2 + GORD.length * 2;
W.graph = {
  init(el) {
    this.T = DP.task();
    const R = 27;
    let h = '<defs><marker id="gar" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#9A9AA0"/></marker></defs>';
    GE.forEach(([a, b, w], i) => {
      const [x1, y1] = GN[a], [x2, y2] = GN[b], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      h += `<line class="ge" data-e="${i}" x1="${x1 + ux * R}" y1="${y1 + uy * R}" x2="${x2 - ux * (R + 4)}" y2="${y2 - uy * (R + 4)}" marker-end="url(#gar)"/>`;
      const mx = (x1 + x2) / 2 - uy * 20, my = (y1 + y2) / 2 + ux * 20;
      h += `<text class="gw" data-e="${i}" x="${mx}" y="${my}">${w}</text>`;
    });
    Object.entries(GN).forEach(([v, [x, y]]) => {
      h += `<g class="gn" data-n="${v}"><circle cx="${x}" cy="${y}" r="${R}"/><text x="${x}" y="${y + 1}">${v}</text></g>`;
      h += `<g class="gv" data-v="${v}"><rect x="${x - 30}" y="${y - R - 40}" width="60" height="32" rx="10"/><text x="${x}" y="${y - R - 23}">${GD.d[v]}</text></g>`;
    });
    $('#grSvg', el).innerHTML = h;
  },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), svg = $('#grSvg', el), side = $('#grSide', el);
    const edges = $$('.ge', svg), wts = $$('.gw', svg);
    const clr = () => { edges.forEach(e => e.setAttribute('class', 'ge')); wts.forEach(e => e.setAttribute('class', 'gw')); };
    const mark = (i, c) => { edges[i].setAttribute('class', 'ge ' + c); wts[i].setAttribute('class', 'gw ' + c); };
    clr();
    const comparing = s >= 2 && s < GRAPH_RESULT;
    const currentIndex = comparing ? Math.floor((s - 2) / 2) : -1;
    const revealed = comparing && s % 2 === 1;
    el.dataset.btn = comparing ? (!revealed ? 'Показать ответ' : currentIndex === GORD.length - 1 ? 'Показать маршрут' : 'Следующий пункт') : 'Дальше';
    el.classList.toggle('graph-recap', s === GRAPH_RESULT + 1);
    const done = s >= GRAPH_RESULT ? GORD : comparing ? GORD.slice(0, currentIndex + Number(revealed)) : [];
    const cur = comparing ? GORD[currentIndex] : null;
    $$('.gn', svg).forEach(g => { const v = g.dataset.n; g.setAttribute('class', 'gn' + (v === 'А' && s >= 2 ? ' src' : '') + (done.includes(v) && v !== cur ? ' done' : '') + (v === cur ? ' cur' : '')); });
    $$('.gv', svg).forEach(g => {
      const v = g.dataset.v, on = (v === 'А' && s >= 2) || done.includes(v) || v === cur;
      g.setAttribute('class', 'gv' + (on ? ' on' : '') + (v === cur ? ' cur' : ''));
      g.setAttribute('aria-hidden', String(!on));
      $('text', g).textContent = v === cur && !revealed ? '?' : GD.d[v];
    });
    done.forEach(v => { if (v !== cur) { const i = GE.findIndex(e => e[1] === v && e[0] === GD.pr[v]); mark(i, 'win'); } });
    $('#grEye', el).textContent = s === 1 ? 'Способ 1 · перебор' : s >= 2 ? 'Способ 2 · динамическое программирование' : 'Пример';
    if (s === 0) { $('#grHead', el).innerHTML = 'Как быстрее добраться из <em>А</em> в <em>Л</em>?'; side.innerHTML = '<div class="gcard"><h3>Условие</h3><p class="gbrute">Ехать можно только по стрелкам. На каждой дороге подписано расстояние. Нужен <b>самый короткий</b> путь из А в Л.</p></div>'; return; }
    if (s === 1) {
      $('#grHead', el).innerHTML = 'Перебор: проверить <em>все пути</em>';
      side.innerHTML = `<div class="gcard"><h3>Перебор</h3><div class="gcount"><b id="grN">0</b>из ${GPATHS.length} путей</div><p class="gbrute" id="grP" style="margin-top:12px">&nbsp;</p><p class="gbrute" id="grB"></p></div><p class="small">Даже на маленькой схеме — 28 путей. А если пунктов будет сто?</p>`;
      const n = $('#grN', side), P = $('#grP', side), B = $('#grB', side);
      let best = null;
      const showP = (i, flash) => {
        const [p, sum] = GPATHS[i]; if (!best || sum < best[1]) best = GPATHS[i];
        clr(); if (flash) p.slice(1).forEach((v, j) => mark(GE.findIndex(e => e[0] === p[j] && e[1] === v), 'flash'));
        n.textContent = i + 1; P.innerHTML = `<span class="mono">${p.join(' → ')}</span> = <b>${sum}</b>`;
        B.innerHTML = `лучший пока: <b style="color:var(--accent)">${best[1]}</b>`;
      };
      if (o.dir > 0 && !o.enter && !DP.reduced()) { for (let i = 0; i < GPATHS.length; i++) { showP(i, true); await wait(170); if (!alive()) return; } clr(); }
      else { GPATHS.forEach((_, i) => showP(i, false)); clr(); }
      return;
    }
    if (s === GRAPH_RESULT) {
      $('#grHead', el).innerHTML = 'Л = <em>200</em>: ' + BEST.join(' → ');
      BEST.slice(1).forEach((v, j) => mark(GE.findIndex(e => e[0] === BEST[j] && e[1] === v), 'best'));
      side.innerHTML = '<div class="gcard"><h3>Ответ</h3><p class="gres">Самый короткий путь: <b>200</b></p><p class="gbrute" style="margin-top:14px">А → Б → Г → И → К → Л</p></div>';
      return;
    }
    if (s === GRAPH_RESULT + 1) {
      $('#grHead', el).innerHTML = 'Один пункт — <em>одна маленькая задача</em>';
      $('#grEye', el).textContent = 'Идея ДП';
      clr();
      [['А','Б'],['Б','Г'],['Г','И']].forEach(([a,b]) => mark(GE.findIndex(e => e[0] === a && e[1] === b), 'best'));
      side.innerHTML = `<div class="graph-question"><span>Вся задача</span><p>Кратчайший путь<br>из <b>А в Л</b>.</p></div>
        <div class="graph-question local"><span>Маленькая задача</span><p>Кратчайший путь из А<br><b>до одного пункта</b>.</p></div>
        <div class="graph-reuse"><p>До <b>Г</b> получили <strong>70</strong>.</p><p>Для <b>И</b> используем этот ответ:<br><b>70 + 50 = 120</b>.</p></div>
        <p class="graph-conclusion">Записываем ответ для каждого пункта и используем дальше. <b>Это ДП.</b></p>`;
      return;
    }
    const inc = GE.map((e, i) => [e, i]).filter(([e]) => e[1] === cur);
    $('#grHead', el).innerHTML = revealed ? `Самый короткий путь до <em>${cur}</em>`
      : inc.length > 1 ? `Какой путь до <em>${cur}</em> короче?` : `Сколько от А до <em>${cur}</em>?`;
    let rows = '';
    inc.forEach(([[a, , w], i]) => {
      const val = GD.d[a] + w, best = GD.pr[cur] === a;
      rows += `<div class="gcand${revealed ? (best ? ' best' : ' no') : ''}"><span><small>${a === 'А' ? 'из А' : 'через ' + a}</small> ${GD.d[a]} + ${w}</span><span>${revealed ? val : '?'}</span></div>`;
      mark(i, revealed && best ? 'win' : 'cand');
    });
    side.innerHTML = `<div class="gcard"><h3>Пункт ${cur}${inc.length > 1 ? ' · вариантов: ' + inc.length : ''}</h3>${rows}<p class="gres">${cur} = <b>${revealed ? GD.d[cur] : '?'}</b></p></div>`;
  }
};

/* ---------- стрелка «отсюда сюда» на границе двух клеток ---------- */
function arrow(sh, from, to, cls = 'a1') {
  const [r1, c1] = from, [r2, c2] = to, board = sh.o.look === 'board', cw = sh.o.cw, ch = sh.o.ch;
  const horiz = r1 === r2;
  let mx, my;
  if (horiz) { mx = sh.x(Math.max(c1, c2)); my = board ? sh.y(r2) + ch / 2 : sh.y(r2) + ch * 0.8; }
  else { my = sh.y(Math.max(r1, r2)); mx = board ? sh.x(c2) + cw / 2 : sh.x(c2) + cw * 0.2; }
  const ux = Math.sign(c2 - c1), uy = Math.sign(r2 - r1), L = board ? 15 : 13, h = 9, w = 6;
  const ax = mx - ux * L, ay = my - uy * L, bx = mx + ux * L, by = my + uy * L, nx = -uy, ny = ux;
  const g = sh.svgEl('g', { class: 'arw ' + cls }, $('.lo-paths', sh.svg));
  sh.svgEl('line', { x1: ax, y1: ay, x2: bx - ux * h * .7, y2: by - uy * h * .7 }, g);
  sh.svgEl('polygon', { points: `${bx},${by} ${bx - ux * h + nx * w},${by - uy * h + ny * w} ${bx - ux * h - nx * w},${by - uy * h - ny * w}` }, g);
  return g;
}
const coin = (r, c) => G0.coins[r][c];
const V0 = S0.val;
const LGD = (...k) => `<div class="lgd">${k.map(([c, t]) => `<span><i class="c${c}"></i>${t}</span>`).join('')}</div>`;

/* ---------- идея ДП: 1 + 1 + … ---------- */
W.dpidea = {
  init(el) {
    this.T = DP.task();
    const ones = [...Array(8)].map((_, i) => `<div class="di-t" data-i="${i}">1</div>`).join('<span class="di-op">+</span>');
    $('#diRow', el).innerHTML = `<div class="di-grp">${ones}<div class="di-br"><span>это уже посчитано: <b>8</b></span></div></div><span class="di-op di-x">+</span><div class="di-t di-new">1</div><span class="di-op">=</span><div class="di-ans" id="diAns">?</div>`;
  },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), row = $('#diRow', el), ans = $('#diAns', el), tiles = $$('.di-grp .di-t', el);
    const fwd = o.dir > 0 && !o.enter && !DP.reduced();
    row.classList.toggle('more', s >= 2); row.classList.toggle('known', s >= 3);
    tiles.forEach(t => { t.classList.remove('cnt'); delete t.dataset.n; });
    ans.classList.remove('ask', 'fast');
    $('#diHead', el).innerHTML = ['Сколько <em>будет</em>?', 'Считаем <em>по одной</em>', 'А если добавить ещё <em>+1</em>?', 'Используем <em>готовый ответ</em>'][s];
    $('#diCap', el).innerHTML = [
      '<div class="fcard">Сколько здесь единиц?</div>',
      '<div class="fcard">Посчитали по одной. Получилось <b>8</b>.</div>',
      '<div class="fcard">Добавили ещё одну. Сколько теперь?</div>',
      '<div class="fcard">Первые восемь уже посчитаны.<br><b>8 + 1 = 9</b> — пересчитывать их не нужно.</div>'
    ][s];
    if (s === 0) { ans.textContent = '?'; return; }
    if (s === 1) {
      if (fwd) { ans.textContent = '0'; for (let i = 0; i < 8; i++) { tiles[i].classList.add('cnt'); tiles[i].dataset.n = i + 1; ans.textContent = i + 1; await wait(380); if (!alive()) return; } }
      else { tiles.forEach((t, i) => { t.classList.add('cnt'); t.dataset.n = i + 1; }); ans.textContent = '8'; }
      return;
    }
    if (s === 2) { ans.textContent = '?'; ans.classList.add('ask'); return; }
    ans.textContent = '9'; if (fwd && s === 3) { void ans.offsetWidth; ans.classList.add('fast'); }
  }
};

/* ---------- перебор против ДП на поле 4 × 4 ---------- */
const G4 = DP.grid(G0.coins.slice(6).map(r => r.slice(0, 4)));
const S4 = DP.solve(G4, { start: 'bl', mode: 'max' });
const P4 = (() => { const out = [], go = (r, c, p) => { if (r === 0 && c === 3) { out.push(p); return; } if (c < 3) go(r, c + 1, p.concat([[r, c + 1]])); if (r > 0) go(r - 1, c, p.concat([[r - 1, c]])); }; go(3, 0, [[3, 0]]); return out; })();
const SUM4 = p => p.reduce((a, [r, c]) => a + G4.coins[r][c], 0);
W.brute = {
  init(el) {
    this.T = DP.task();
    const mk = id => { const sh = new Sheet($(id, el), { rows: 4, cols: 4, cw: 66, ch: 66, heads: false, look: 'board' }); sh.load(G4.coins); sh.cls(3, 0, 'st'); sh.cls(0, 3, 'fin'); sh.each(e => e.insertAdjacentHTML('beforeend', '<i class="vc"></i><small></small>')); return sh; };
    this.A = mk('#bfBa'); this.B = mk('#bfBb');
    this.best = P4.reduce((b, p) => SUM4(p) > SUM4(b) ? p : b, P4[0]);
  },
  leave() { this.T.stop(); },
  resetA() { const A = this.A; A.clearPaths(); A.each(e => { $('.vc', e).textContent = ''; }); },
  finalA() {
    const A = this.A; this.resetA(); const cnt = {};
    P4.forEach(p => { A.path(p, 'pth alt', false); p.forEach(([r, c]) => { cnt[r + ',' + c] = (cnt[r + ',' + c] || 0) + 1; }); });
    A.path(this.best, 'pth', false);
    A.each((e, r, c) => { $('.vc', e).textContent = '×' + cnt[r + ',' + c]; });
  },
  resetB() { const B = this.B; B.clear('got', 'wv'); B.load(G4.coins); B.each(e => { $('small', e).textContent = ''; }); },
  fillB(r, c) { const B = this.B, e = B.c(r, c); B.v(r, c, S4.val[r][c]); B.cls(r, c, 'got'); $('small', e).textContent = G4.coins[r][c]; },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), fwd = o.dir > 0 && !o.enter && !DP.reduced();
    const nP = $('#bfP', el), nS = $('#bfS', el), nM = $('#bfM', el), nC = $('#bfC', el), nF = $('#bfF', el);
    $('#bfHead', el).innerHTML = ['Перебор против <em>ДП</em>', 'Перебор: <em>20 путей</em>', 'ДП: <em>16 клеток</em>, по разу', 'А на настоящих <em>полях</em>?', 'Перебор — <em>часы</em>, ДП — <em>мгновенно</em>'][s];
    $('#bfNote', el).innerHTML = [
      'Возьмём кусочек нашего поля — <b>4 × 4</b>. Робот идёт из левой нижней клетки в правую верхнюю. Найдём максимальную сумму двумя способами.',
      'Перебор проходит <b>каждый путь</b> целиком и складывает все его монеты. Цифры в углах — сколько раз каждую клетку сложили: середину — <b>по 12 раз</b>.',
      'ДП считает <b>каждую клетку один раз</b>: сумма лучшего соседа + монета. Ответ тот же — <b>300</b>, а работы в разы меньше.',
      'Путей становится <b>невероятно много</b>, а клеток — всего N × N.',
      'Путей становится <b>невероятно много</b>, а клеток — всего N × N.'
    ][s];
    $$('.bf-c', el).forEach((c, i) => c.classList.toggle('act', (i === 0 && s === 1) || (i === 1 && s === 2)));
    // перебор
    if (s === 0) { this.resetA(); DP.setNum(nP, 0); DP.setNum(nS, 0); nM.textContent = '—'; }
    else if (s === 1 && fwd) {
      this.resetA(); const cnt = {}; let best = 0, prev = null;
      for (let i = 0; i < P4.length; i++) {
        const p = P4[i]; if (prev) prev.setAttribute('class', 'pth alt');
        prev = this.A.path(p, 'pth thin', false);
        p.forEach(([r, c]) => { const kk = r + ',' + c; cnt[kk] = (cnt[kk] || 0) + 1; $('.vc', this.A.c(r, c)).textContent = '×' + cnt[kk]; });
        best = Math.max(best, SUM4(p));
        DP.setNum(nP, i + 1); DP.setNum(nS, (i + 1) * 6); nM.textContent = best;
        await wait(190); if (!alive()) return;
      }
      prev.setAttribute('class', 'pth alt'); this.A.path(this.best, 'pth', true);
    } else { this.finalA(); DP.setNum(nP, 20); DP.setNum(nS, 120); nM.textContent = SUM4(this.best); }
    // ДП
    if (s < 2) { this.resetB(); DP.setNum(nC, 0); nF.textContent = '—'; }
    else if (s === 2 && fwd) {
      this.resetB(); let n = 0;
      for (const batch of DP.waveOrder(4, 'bl')) for (const [r, c] of batch) {
        this.fillB(r, c); const e = this.B.c(r, c); e.classList.remove('wv'); void e.offsetWidth; e.classList.add('wv');
        DP.setNum(nC, ++n); await wait(230); if (!alive()) return;
      }
      nF.textContent = S4.val[0][3];
    } else { this.resetB(); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) this.fillB(r, c); DP.setNum(nC, 16); nF.textContent = S4.val[0][3]; }
    // таблица
    $$('.bft [data-to]', el).forEach(b => { if (s === 3 && fwd) DP.countUp(b, +b.dataset.to, 1500); else DP.setNum(b, +b.dataset.to); });
  }
};

W.kim = DP.kim;

/* ---------- поле робота: что сравниваем и откуда ДП ---------- */
W.field = {
  init(el) {
    this.T = DP.task();
    this.sh = new Sheet($('#fldB', el), { rows: N0, cols: N0, cw: 58, ch: 58, heads: false, look: 'board' });
    this.sh.load(G0.coins); this.sh.cls(9, 0, 'st'); this.sh.cls(0, 9, 'fin'); this.sh.bot(9, 0);
    const rnd = DP.rng(42); this.paths = [];
    for (let t = 0; t < 4; t++) { const mv = [...'RRRRRRRRRUUUUUUUUU'].sort(() => rnd() - .5); let r = 9, c = 0; const p = [[r, c]]; mv.forEach(m => { if (m === 'R') c++; else r--; p.push([r, c]); }); this.paths.push(p); }
    this.sums = this.paths.map(p => p.reduce((a, [r, c]) => a + coin(r, c), 0));
  },
  leave() { this.T.stop(); },
  list(n) {
    const PC = ['#1F6FEB', '#2F855A', '#6B46C1', '#B7791F'], best = this.sums.slice(0, n).reduce((b, v, i, a) => v > a[b] ? i : b, 0);
    return `<div class="ptry">${this.paths.slice(0, n).map((p, j) => `<div class="${j === best && n > 1 ? 'pwin' : ''}"><span><i style="background:${PC[j]}"></i>путь ${j + 1}</span><b>${this.sums[j]}</b></div>`).join('')}${n > 1 ? `<div class="best"><span>лучший из ${n}</span><b>${this.sums[best]}</b></div>` : ''}</div>`;
  },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, side = $('#fldSide', el), fwd = o.dir > 0 && !o.enter && !DP.reduced();
    sh.clearPaths(); sh.clear('got', 'rk1', 'rk2', 'hot'); sh.bot(9, 0);
    $('#fldHead', el).innerHTML = ['Поле <em>робота</em>', 'Ходы: только <em>вправо</em> и <em>вверх</em>', 'Один путь — <em>одна сумма</em>', 'Сравниваем <em>суммы путей</em>', 'Путей — <em>48 620</em>', 'Посмотрим на <em>одну клетку</em>', 'Отсюда — <em>ДП</em>'][s];
    const MVS = '<div class="mvs"><div class="mv ok">→<small>вправо</small></div><div class="mv ok">↑<small>вверх</small></div><div class="mv no">↗<small>по диагонали</small></div><div class="mv no">←<small>влево</small></div><div class="mv no">↓<small>вниз</small></div><div class="mv no">↩<small>назад</small></div></div>';
    const drawn = n => this.paths.slice(0, n).forEach((p, i) => sh.path(p, 'pth alt a' + (i + 1), false));
    if (s === 0) { side.innerHTML = '<div class="fcard">Старт — <b>левая нижняя</b> клетка (монета 4), финиш — <b>правая верхняя</b> (29). По пути робот забирает каждую монету, мимо которой проходит.</div>'; return; }
    if (s === 1) { side.innerHTML = MVS + '<div class="fcard">По диагонали, влево, вниз и назад — <b>нельзя</b>. Только два хода.</div>'; return; }
    if (s === 2) {
      side.innerHTML = '<div class="wsum"><small>робот собрал на пути</small><b id="fldSum">0</b></div><div class="fcard">Робот прошёл одним путём и сложил все монеты по дороге. У каждого пути — <b>своя сумма</b>.</div>';
      const total = await DP.walkPath(sh, G0, this.paths[0], { animate: fwd, cls: 'pth alt a1', sum: $('#fldSum', el), alive, ms: 150 });
      if (!alive()) return;
      side.insertAdjacentHTML('beforeend', this.list(1)); return;
    }
    if (s === 3) {
      side.innerHTML = '<div class="fcard">Пройдём ещё двумя путями. Мы сравниваем <b>суммы разных путей</b> и ищем самую большую.</div><div id="fldList"></div>';
      drawn(1); $('#fldList', el).innerHTML = this.list(1);
      for (let i = 1; i < 3; i++) { sh.path(this.paths[i], 'pth alt a' + (i + 1), fwd); if (fwd) { await wait(1300); if (!alive()) return; } $('#fldList', el).innerHTML = this.list(i + 1); }
      return;
    }
    if (s === 4) {
      drawn(4);
      side.innerHTML = `<div class="pcount"><b id="fldCnt">0</b>путей всего</div>${this.list(4)}<div class="fcard">Чтобы точно найти лучший, пришлось бы сложить <b>все 48 620</b> путей. И одни и те же клетки складывались бы снова и снова.</div>`;
      if (fwd) DP.countUp($('#fldCnt', el), 48620, 1800); else DP.setNum($('#fldCnt', el), 48620);
      return;
    }
    // s 5–6: одна клетка
    sh.cls(8, 1, 'hot'); sh.cls(8, 0, 'rk1'); sh.cls(9, 1, 'rk2'); arrow(sh, [8, 0], [8, 1], 'a1'); arrow(sh, [9, 1], [8, 1], 'a2');
    side.innerHTML = s === 5
      ? `<div class="fcard">Возьмём клетку с монетой <b>71</b>. Сюда робот приходит только двумя способами: <b>слева</b> или <b>снизу</b> — каким бы путём он ни шёл до этого.${LGD([1, 'пришёл слева'], [2, 'пришёл снизу'])}</div><div class="fcard">Значит, лучшая сумма здесь = <b>лучшая из двух соседей + 71</b>. Неважно, как робот добрался до соседа, — важно, сколько он там собрал.</div>`
      : `<div class="fcard">Посчитаем лучшую сумму для <b>каждой клетки</b> — от старта к финишу. Каждая клетка — одна маленькая задача, и опирается она на уже посчитанных соседей.</div><div class="fcard dark">48 620 путей перебирать <b>не нужно</b>: всего 100 клеток — 100 маленьких задач.</div>`;
  }
};

/* ---------- два листа: монеты и суммы ---------- */
function twin(el, a, b) {
  const A = new Sheet($(a, el), { rows: N0, cols: N0, cw: 60, ch: 42, heads: true, hw: 30 });
  const B = new Sheet($(b, el), { rows: N0, cols: N0, cw: 66, ch: 42, heads: true, hw: 30, r0: 15 });
  A.load(G0.coins); A.cls(9, 0, 'st'); A.cls(0, 9, 'fin'); B.cls(9, 0, 'st'); B.cls(0, 9, 'fin');
  A.frame(0, 0, 9, 9); B.frame(0, 0, 9, 9);
  return { A, B };
}
const HL = ['hot', 'rk1', 'rk2', 'rk3', 'lose'];
const twinClean = (A, B) => { A.clear(...HL); B.clear(...HL); B.clearPaths(); };

/* ---------- края: по одной клетке ---------- */
const EDGE = [
  { head: 'Начинаем с <em>края</em>', cells: [] },
  { head: 'Старт: сразу берём <em>4</em>', cells: [[9, 0]] },
  { head: 'Вправо: <em>слева + монета</em>', cells: [[9, 1]], from: 'l' },
  { head: 'Ещё вправо: <em>29 + 87</em>', cells: [[9, 2]], from: 'l' },
  { head: 'И ещё: <em>116 + 84</em>', cells: [[9, 3]], from: 'l' },
  { head: 'Вся нижняя строка — <em>одно правило</em>', cells: [4, 5, 6, 7, 8, 9].map(c => [9, c]), from: 'l', run: true },
  { head: 'Вверх: <em>снизу + монета</em>', cells: [[8, 0]], from: 'd' },
  { head: 'Ещё вверх: <em>26 + 11</em>', cells: [[7, 0]], from: 'd' },
  { head: 'И ещё: <em>37 + 100</em>', cells: [[6, 0]], from: 'd' },
  { head: 'Весь первый столбец — <em>готов</em>', cells: [5, 4, 3, 2, 1, 0].map(r => [r, 0]), from: 'd', run: true }
];
const EDGE_TXT = [
  'Сверху — монеты из файла. Снизу — пустая таблица сумм: в каждую её клетку запишем, <b>сколько максимум</b> соберёт робот, если придёт сюда.',
  'Робот начал в левой нижней клетке и <b>сразу забрал</b> монету. Сумма здесь — просто эта монета.',
  'По нижней строке робот приходит в клетку только <b>слева</b>. Берём сумму слева и прибавляем монету этой клетки.',
  'Следующая клетка — то же самое действие: сумма слева + монета.',
  'И снова. Видишь закономерность?',
  'Дальше по строке — одно и то же. Числа <b>только растут</b>: мы всё время добавляем монеты.',
  'По первому столбцу робот поднимается вверх — приходит только <b>снизу</b>: сумма снизу + монета.',
  'Ещё одна клетка вверх — то же действие.',
  'И ещё. Каждая следующая опирается на уже посчитанную.',
  'Первый столбец готов. Края заполнены — осталась середина.'
];
W.edge = {
  init(el) { this.T = DP.task(); Object.assign(this, twin(el, '#edA', '#edB')); },
  leave() { this.T.stop(); },
  focus(cell, fromKind) {
    const { A, B } = this, [r, c] = cell;
    A.cls(r, c, 'rk3'); B.cls(r, c, 'hot');
    if (fromKind) { const f = fromKind === 'l' ? [r, c - 1] : [r + 1, c]; B.cls(f[0], f[1], 'rk1'); arrow(B, f, cell, 'a1'); }
  },
  eq(cell, fromKind) {
    const [r, c] = cell, m = coin(r, c), v = V0[r][c];
    if (!fromKind) return `<span class="eq">сумма = <span class="k3">${m}</span></span>${LGD([3, 'монета старта'])}`;
    const f = fromKind === 'l' ? V0[r][c - 1] : V0[r + 1][c];
    return `<span class="eq"><span class="k1">${f}</span> + <span class="k3">${m}</span> = <b>${v}</b></span>${LGD([1, fromKind === 'l' ? 'сумма слева' : 'сумма снизу'], [3, 'монета'])}`;
  },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), { A, B } = this, P = EDGE[s], fwd = o.dir > 0 && !o.enter && !DP.reduced();
    twinClean(A, B); B.blank(0, 0, N0);
    EDGE.slice(0, s).forEach(p => p.cells.forEach(([r, c]) => B.v(r, c, V0[r][c])));
    $('#edHead', el).innerHTML = P.head;
    const side = $('#edSide', el), card = eq => `<div class="fcard">${EDGE_TXT[s]}<div class="eqh">${eq || ''}</div></div>`;
    if (!P.cells.length) { side.innerHTML = card(); return; }
    if (P.run) {
      const last = P.cells[P.cells.length - 1];
      side.innerHTML = '';
      for (const cell of P.cells) {
        if (fwd) { twinClean(A, B); this.focus(cell, P.from); const h = $('.eqh', side); if (h) h.innerHTML = this.eq(cell, P.from); else side.innerHTML = card(this.eq(cell, P.from)); }
        B.v(cell[0], cell[1], V0[cell[0]][cell[1]]);
        if (fwd) { B.pop(cell[0], cell[1], '+' + coin(cell[0], cell[1])); await wait(520); if (!alive()) return; }
      }
      twinClean(A, B); side.innerHTML = card(this.eq(last, P.from)); return;
    }
    const cell = P.cells[0];
    this.focus(cell, P.from); B.v(cell[0], cell[1], V0[cell[0]][cell[1]]);
    if (fwd) B.pop(cell[0], cell[1], '+' + coin(cell[0], cell[1]));
    side.innerHTML = card(this.eq(cell, P.from));
  }
};

/* ---------- центр: по шагам ---------- */
const EDGE_ALL = EDGE.flatMap(p => p.cells);
const ROW24 = [4, 5, 6, 7, 8, 9].map(c => [8, c]);
const CE = [
  { head: 'Середина: в клетку — <em>двумя путями</em>', filled: [] },
  { head: 'B24: откуда можно <em>прийти</em>?', cell: [8, 1], mode: 'cand', filled: [] },
  { head: 'Берём <em>большую</em> сумму', cell: [8, 1], mode: 'pick', filled: [] },
  { head: 'Плюс монета: <em>B24 = 100</em>', cell: [8, 1], mode: 'add', filled: [] },
  { head: 'C24: <em>то же самое</em>', cell: [8, 2], mode: 'add', filled: [[8, 1]] },
  { head: 'D24: <em>и снова</em>', cell: [8, 3], mode: 'add', filled: [[8, 1], [8, 2]] },
  { head: 'Вся строка 24 — <em>одно правило</em>', run: 'row', filled: [[8, 1], [8, 2], [8, 3]] },
  { head: 'Так — все <em>81</em> клетку', run: 'wave', filled: [[8, 1], [8, 2], [8, 3], ...ROW24] },
  { head: 'Ответ — в <em>правом верхнем</em> углу', run: 'all', filled: [] }
];
const CE_TXT = {
  0: 'Края готовы. В остальные клетки робот может прийти <b>двумя</b> способами — слева или снизу. Нам нужен лучший.',
  1: 'В B24 робот приходит либо <b>слева</b>, либо <b>снизу</b>. Суммы соседей уже посчитаны — смотрим на них.',
  2: 'Нужен максимум — значит, робот пришёл оттуда, где сумма <b>больше</b>. Здесь — снизу.',
  3: 'Осталось прибавить монету самой клетки — она в верхней таблице.',
  4: 'Соседняя клетка: из 100 или из 116? Берём большую и прибавляем монету.',
  5: 'Каждая клетка — одна маленькая задача: сравнить двух соседей и прибавить монету.',
  6: 'Одно и то же правило для всей строки: <b>МАКС(слева; снизу) + монета</b>.',
  7: 'Строка за строкой, снизу вверх. 81 маленькая задача — и ни одного перебора путей.',
  8: 'В правой верхней клетке — максимум, который можно собрать на пути <b>из левой нижней</b>.'
};
W.center = {
  init(el) { this.T = DP.task(); Object.assign(this, twin(el, '#ceA', '#ceB')); },
  leave() { this.T.stop(); },
  show(cell, mode) {
    const { A, B } = this, [r, c] = cell, l = [r, c - 1], d = [r + 1, c], lv = V0[r][c - 1], dv = V0[r + 1][c];
    B.cls(r, c, 'hot'); B.cls(...l, 'rk1'); B.cls(...d, 'rk2');
    const a1 = arrow(B, l, cell, 'a1'), a2 = arrow(B, d, cell, 'a2');
    if (mode !== 'cand') { const lose = lv >= dv ? d : l; B.cls(...lose, 'lose'); (lv >= dv ? a2 : a1).classList.add('lose'); }
    if (mode === 'add') A.cls(r, c, 'rk3');
    B.v(r, c, mode === 'add' ? V0[r][c] : '?');
  },
  eq(cell, mode) {
    const [r, c] = cell, lv = V0[r][c - 1], dv = V0[r + 1][c], m = coin(r, c);
    const lg = LGD([1, 'сумма слева'], [2, 'сумма снизу'], [3, 'монета']);
    if (mode === 'cand') return `<span class="eq"><span class="k1">${lv}</span> или <span class="k2">${dv}</span>?</span>${lg}`;
    if (mode === 'pick') return `<span class="eq">МАКС(<span class="k1">${lv}</span>; <span class="k2">${dv}</span>) = <b>${Math.max(lv, dv)}</b></span>${lg}`;
    return `<span class="eq">МАКС(<span class="k1">${lv}</span>; <span class="k2">${dv}</span>) + <span class="k3">${m}</span> = <b>${V0[r][c]}</b></span>${lg}`;
  },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), { A, B } = this, P = CE[s], fwd = o.dir > 0 && !o.enter && !DP.reduced();
    twinClean(A, B); B.blank(0, 0, N0);
    EDGE_ALL.forEach(([r, c]) => B.v(r, c, V0[r][c]));
    P.filled.forEach(([r, c]) => B.v(r, c, V0[r][c]));
    $('#ceHead', el).innerHTML = P.head;
    const side = $('#ceSide', el), card = eq => `<div class="fcard">${CE_TXT[s]}<div class="eqh">${eq || ''}</div></div>`;
    if (s === 0) { side.innerHTML = card(); return; }
    if (P.cell) {
      this.show(P.cell, P.mode); side.innerHTML = card(this.eq(P.cell, P.mode));
      if (fwd && P.mode === 'add') B.pop(P.cell[0], P.cell[1], '+' + coin(P.cell[0], P.cell[1]));
      return;
    }
    if (P.run === 'row') {
      const last = ROW24[ROW24.length - 1];
      for (const cell of ROW24) {
        if (fwd) { twinClean(A, B); this.show(cell, 'add'); const h = $('.eqh', side); if (h && cell !== ROW24[0]) h.innerHTML = this.eq(cell, 'add'); else side.innerHTML = card(this.eq(cell, 'add')); B.pop(cell[0], cell[1], '+' + coin(cell[0], cell[1])); await wait(650); if (!alive()) return; }
        B.v(cell[0], cell[1], V0[cell[0]][cell[1]]);
      }
      twinClean(A, B); side.innerHTML = card(this.eq(last, 'add')); return;
    }
    const rest = []; for (let r = 7; r >= 0; r--) for (let c = 1; c < N0; c++) rest.push([r, c]);
    if (P.run === 'wave') {
      side.innerHTML = card();
      if (fwd) { const order = DP.waveOrder(N0, 'bl').map(b => b.filter(([r, c]) => r < 8 && c > 0)).filter(b => b.length); await DP.wave(B, order, (r, c) => B.v(r, c, V0[r][c]), alive, 140); }
      else rest.forEach(([r, c]) => B.v(r, c, V0[r][c]));
      return;
    }
    ROW24.concat(rest, [[8, 1], [8, 2], [8, 3]]).forEach(([r, c]) => B.v(r, c, V0[r][c]));
    B.cls(0, 9, 'hot');
    side.innerHTML = card('<span class="eq">= <b>1133</b></span>') + '<div class="kpi"><b>1133</b><span>100 маленьких задач вместо 48 620 путей</span></div>';
  }
};

/* ---------- робот проходит путь ---------- */
W.walk = {
  init(el) {
    this.T = DP.task(); this.el = el;
    this.sh = new Sheet($('#wkB', el), { rows: N0, cols: N0, cw: 60, ch: 60, heads: false, look: 'board' });
    this.sh.load(G0.coins); this.sh.cls(9, 0, 'st'); this.sh.cls(0, 9, 'fin');
    $$('[data-run]', el).forEach(b => b.addEventListener('click', e => { e.currentTarget.blur(); this.run(b.dataset.run, true); }));
  },
  leave() { this.T.stop(); },
  step(el, s, o) {
    this.T.stop();
    if (s === 0) { this.sh.clearPaths(); this.sh.clear('got'); this.sh.bot(9, 0); $('#wkSum', el).textContent = '0'; $('#wkTrail', el).innerHTML = ''; $('#wkHead', el).innerHTML = 'Каким путём шёл <em>робот</em>?'; $('#wkSumBox', el).classList.remove('min'); return; }
    this.run(s === 1 ? 'max' : 'min', o.dir > 0 && !o.enter);
  },
  run(mode, animate) {
    const el = this.el, S = mode === 'max' ? S0 : S0n, k = this.T.next();
    $('#wkSumBox', el).classList.toggle('min', mode === 'min');
    $('#wkLbl', el).textContent = mode === 'max' ? 'собрал максимум' : 'собрал минимум';
    $('#wkHead', el).innerHTML = mode === 'max' ? 'Самый <em>богатый</em> путь' : 'Самый <em>бедный</em> путь';
    $$('[data-run]', el).forEach(b => b.classList.toggle('on', b.dataset.run === mode));
    DP.walkPath(this.sh, G0, S.path, { animate, cls: mode === 'min' ? 'pth min' : 'pth', min: mode === 'min', sum: $('#wkSum', el), trail: $('#wkTrail', el), alive: () => this.T.alive(k), ms: 260 });
  }
};

/* ---------- LibreOffice ---------- */
const fOf = (R, C) => {
  const r = R - 15, row = R + 1, top = r + 1, col = DP.colName(C), L = DP.colName(C - 1);
  if (r === 9 && C === 0) return ['={A10}', [[9, 0]]];
  if (r === 9) return [`={${L}${row}}+{${col}${top}}`, [[R, C - 1], [r, C]]];
  if (C === 0) return [`={A${row + 1}}+{A${top}}`, [[R + 1, 0], [r, 0]]];
  return [`=МАКС({${L}${row}};{${col}${row + 1}})+{${col}${top}}`, [[R, C - 1], [R + 1, C], [r, C]]];
};
function loSheet(host, file = '18-0.xls') {
  const sh = new Sheet(host, { rows: 25, cols: 10, cw: 66, ch: 26, heads: true, chrome: true, file });
  sh.load(G0.coins);
  return sh;
}
const loDress = sh => { sh.clearFrames(); sh.frame(0, 0, 9, 9); sh.frame(15, 0, 24, 9); [[9, 0], [24, 0]].forEach(([r, c]) => sh.cls(r, c, 'st')); [[0, 9], [15, 9]].forEach(([r, c]) => sh.cls(r, c, 'fin')); };
const loVals = (sh, S, cells) => cells.forEach(([r, c]) => sh.v(15 + r, c, S.val[r][c]));
const allCells = () => { const o = []; for (let r = 0; r < N0; r++) for (let c = 0; c < N0; c++) o.push([r, c]); return o; };
const hoverFx = (sh, ok, min = () => false) => sh.onHover((R, C) => {
  if (R === null || !ok()) return;
  if (R >= 15 && sh.get(R, C) !== '') { const [f, refs] = fOf(R, C); sh.sel(R, C); sh.fx(min() ? f.replace('МАКС', 'МИН') : f, refs); }
  else if (R < 10) { sh.sel(R, C); sh.fx(String(G0.coins[R][C]), []); }
});
W.loprep = {
  init(el) { this.sh = loSheet($('#lpS', el)); },
  step(el, s) {
    const sh = this.sh, tb = $$('.lo-tb u', el);
    sh.clearFrames(); sh.clear('st', 'fin'); sh.unsel(); tb.forEach(u => u.classList.remove('on'));
    if (s === 1) { sh.sel(0, 0, 9, 9); tb[9].classList.add('on'); }
    if (s >= 1) sh.frame(0, 0, 9, 9);
    if (s === 2) { tb[2].classList.add('on'); sh.frame(15, 0, 24, 9, 'fr ghost'); sh.sel(15, 0); }
    if (s >= 3) { sh.frame(15, 0, 24, 9); loDress(sh); }
  }
};
W.loform = {
  init(el) {
    this.T = DP.task(); this.sh = loSheet($('#lfS', el)); loDress(this.sh); this.s = 0;
    hoverFx(this.sh, () => this.s >= 1);
  },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, anim = o.dir > 0 && !o.enter && !DP.reduced();
    this.s = s; sh.blank(15, 0, N0); sh.refs([]); sh.fx(''); sh.unsel();
    const sets = [[], [[9, 0]], [[9, 0], [9, 1]], [], [], [], []];
    for (let c = 0; c < N0; c++) sets[3].push([9, c]);
    sets[4] = sets[3].concat([...Array(9)].map((_, i) => [8 - i, 0]));
    sets[5] = sets[4].concat([[8, 1]]);
    sets[6] = allCells();
    const heads = ['Три формулы', 'Старт: <em>просто монета</em>', 'Вправо: <em>слева + монета</em>', 'Растягиваем <em>вправо</em>', 'Вверх: <em>снизу + монета</em>', 'Центр: <em>МАКС</em>', 'Растягиваем <em>вверх и вправо</em>'];
    const notes = [
      '<div class="fcard">Сверху — монеты из файла, снизу — пустая рамка для сумм. Заполняем её формулами.</div>',
      '<div class="fcard">В A25 — просто ссылка на монету: <span class="mono">=A10</span>. Сюда робот пришёл первым ходом.</div>',
      '<div class="fcard"><span class="mono">=A25+B10</span> — <b>сумма слева</b> из нижней таблицы + <b>монета</b> из верхней.</div>',
      '<div class="fcard">Тянем за квадратик в углу — формула одинаковая по всей строке: всегда <b>слева + из верхней</b>.</div>',
      '<div class="fcard"><span class="mono">=A25+A9</span> — сумма <b>снизу</b> + монета. Тянем вверх: числа должны <b>расти</b>.</div>',
      '<div class="fcard">Компьютер сам выбирает, откуда выгоднее прийти: <span class="mono">=МАКС(A24;B25)+B9</span>.</div>',
      '<div class="fcard">Два движения: B24 тянем вверх до B16, потом весь столбик — вправо до J. Ответ — в <b>J16</b>.</div><div class="kpi"><b>1133</b><span>максимум</span></div>'
    ];
    $('#lfHead', el).innerHTML = heads[s]; $('#lfSide', el).innerHTML = notes[s]; $('#lfEye', el).textContent = s ? `Формулы · шаг ${s} из 6` : 'Формулы';
    const prev = sets[s - 1] || [];
    loVals(sh, S0, anim ? prev : sets[s]);
    const show = (R, C) => { const [f, refs] = fOf(R, C); sh.sel(R, C); sh.fx(f, refs); };
    if (s === 1) { sh.sel(24, 0); if (anim) await sh.typeFx('={A10}', [[9, 0]], alive); else sh.fx('={A10}', [[9, 0]]); loVals(sh, S0, sets[1]); }
    if (s === 2) { sh.sel(24, 1); const [f, r] = fOf(24, 1); if (anim) await sh.typeFx(f, r, alive); else sh.fx(f, r); if (!alive()) return; loVals(sh, S0, sets[2]); }
    if (s === 3) { if (anim) { show(24, 1); await wait(300); await sh.drag(24, 1, 24, 9, (rr, cc) => { if (cc !== null) sh.v(24, cc, S0.val[9][cc]); }, alive); if (!alive()) return; } loVals(sh, S0, sets[3]); show(24, 9); }
    if (s === 4) { sh.sel(23, 0); const [f, r] = fOf(23, 0); if (anim) { await sh.typeFx(f, r, alive); if (!alive()) return; sh.v(23, 0, S0.val[8][0]); await wait(300); await sh.drag(23, 0, 15, 0, rr => { if (rr !== null) sh.v(rr, 0, S0.val[rr - 15][0]); }, alive); if (!alive()) return; } loVals(sh, S0, sets[4]); show(15, 0); }
    if (s === 5) { sh.sel(23, 1); const [f, r] = fOf(23, 1); if (anim) await sh.typeFx(f, r, alive); else sh.fx(f, r); if (!alive()) return; loVals(sh, S0, sets[5]); }
    if (s === 6) {
      if (anim) {
        show(23, 1); await wait(250);
        await sh.drag(23, 1, 15, 1, rr => { if (rr !== null) sh.v(rr, 1, S0.val[rr - 15][1]); }, alive, 60); if (!alive()) return;
        sh.sel(15, 1, 23, 1); await wait(300);
        const fl = $('.lo-sel', sh.el); fl.classList.add('dragging');
        for (let c = 2; c < N0; c++) { sh.sel(15, 1, 23, c, true); for (let r = 0; r < 9; r++) sh.v(15 + r, c, S0.val[r][c]); await wait(110); if (!alive()) return; }
        fl.classList.remove('dragging');
        sh.pop(15, 9, '1133');
      }
      loVals(sh, S0, sets[6]); show(15, 9);
    }
  }
};

/* ---------- частая ошибка ---------- */
W.mistake = {
  init(el) {
    const wrong = [4], good = [];
    for (let k = 0; k < 9; k++) wrong.push(G0.coins[9 - k][0] + G0.coins[8 - k][0]);
    for (let r = 9; r >= 0; r--) good.push(S0.val[r][0]);
    const col = arr => arr.map((v, i) => `<span class="${i ? (v < arr[i - 1] ? 'down' : 'up') : ''}" style="transition-delay:${i * 90}ms">${v}</span>`).join('');
    $('#misBad', el).innerHTML = col(wrong); $('#misGood', el).innerHTML = col(good);
  },
  step(el, s) { $('#misBad', el).classList.toggle('on', s >= 1); $('#misGood', el).classList.toggle('on', s >= 2); }
};

/* ---------- МАКС → МИН ---------- */
W.replace = {
  init(el) { this.T = DP.task(); this.sh = loSheet($('#rpS', el)); loDress(this.sh); this.s = 0; hoverFx(this.sh, () => true, () => this.s >= 2); },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, anim = o.dir > 0 && !o.enter && !DP.reduced();
    const dlg = $('#rpDlg', el), F = $('#rpF', el), R = $('#rpR', el), done = $('#rpDone', el);
    const fx = mode => { const [f, r] = fOf(15, 9); sh.sel(15, 9); sh.fx(mode === 'min' ? f.replace('МАКС', 'МИН') : f, r); };
    dlg.classList.toggle('on', s >= 1 && s <= 2);
    done.classList.toggle('on', s === 2 && !anim);
    $('#rpHead', el).innerHTML = ['А теперь <em>минимум</em>', 'Найти <em>МАКС</em>, заменить на <em>МИН</em>', 'Минимум: <em>522</em>', 'Ответ: <em>1133 522</em>'][s];
    const target = s >= 2 ? 'min' : 'max'; this.s = s;
    if (s !== 2 || !anim) { loVals(sh, target === 'min' ? S0n : S0, allCells()); fx(target); }
    if (s >= 2) sh.cls(15, 9, 'hot'); else sh.cls(15, 9, 'hot', false);
    if (s === 1) {
      if (anim) { F.textContent = ''; R.textContent = ''; for (const ch of 'МАКС') { F.textContent += ch; await wait(110); if (!alive()) return; } await wait(200); for (const ch of 'МИН') { R.textContent += ch; await wait(110); if (!alive()) return; } }
      else { F.textContent = 'МАКС'; R.textContent = 'МИН'; }
    }
    if (s === 2) {
      F.textContent = 'МАКС'; R.textContent = 'МИН';
      if (anim) {
        const go = $('#rpGo', el); go.classList.remove('press'); void go.offsetWidth; go.classList.add('press');
        await wait(400); if (!alive()) return; done.classList.add('on');
        for (let r = 9; r >= 0; r--) { for (let c = 0; c < N0; c++) { const e = sh.v(15 + r, c, S0n.val[r][c]); e.classList.remove('chgd'); void e.offsetWidth; e.classList.add('chgd'); } await wait(60); if (!alive()) return; }
        fx('min'); await wait(600); if (!alive()) return; dlg.classList.remove('on');
      }
    }
  }
};

/* ---------- стены: разметка ---------- */
const WALL_CELLS = (() => {
  const yl = [], or = [];
  for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) {
    if (c > 0 && DP.blocked(G87, r, c, r, c - 1)) yl.push([r, c]);
    if (r > 0 && DP.blocked(G87, r, c, r - 1, c)) or.push([r, c]);
  }
  return { yl, or };
})();
function wallSheet(host, o = {}) {
  const sh = new Sheet(host, Object.assign({ rows: 16, cols: 16, cw: 41, ch: 33, heads: true, hw: 30, chrome: !!o.chrome, file: '18-87.xls' }, o));
  sh.load(G87.coins); sh.walls(G87);
  return sh;
}
W.wprep = {
  init(el) { this.sh = wallSheet($('#wpS', el), { cw: 46, ch: 42 }); },
  step(el, s, o) {
    const sh = this.sh;
    sh.clear('st', 'fin', 'y', 'o', 'red', 'gone', 'both'); sh.load(G87.coins);
    if (s >= 1) { sh.cls(0, 0, 'st'); sh.cls(15, 15, 'fin'); }
    if (s >= 2) { for (let r = 1; r < 16; r++) sh.cls(r, 0, 'y'); for (let c = 1; c < 16; c++) sh.cls(0, c, 'o'); }
    if (s >= 3) WALL_CELLS.yl.forEach(([r, c]) => sh.cls(r, c, 'y'));
    if (s >= 4) WALL_CELLS.or.forEach(([r, c]) => sh.cls(r, c, 'o'));
    if (s >= 4) sh.cls(9, 0, 'both');
    if (s >= 5) M87.dead.forEach(k => { const [r, c] = k.split(',').map(Number); sh.cls(r, c, 'red'); });
    if (s >= 6) M87.dead.forEach(k => { const [r, c] = k.split(',').map(Number); sh.cls(r, c, 'gone'); });
    $$('#wpLeg .ml', el).forEach(m => { const kk = +m.dataset.k; m.classList.toggle('off', s < kk); m.classList.toggle('on', s === kk || (kk === 2 && (s === 3 || s === 4))); });
    $('#wpHead', el).innerHTML = ['Разметка <em>уголочком</em>', 'Старт и <em>финиш</em>', 'Две линии от <em>старта</em>', 'Ещё <em>стена слева</em>', 'Ещё <em>стена сверху</em>', 'Цвета пересеклись — <em>мёртвая зона</em>', 'Мёртвую зону <em>удаляем</em>'][s];
    $('#wpNote', el).innerHTML = [
      'Стены — толстые линии. Робот ходит вправо и вниз и сквозь стену пройти не может.',
      'Откуда идём — серым (A1), куда — зелёным (P16).',
      'От старта проводим две линии: столбец A — <b>жёлтый</b> (слева внешняя стена), строка 1 — <b>оранжевая</b> (сверху стена).',
      'У жёлтых стена <b>слева</b>. Ищем такие же клетки: O4–O10 — справа от вертикальной стены.',
      'У оранжевых стена <b>сверху</b>. Такие же: A10–D10 и J11–N11 — под стенами.',
      'В A10 оранжевый залез на жёлтый. Робот ходит только вправо и вниз — в область A10:D16 он <b>никогда не попадёт</b>.',
      'Выделяем красную зону и жмём <kbd>Delete</kbd>. Закрасить мало — числа должны исчезнуть.'
    ][s];
  }
};

/* ---------- стены: исправляем формулы ---------- */
const FR0 = 1, FC0 = 8, FROWS = 12, FCOLS = 8;   // фрагмент: строки задачи 2–13, столбцы I–P
const DEAD = M87.dead;
const YL = WALL_CELLS.yl.filter(([r, c]) => !DEAD.has(keyOf(r, c))), OR = WALL_CELLS.or.filter(([r, c]) => !DEAD.has(keyOf(r, c)));
const solveResp = set => DP.solve(G87, { start: 'tl', mode: 'max', skip: DEAD, respect: (r, c) => set.has(keyOf(r, c)) });
const FIX = (() => {
  const s0 = new Set(), s2 = new Set([keyOf(3, 14)]), s3 = new Set(YL.map(([r, c]) => keyOf(r, c))), s4 = new Set([...s3, ...OR.map(([r, c]) => keyOf(r, c))]);
  return [s0, s0, s2, s3, s4].map(solveResp);
})();
W.wfix = {
  init(el) {
    this.T = DP.task();
    this.sh = new Sheet($('#wfS', el), { rows: FROWS, cols: FCOLS, cw: 80, ch: 42, heads: true, chrome: true, file: '18-87.xls', r0: 18, c0: 8 });
    this.sh.walls(DP.subGrid(G87, FR0, FC0, FROWS, FCOLS));
    $$('.wl.out', this.sh.el).forEach(e => e.remove());
    this.last = null;
  },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, S = FIX[s], anim = o.dir > 0 && !o.enter;
    sh.refs([]); sh.clear('y', 'o', 'hot', 'chgd');
    const L = (r, c) => [r - FR0, c - FC0];
    YL.forEach(([r, c]) => { const [a, b] = L(r, c); if (a >= 0 && a < FROWS && b >= 0 && b < FCOLS) sh.cls(a, b, 'y'); });
    OR.forEach(([r, c]) => { const [a, b] = L(r, c); if (a >= 0 && a < FROWS && b >= 0 && b < FCOLS) sh.cls(a, b, 'o'); });
    for (let a = 0; a < FROWS; a++) for (let b = 0; b < FCOLS; b++) {
      const v = S.val[a + FR0][b + FC0], e = sh.v(a, b, v);
      if (anim && this.last && this.last.val[a + FR0][b + FC0] !== v) { e.classList.remove('chgd'); void e.offsetWidth; e.classList.add('chgd'); }
    }
    this.last = S;
    $$('.wl', sh.el).forEach(w => w.classList.remove('hot'));
    const head = $('#wfHead', el), line = $('#wfLine', el), note = $('#wfNote', el);
    const ref = (r, c) => sh.name(r - FR0, c - FC0);
    if (s === 0) {
      sh.unsel(); sh.fx('');
      head.innerHTML = 'Формулы <em>не видят</em> стен';
      line.innerHTML = '<small>во всех клетках сейчас</small>=МАКС(слева; сверху)+монета';
      note.innerHTML = 'Мы растянули обычные формулы, но стены формула не замечает: она берёт сумму <b>из-за стены</b>, как будто робот прошёл насквозь.';
      return;
    }
    if (s === 1) {
      const [a, b] = L(3, 14); sh.sel(a, b); sh.fx(`=МАКС({${ref(3, 13)}};{${ref(2, 14)}})+{O4}`, [[a, b - 1], [a - 1, b]]);
      $$('.wl', sh.el).forEach(w => { if (+w.getAttribute('x1') === sh.x(b) && w.getAttribute('x1') === w.getAttribute('x2')) w.classList.add('hot'); });
      head.innerHTML = 'O21 смотрит <em>за стену</em>';
      line.innerHTML = `<small>жёлтая клетка O21 · стена слева</small>=МАКС(<span class="k1">${ref(3, 13)}</span>; <span class="k2">${ref(2, 14)}</span>)+O4`;
      note.innerHTML = `<b>${ref(3, 13)}</b> — слева, за стеной. Оттуда робот прийти не может. Значит, её надо убрать.`;
      return;
    }
    if (s === 2) {
      const [a, b] = L(3, 14); sh.sel(a, b); sh.fx(`={${ref(2, 14)}}+{O4}`, [[a - 1, b]]); sh.cls(a, b, 'hot');
      head.innerHTML = 'Убираем ссылку <em>из-за стены</em>';
      line.innerHTML = `<small>было → стало</small><s>=МАКС(${ref(3, 13)}; </s><span class="k1">${ref(2, 14)}</span><s>)</s>+O4 → =<span class="k1">${ref(2, 14)}</span>+O4`;
      note.innerHTML = 'Жёлтая клетка берёт значение <b>только сверху</b>. Формула обновилась — и все суммы ниже пересчитались сами.';
      return;
    }
    if (s === 3) {
      const [a, b] = L(3, 14);
      if (anim) { sh.sel(a, b); await wait(250); await sh.drag(a, b, a + 6, b, () => {}, alive, 90); if (!alive()) return; }
      sh.sel(a, b, a + 6, b); sh.fx(`={${ref(8, 14)}}+{O10}`, [[a + 5, b]]);
      head.innerHTML = 'Растягиваем <em>вниз</em> по жёлтым';
      line.innerHTML = '<small>O21 … O27</small>=сверху + монета';
      note.innerHTML = 'У всех клеток справа от стены формула одна и та же — растягиваем её вниз до конца стены.';
      return;
    }
    const [a, b] = L(10, 9); sh.sel(a, b, a, b + 4); sh.fx(`={${ref(10, 8)}}+{J11}`, [[a, b - 1]]);
    $$('.wl', sh.el).forEach(w => { if (w.getAttribute('y1') === w.getAttribute('y2') && +w.getAttribute('y1') === sh.y(a)) w.classList.add('hot'); });
    head.innerHTML = 'Оранжевые: <em>только слева</em>';
    line.innerHTML = `<small>J28 … N28 · стена сверху</small><s>=МАКС(</s><span class="k1">${ref(10, 8)}</span><s>; ${ref(9, 9)})</s>+J11 → =<span class="k1">${ref(10, 8)}</span>+J11`;
    note.innerHTML = 'Под горизонтальной стеной — наоборот: сверху прийти нельзя, берём <b>только слева</b> и растягиваем вправо.';
    $('#wfAns', el).textContent = DP.fmt(S.val[15][15]);
  }
};

/* ---------- ответ со стенами ---------- */
W.ans2 = {
  init(el) {
    this.T = DP.task(); this.el = el;
    this.sh = wallSheet($('#a2S', el), { cw: 46, ch: 42 });
    DP.paintMarks(this.sh, G87, 'tl', { sol: S87, ends: S87.ends });
    M87.dead.forEach(k => { const [r, c] = k.split(',').map(Number); this.sh.cls(r, c, 'gone'); });
  },
  leave() { this.T.stop(); },
  step(el, s, o) {
    const k = this.T.next(), sh = this.sh, anim = o.dir > 0 && !o.enter;
    sh.clearPaths(); sh.clear('got');
    $('#a2Head', el).innerHTML = ['Робот обходит <em>стены</em>', 'Максимум: <em>2343</em>', 'Минимум: <em>1140</em>', 'Ответ: <em>2343 1140</em>'][s];
    if (s === 0) { sh.bot(0, 0); $('#a2Sum', el).textContent = '0'; $('#a2Box', el).classList.remove('min'); return; }
    const mode = s === 2 ? 'min' : 'max', S = mode === 'min' ? S87n : S87;
    $('#a2Box', el).classList.toggle('min', mode === 'min'); $('#a2Lbl', el).textContent = mode === 'min' ? 'минимум' : 'максимум';
    if (s === 3) { sh.path(S87.path, 'pth', false); sh.path(S87n.path, 'pth min', false); sh.bot(15, 15); DP.setNum($('#a2Sum', el), 2343); $('#a2Box', el).classList.remove('min'); return; }
    DP.walkPath(sh, G87, S.path, { animate: anim, cls: mode === 'min' ? 'pth min' : 'pth', min: mode === 'min', sum: $('#a2Sum', el), alive: () => this.T.alive(k), ms: 170 });
  }
};

/* ---------- песочница ---------- */
W.sandbox = DP.sandbox({ n: 7, cw: 76, seed: 5, start: 'tl', walls: { v: [[2, 0, 2]], h: [[3, 3, 6]] } });

/* ---------- квиз ---------- */
W.quiz = DP.quiz([
  { q: 'Робот ходит вправо и вверх из левой нижней клетки. Откуда он может прийти в клетку?', opts: ['Слева или снизу', 'Справа или сверху', 'Слева или сверху', 'Из любой соседней'], a: 0, ex: 'Ход вправо приводит в клетку <b>слева</b>, ход вверх — <b>снизу</b>. Поэтому сравниваем эти две соседние суммы.' },
  { q: 'Формула для клетки в центре таблицы сумм (максимум)?', opts: ['МАКС(слева; снизу) + монета из верхней таблицы', 'МАКС(слева; снизу) + монета из нижней таблицы', 'СУММ(слева; снизу)', 'слева + снизу + монета'], a: 0, ex: 'Выбираем лучший из двух способов прийти и прибавляем монету этой клетки — она лежит в <b>верхней</b> таблице.' },
  { q: 'Растянул формулу по первому столбцу, а там 109, 73, 120… Что не так?', opts: ['Обе ссылки взяты из верхней таблицы', 'Всё правильно', 'Нужно было МИН вместо МАКС', 'Не та рамка'], a: 0, ex: 'Суммы могут только <b>расти</b>. Если падают — одна ссылка должна быть на сумму из нижней таблицы, а взяли монету.' },
  { q: 'Максимум посчитан. Как быстрее всего получить минимум?', opts: ['Ctrl+H: заменить МАКС на МИН во всех формулах', 'Пересчитать всю таблицу вручную', 'Отсортировать таблицу', 'Взять самое маленькое число таблицы'], a: 0, ex: 'Единственное отличие — МАКС → МИН. «Найти и заменить» меняет все 81 формулу за секунду.' },
  { q: 'Робот идёт вправо и вниз. У клетки стена слева. Откуда берём сумму?', opts: ['Только сверху', 'Только слева', 'МАКС из обоих', 'Ниоткуда — удаляем'], a: 0, ex: 'Слева стена — оттуда робот не придёт. Остаётся одна соседняя: <b>сверху</b>. Это жёлтые клетки.' },
  { q: 'Максимум 1133, минимум 522. В условии: «сначала максимальную, затем минимальную». Что пишем?', opts: ['1133 522', '522 1133', '1133', '1655'], a: 0, ex: 'Оба числа и в том порядке, который просят. Перепутаешь порядок — <b>0 баллов</b>.' }
]);

window.DECK = { sections: { 1: 'Идея ДП', 2: 'Задание', 3: 'По клеткам', 4: 'LibreOffice', 5: 'Стены', 6: 'Проверь себя' }, key: 'ion:interactive:18-1:v2', prefix: 'ion18_1', widgets: W };
})();
