/* ion_inf · №18 часть 2 — виджеты урока */
(() => {
'use strict';
const { $, $$, wait, Sheet } = DP;
const W = {};
const K = (r, c) => r + ',' + c;
const mk = (seed, n) => { const r = DP.rng(seed * 101); return [...Array(n)].map(() => [...Array(n)].map(() => 1 + Math.floor(r() * 99))); };
const mark = (sh, r, c, text, cls = '', dy = -0.62) => { const p = sh.center(r, c), d = document.createElement('div'); d.className = 'lo-mark ' + cls; d.textContent = text; d.style.left = p.x + 'px'; d.style.top = (p.y + sh.o.ch * dy) + 'px'; sh.g.appendChild(d); return d; };
const clearMarks = sh => $$('.lo-mark, .lo-arrow', sh.el).forEach(e => e.remove());
const arrowAt = (sh, r, c, ch, dx = 0, dy = 0) => { const p = sh.center(r, c), d = document.createElement('div'); d.className = 'lo-arrow'; d.textContent = ch; d.style.left = (p.x + dx * sh.o.cw) + 'px'; d.style.top = (p.y + dy * sh.o.ch) + 'px'; sh.g.appendChild(d); return d; };
const flash = e => { if (!e) return; e.classList.remove('chgd'); void e.offsetWidth; e.classList.add('chgd'); };

/* ---------- данные с занятия ---------- */
const G939 = DP.grid(DP.parse(`19 72 94 50 28 28 13 64 43 44 95 43 79 95 88 68
28 37 16 40 89 10 57 75 55 37 94 84 3 16 64 34
75 60 74 93 93 20 36 73 64 48 85 70 21 42 43 85
84 98 80 69 52 63 96 50 86 91 23 48 76 95 71 15
15 83 11 11 1 95 18 47 25 68 66 62 30 24 56 11
87 40 59 43 54 81 84 69 99 90 67 7 11 100 21 18
43 43 90 63 33 64 15 27 26 47 26 30 83 19 61 50
27 9 34 76 89 44 79 26 46 15 73 89 96 85 38 35
98 89 82 89 19 24 8 29 7 64 45 24 84 4 58 86
39 36 53 51 72 74 6 56 40 31 2 95 12 34 54 24
97 7 29 48 21 82 15 74 81 69 66 51 17 86 53 64
30 57 40 89 86 87 92 91 76 77 30 88 55 46 26 51
19 71 17 10 70 40 15 73 25 4 20 1 10 52 21 45
58 37 36 53 91 20 99 51 51 18 23 31 21 72 7 94
2 40 44 66 85 63 33 46 18 35 48 25 57 70 17 38
35 62 47 17 65 56 16 78 78 54 95 2 73 17 32 47`), { v: [[1, 2, 9], [11, 5, 12]], h: [[9, 2, 6], [4, 5, 11]] });
const S9 = DP.solve(G939, { start: 'br' }), S9n = DP.solve(G939, { start: 'br', mode: 'min' }), S9i = DP.solve(G939, { start: 'br', ignoreWalls: true });
const G23 = DP.grid(DP.parse(`34 14 88 58 91 63 59 68 59 65 80 77 80 83 93 61 79 75 59 81
28 13 90 93 75 87 90 56 60 82 90 81 63 55 64 63 79 56 85 78
35 49 77 35 82 41 55 59 56 77 80 87 81 82 81 56 78 63 19 5
13 64 73 81 52 67 44 49 77 47 55 45 51 63 84 63 56 26 7 7
8 41 45 70 84 59 70 76 85 87 60 39 55 75 72 35 42 70 22 83
35 66 49 75 69 51 55 79 56 35 60 81 59 88 86 75 78 59 24 39
18 67 86 67 59 78 65 52 83 63 56 87 86 82 56 57 62 71 21 20
22 68 87 75 58 79 58 66 64 79 53 64 49 65 51 75 63 54 9 15
6 84 38 58 52 75 83 56 39 88 49 39 49 52 38 53 43 45 22 14
8 65 60 82 85 65 72 42 47 68 81 51 66 55 36 82 84 57 23 27
12 57 80 60 50 35 50 37 49 78 83 76 86 55 40 49 47 53 12 15
21 82 79 71 37 69 44 79 65 41 86 60 66 47 58 66 38 71 14 88
30 65 47 37 41 81 61 77 57 39 58 62 47 81 86 40 88 62 8 17
15 65 65 57 82 35 84 73 62 62 45 39 63 61 82 77 73 39 7 12
13 88 68 71 82 52 64 74 35 42 81 61 49 47 86 58 81 59 8 11
30 15 36 46 43 96 91 92 24 57 99 82 89 95 53 17 13 16 8 7
33 34 26 24 14 25 8 25 7 17 16 24 96 83 79 11 8 30 11 10
21 30 68 7 15 24 24 22 14 18 25 18 66 53 98 5 9 30 5 17
64 78 58 62 89 97 73 71 55 99 65 87 89 64 90 15 15 6 16 12
69 67 76 60 64 91 50 69 64 80 66 66 92 86 61 6 6 17 14 15`), { v: [[1, 3, 7], [12, 3, 6], [16, 2, 9], [9, 10, 13], [2, 12, 17], [14, 11, 19], [16, 13, 17]], h: [[7, 2, 4], [2, 7, 12], [1, 15, 16], [9, 5, 9], [17, 3, 5], [10, 13, 14], [12, 17, 18]] });
const S23 = DP.solve(G23, { start: 'tl', ends: 'stuck' }), S23n = DP.solve(G23, { start: 'tl', ends: 'stuck', mode: 'min' });
const M23 = DP.marks(G23, 'tl', S23);
const ENDS = S23.ends.map(e => [e.r, e.c]);
/* жёлтые/оранжевые по стенам (с учётом мёртвой зоны — как красит человек) */
const sideCells = (g, sideH, sideV, skipLines) => {
  const y = [], o = [];
  for (let r = 0; r < g.n; r++) for (let c = 0; c < g.n; c++) {
    const [hr, hc] = sideH(r, c), [vr, vc] = sideV(r, c);
    if (DP.blocked(g, r, c, hr, hc)) y.push([r, c]);
    if (DP.blocked(g, r, c, vr, vc)) o.push([r, c]);
  }
  return { y, o };
};
const C23 = sideCells(G23, (r, c) => [r, c - 1], (r, c) => [r - 1, c]);       // жёлтые: стена слева, оранжевые: стена сверху
const C9 = sideCells(G939, (r, c) => [r + 1, c], (r, c) => [r, c + 1]);       // жёлтые: стена снизу, оранжевые: стена справа

/* ---------- титул: два финиша ---------- */
const HW = { v: [[3, 4, 6]], h: [[2, 1, 3]] };
W.hero = {
  init(el) { this.T = DP.task(); this.seed = 1; this.el = el; this.build(); },
  build() {
    this.g = DP.grid(mk(this.seed, 7), HW); this.sol = DP.solve(this.g, { start: 'tl', ends: 'stuck' });
    const host = $('#hero', this.el); host.innerHTML = ''; host.className = '';
    this.sh = new Sheet(host, { rows: 7, cols: 7, cw: 78, ch: 78, heads: false, look: 'board' });
    this.sh.walls(this.g);
  },
  step(el, s, o) { if (o.enter) this.loop(); },
  leave() { this.T && this.T.stop(); },
  async loop() {
    const k = this.T.next(), alive = () => this.T.alive(k), lab = $('#heroSum', this.el);
    while (alive()) {
      const { sh, g, sol } = this;
      sh.load(g.coins); sh.clearPaths(); sh.clear('got', 'hot', 'fin'); clearMarks(sh); sh.cls(0, 0, 'st');
      sol.ends.forEach(e => sh.cls(e.r, e.c, 'fin'));
      sh.bot(0, 0, true, 'a'); sh.bot(0, 0, true, 'b'); lab.textContent = 'два финиша';
      await wait(1100); if (!alive()) return;
      if (!(await DP.wave(sh, DP.waveOrder(7, 'tl'), (r, c) => { if (sol.val[r][c] !== null) { sh.v(r, c, sol.val[r][c]); sh.cls(r, c, 'hot'); } }, alive, 140))) return;
      await wait(600); if (!alive()) return;
      sh.clear('hot'); sh.load(g.coins);
      const [e1, e2] = sol.ends;
      const p1 = sol.pathTo(e1.r, e1.c), p2 = sol.pathTo(e2.r, e2.c);
      sh.path(p1, 'pth', true); sh.path(p2, 'pth b2', true);
      await Promise.all([sh.walk(p1, (r, c) => sh.cls(r, c, 'got'), alive, 300, 'a'), sh.walk(p2, (r, c) => sh.cls(r, c, 'got'), alive, 300, 'b')]);
      if (!alive()) return;
      mark(sh, e1.r, e1.c, e1.v, 'accent', -0.85); mark(sh, e2.r, e2.c, e2.v, 'blue', -0.85);
      lab.innerHTML = `максимум <b>${Math.max(e1.v, e2.v)}</b>`;
      await wait(2800); if (!alive()) return;
      this.seed++; this.build();
    }
  }
};

/* ---------- повторение и красная зона: поле 6 × 6 ---------- */
const DW = { v: [[1, 2, 5]], h: [[1, 2, 3]] };
const GD = DP.grid(mk(2, 6), DW), SD = DP.solve(GD, { start: 'tl' }), MD = DP.marks(GD, 'tl', SD);
const SDbad = DP.solve(GD, { start: 'tl', respect: (r, c) => !MD.dead.has(K(r, c)) });
function demoBoard(host, cw) {
  const sh = new Sheet(host, { rows: 6, cols: 6, cw, ch: cw, heads: false, look: 'board' });
  sh.each(e => e.insertAdjacentHTML('beforeend', '<small></small>'));
  sh.walls(GD);
  return sh;
}
const showCoins = sh => sh.each((e, r, c) => { sh.v(r, c, GD.coins[r][c]); e.lastChild.textContent = ''; });
const showSums = (sh, S, cells) => cells.forEach(([r, c]) => { const e = sh.c(r, c); if (S.val[r][c] === null) return; sh.v(r, c, S.val[r][c]); e.lastChild.textContent = GD.coins[r][c]; });
const allOf = n => { const o = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) o.push([r, c]); return o; };
W.recap = {
  init(el) { this.sh = demoBoard($('#rcB', el), 92); },
  step(el, s) {
    const sh = this.sh; sh.clear('y', 'o', 'red', 'both', 'hot', 'cand', 'st', 'fin'); showCoins(sh);
    sh.cls(0, 0, 'st'); sh.cls(5, 5, 'fin');
    $$('.rcard', el).forEach(c => { const k = +c.dataset.k; c.classList.toggle('on', k === s); c.classList.toggle('dim', s > 0 && k !== s); });
    const edge = allOf(6).filter(([r, c]) => r === 0 || c === 0);
    if (s >= 1) showSums(sh, SD, edge);
    if (s >= 2) showSums(sh, SD, allOf(6));
    if (s === 1) edge.forEach(([r, c]) => sh.cls(r, c, 'hot'));
    if (s === 2) { sh.cls(1, 1, 'hot'); sh.cls(0, 1, 'cand'); sh.cls(1, 0, 'cand'); }
    if (s >= 3) DP.paintMarks(sh, GD, 'tl', { sol: SD, ends: [{ r: 5, c: 5 }], dead: s >= 4 });
    $('#rcHead', el).innerHTML = ['Что мы уже <em>умеем</em>', 'Край: <em>предыдущая + монета</em>', 'Центр: <em>МАКС из двух</em>', 'Стены: <em>один сосед</em>', 'Красная зона: <em>удалить</em>'][s];
    $('#rcNote', el).innerHTML = [
      'Робот идёт из левой верхней в правую нижнюю, вправо и вниз. Маленькая цифра в углу клетки — монета, большая — сумма.',
      'Первая строка — только слева, первый столбец — только сверху: <b>предыдущая + монета</b>.',
      `В центре сравниваем соседей слева и сверху: <span class="mono">МАКС(${SD.val[1][0]}; ${SD.val[0][1]}) + ${GD.coins[1][1]} = ${SD.val[1][1]}</span>.`,
      'Жёлтые — стена слева: берём <b>только сверху</b>. Оранжевые — стена сверху: <b>только слева</b>. Это 90% всего задания.',
      'Там, где цвета пересеклись, робот не бывает. Эти клетки выделяем и <b>удаляем</b>.'
    ][s];
  }
};
W.dead = {
  init(el) { this.T = DP.task(); this.sh = demoBoard($('#dzB', el), 100); $('#dzBad', el).textContent = SDbad.best.v; $('#dzGood', el).textContent = SD.best.v; },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, anim = o.dir > 0 && !o.enter;
    sh.clear('y', 'o', 'red', 'both', 'hot', 'cand', 'st', 'fin', 'gone', 'got'); sh.clearPaths(); showCoins(sh); clearMarks(sh);
    sh.bot(0, 0); sh._bots.a.classList.remove('stuck');
    DP.paintMarks(sh, GD, 'tl', { sol: SD, ends: [{ r: 5, c: 5 }], dead: false });
    if (s >= 1) { sh.cls(2, 2, 'both'); MD.dead.forEach(kk => { const [r, c] = kk.split(',').map(Number); sh.cls(r, c, 'red'); }); }
    $('#dzHead', el).innerHTML = ['Куда робот <em>не попадёт</em>', 'Цвета <em>пересеклись</em>', 'Попробуем <em>зайти</em>', 'Закрасить — <em>мало</em>'][s];
    $('#dzNote', el).innerHTML = [
      'Разметка готова: жёлтые — стена слева, оранжевые — стена сверху. Посмотри на клетку C3.',
      'В C3 жёлтый и оранжевый наехали друг на друга. Это признак <b>красной зоны</b> — и всё, что за ней, тоже.',
      'Сверху — стена, налево робот не ходит. Зайти в эту зону <b>невозможно</b>, как ни крути.',
      'Ученик закрасил зону, но не удалил числа. Формулы цвет не видят — ответ получился другой.'
    ][s];
    if (s === 2) {
      const tries = [[[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [2, 1]]];
      if (anim) {
        for (const t of tries) {
          sh.clearPaths(); sh.path(t, 'pth alt a1', true);
          await sh.walk(t, () => {}, alive, 300); if (!alive()) return;
          const b = sh._bots.a; b.classList.remove('stuck'); void b.offsetWidth; b.classList.add('stuck');
          const [r, c] = t[t.length - 1]; sh.pop(r, c, 'стена!');
          await wait(1100); if (!alive()) return; sh.bot(0, 0);
        }
      }
      tries.forEach((t, i) => sh.path(t, 'pth alt a' + (i + 1), false));
      mark(sh, 1, 2, '↓ стена', 'no', 0.62); mark(sh, 2, 1, '→ стена', 'no', 0.62);
    }
    if (s === 3) { showSums(sh, SDbad, allOf(6)); sh.bot(5, 5); sh.path(SDbad.path, 'pth', anim); }
  }
};

W.kim = DP.kim;

/* ---------- откуда — куда ---------- */
const DIRS_EX = { tl: 'модуль 2 · 18-87 · 23377', bl: 'задача 2348', br: '№ 939', tr: 'тоже бывает' };
W.dirs = {
  init(el) {
    this.el = el;
    this.sh = new Sheet($('#drB', el), { rows: 6, cols: 6, cw: 88, ch: 88, heads: false, look: 'board' });
    this.g = DP.grid(mk(7, 6));
    this.sh.load(this.g.coins);
    $$('#drPick button', el).forEach(b => b.addEventListener('click', e => { e.currentTarget.blur(); this.render(b.dataset.d); }));
  },
  step(el, s) { this.render(['tl', 'bl', 'br', 'tr'][s]); },
  render(st) {
    const el = this.el, sh = this.sh, D = DP.DIRS[st], n = 6, s0 = DP.startOf(this.g, st), f = { r: n - 1 - s0.r, c: n - 1 - s0.c };
    sh.clear('y', 'o', 'st', 'fin', 'hot', 'cand'); clearMarks(sh);
    for (let i = 0; i < n; i++) { if (i !== s0.r) sh.cls(i, s0.c, 'y'); if (i !== s0.c) sh.cls(s0.r, i, 'o'); }
    sh.cls(s0.r, s0.c, 'st'); sh.cls(f.r, f.c, 'fin'); sh.bot(s0.r, s0.c);
    arrowAt(sh, s0.r, s0.c, D.ar[0], D.dc * 0.72, 0.1); arrowAt(sh, s0.r, s0.c, D.ar[1], 0.1, D.dr * 0.72);
    const cr = s0.r + D.dr * 3, cc = s0.c + D.dc * 3;
    sh.cls(cr, cc, 'hot'); sh.cls(cr - D.dr, cc, 'cand'); sh.cls(cr, cc - D.dc, 'cand');
    const fromH = D.dc > 0 ? 'слева' : 'справа', fromV = D.dr > 0 ? 'сверху' : 'снизу';
    $$('#drPick button', el).forEach(b => b.classList.toggle('on', b.dataset.d === st));
    $('#drHead', el).innerHTML = `${D.name.replace('из ', 'Из ')} — <em>в ${ {tl: 'правую нижнюю', bl: 'правую верхнюю', br: 'левую верхнюю', tr: 'левую нижнюю'}[st] }</em>`;
    $('#drMoves', el).innerHTML = `<small>ходы · ${DIRS_EX[st]}</small>Робот ходит <b>${D.mv[0]}</b> и <b>${D.mv[1]}</b>.`;
    $('#drFrom', el).innerHTML = `<small>откуда приходит сумма</small>В клетку попадаем <b>${fromH}</b> или <b>${fromV}</b> — всегда наоборот ходам:<br><span class="mono">=МАКС(${fromH}; ${fromV}) + монета</span>`;
    $('#drLines', el).innerHTML = `<small>уголочек</small>Столбец старта — стена <b>${fromH}</b>, берём только ${fromV}. Строка старта — стена <b>${fromV}</b>, берём только ${fromH}. Цвета любые — главное разные.`;
  }
};

/* ---------- 939: разметка ---------- */
function sheet16(host, o = {}) {
  const sh = new Sheet(host, Object.assign({ rows: 16, cols: 16, cw: 46, ch: 42, heads: true, hw: 30 }, o));
  sh.walls(G939);
  return sh;
}
W.prep939 = {
  init(el) { this.T = DP.task(); this.sh = sheet16($('#p9S', el)); this.sh.load(G939.coins); },
  leave() { this.T.stop(); },
  step(el, s) {
    const sh = this.sh; sh.clear('y', 'o', 'st', 'fin', 'hot'); clearMarks(sh);
    if (s >= 1) { sh.cls(15, 15, 'st'); sh.cls(0, 0, 'fin'); }
    if (s >= 2) { for (let c = 0; c < 15; c++) sh.cls(15, c, 'y'); for (let r = 0; r < 15; r++) sh.cls(r, 15, 'o'); }
    if (s >= 3) C9.y.forEach(([r, c]) => { if (r < 15) sh.cls(r, c, 'y'); });
    if (s >= 4) C9.o.forEach(([r, c]) => { if (c < 15) sh.cls(r, c, 'o'); });
    if (s >= 5) mark(sh, 7, 7, '✓ пересечений нет — красной зоны нет', '', 0);
    $$('#p9Leg .ml', el).forEach(m => { const kk = +m.dataset.k; m.classList.toggle('off', s < kk); m.classList.toggle('on', s === kk || (kk === 2 && (s === 3 || s === 4))); });
    $('#p9Head', el).innerHTML = ['Сначала — <em>откуда куда</em>', 'Старт <em>P16</em>, финиш <em>A1</em>', 'Уголочек <em>от старта</em>', 'Ещё <em>стена снизу</em>', 'Ещё <em>стена справа</em>', 'Красной зоны <em>нет</em>'][s];
    $('#p9Note', el).innerHTML = [
      'Обязательно найди строчку «пройдя из … в …». Здесь — <b>из правой нижней в левую верхнюю</b>.',
      'Отмечаем: откуда идём — серым, куда — зелёным.',
      'От старта — две линии. Нижняя строка (жёлтая): под ней стена. Правый столбец (оранжевый): справа стена.',
      'Над стенами тоже стена снизу: C10–G10 и F5–L5 — жёлтым.',
      'Слева от вертикальных стен — стена справа: B3–B10 и L6–L13 — оранжевым.',
      'Нигде цвета не пересеклись — красной зоны нет. Начинаем заполнять.'
    ][s];
  }
};

/* ---------- 939: заполнение ---------- */
const ord9 = DP.waveOrder(16, 'br');
W.fill939 = {
  init(el) {
    this.T = DP.task();
    this.sh = sheet16($('#f9S', el), { r0: 17 });
    C9.y.forEach(([r, c]) => this.sh.cls(r, c, 'y')); C9.o.forEach(([r, c]) => this.sh.cls(r, c, 'o'));
    this.sh.cls(15, 15, 'st'); this.sh.cls(0, 0, 'fin');
    $('#f9Was', el).innerHTML = `в A18 · без учёта стен было <s>${S9i.best.v}</s>`;
  },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, anim = o.dir > 0 && !o.enter;
    sh.clear('hot', 'chgd'); sh.blank(0, 0, 16);
    const edge = allOf(16).filter(([r, c]) => (r === 15 || c === 15) && !(r === 15 && c === 15));
    const put = (S, cells) => cells.forEach(([r, c]) => sh.v(r, c, S.val[r][c]));
    $('#f9Head', el).innerHTML = ['Те же формулы, <em>другие соседи</em>', 'Старт: <em>P33 = 47</em>', 'Край: <em>справа</em> и <em>снизу</em>', 'Центр: <em>МАКС(справа; снизу)</em>', 'Чиним клетки <em>у стен</em>', 'Ответ — в <em>A18</em>'][s];
    $('#f9Note', el).innerHTML = [
      'Таблица сумм под условием: A18:P33. Робот идёт влево и вверх — значит, заполняем <b>от правой нижней</b>.',
      'Старт — просто плата: <span class="mono">=P16</span> → 47.',
      'Влево по нижней строке: <span class="mono">=P33+O16</span> — сумма <b>справа</b> + плата. Вверх по столбцу P: <span class="mono">=P33+P15</span> — сумма <b>снизу</b> + плата.',
      'Центр: <span class="mono">=МАКС(P32;O33)+O15</span> — из двух соседей, справа и снизу. Растянули — но стен формулы пока не видят.',
      'Жёлтые (стена снизу) — берём <b>только справа</b>, оранжевые (стена справа) — <b>только снизу</b>. Исправили — суммы пересчитались.',
      'Левая верхняя — финиш. Максимум, который заплатит робот, — <b>1945</b>.'
    ][s];
    if (s === 0) return;
    sh.v(15, 15, 47); if (s === 1) { sh.cls(15, 15, 'hot'); if (anim) sh.pop(15, 15, '47'); return; }
    if (s === 2) {
      if (anim) { for (let i = 1; i < 16; i++) { sh.v(15, 15 - i, S9i.val[15][15 - i]); sh.v(15 - i, 15, S9i.val[15 - i][15]); await wait(70); if (!alive()) return; } }
      put(S9i, edge); return;
    }
    put(S9i, edge);
    if (s === 3) {
      if (anim) { await DP.wave(sh, ord9.map(b => b.filter(([r, c]) => r < 15 && c < 15)).filter(b => b.length), (r, c) => sh.v(r, c, S9i.val[r][c]), alive, 70); if (!alive()) return; }
      put(S9i, allOf(16)); return;
    }
    put(anim && s === 4 ? S9i : S9, allOf(16));
    if (s === 4 && anim) {
      await wait(300); if (!alive()) return;
      for (const b of ord9) { b.forEach(([r, c]) => { if (S9.val[r][c] !== S9i.val[r][c]) flash(sh.v(r, c, S9.val[r][c])); }); await wait(45); if (!alive()) return; }
    }
    $('#f9Ans', el).textContent = DP.fmt(S9.best.v);
    if (s === 5) { sh.cls(0, 0, 'hot'); if (anim) sh.pop(0, 0, '1945'); }
  }
};

/* ---------- копируем ячейку ---------- */
const CR0 = 2, CC0 = 3, CRS = 9, CCS = 7;
W.copy = {
  init(el) {
    this.T = DP.task(); this.el = el;
    const sh = this.sh = new Sheet($('#cpS', el), { rows: CRS, cols: CCS, cw: 86, ch: 46, heads: true, chrome: true, file: 'gCj8s72Cf.xls', r0: 17 + CR0, c0: CC0 });
    sh.walls(DP.subGrid(G939, CR0, CC0, CRS, CCS)); $$('.wl.out', sh.el).forEach(e => e.remove());
    for (let r = 0; r < CRS; r++) for (let c = 0; c < CCS; c++) sh.v(r, c, S9.val[r + CR0][c + CC0]);
    C9.y.forEach(([r, c]) => { const a = r - CR0, b = c - CC0; if (a >= 0 && a < CRS && b >= 0 && b < CCS) sh.cls(a, b, 'y'); });
    C9.o.forEach(([r, c]) => { const a = r - CR0, b = c - CC0; if (a >= 0 && a < CRS && b >= 0 && b < CCS) sh.cls(a, b, 'o'); });
    sh.svgEl('defs', {}).innerHTML = '<marker id="cpar" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1F6FEB"/></marker>';
  },
  leave() { this.T.stop(); },
  arrow(fr, fc, tr, tc) {
    const sh = this.sh, a = sh.center(fr, fc), b = sh.center(tr, tc);
    $$('.cparr', sh.el).forEach(e => e.remove());
    sh.svgEl('line', { class: 'cparr', x1: a.x - 14, y1: a.y + 12, x2: b.x + 16, y2: b.y + 12, stroke: '#1F6FEB', 'stroke-width': 3, 'marker-end': 'url(#cpar)' }, $('.lo-paths', sh.svg));
  },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, anim = o.dir > 0 && !o.enter, menu = $('#cpMenu', el), item = $('#cpItem', el);
    sh.clearFrames(); sh.clear('pk', 'hot', 'chgd'); clearMarks(sh); menu.classList.remove('on');
    const G = [9 - CR0, 6 - CC0], F = [4 - CR0, 5 - CC0];   // G27 и F22 в координатах фрагмента
    const placeMenu = ([r, c]) => { menu.style.left = (sh.x(c) + sh.o.cw * 0.7) + 'px'; menu.style.top = (sh.y(r) + 70 + sh.o.ch * 0.8) + 'px'; };
    const line = $('#cpLine', el), note = $('#cpNote', el), head = $('#cpHead', el);
    if (s <= 1) {
      sh.sel(...G); sh.fx('={H27}+{G10}', [[G[0], G[1] + 1]]); this.arrow(G[0], G[1] + 1, G[0], G[1]);
      mark(sh, G[0], G[1], 'плата G10 — из верхней таблицы', 'blue', 1.05);
      line.innerHTML = '<small>G27 · жёлтая, стена снизу</small>=<span class="k1">H27</span>+G10';
      head.innerHTML = s ? 'Правая кнопка → <em>Копировать</em>' : 'Формула = <em>«сосед справа + плата»</em>';
      note.innerHTML = s ? 'Копируем <b>саму ячейку</b> — не значение и не текст формулы. Просто правая кнопка мыши → «Копировать».' : 'Мы уже исправили одну жёлтую клетку: снизу — стена, поэтому берём <b>только соседа справа</b>.';
      if (s === 1) { sh.frame(G[0], G[1], G[0], G[1], 'fr ghost'); placeMenu(G); item.textContent = 'Копировать'; menu.classList.add('on'); }
      return;
    }
    sh.frame(G[0], G[1], G[0], G[1], 'fr ghost');
    if (anim && s === 2) {
      sh.sel(...F); placeMenu(F); item.textContent = 'Вставить'; menu.classList.add('on');
      await wait(900); if (!alive()) return; menu.classList.remove('on');
    }
    sh.sel(...F); sh.fx('={G22}+{F5}', [[F[0], F[1] + 1]]); this.arrow(F[0], F[1] + 1, F[0], F[1]); sh.cls(F[0], F[1], 'hot');
    if (anim && s === 2) flash(sh.c(...F));
    mark(sh, F[0], F[1], 'плата F5', 'blue', 1.05);
    line.innerHTML = '<small>вставили в F22</small>=H27+G10 → =<span class="k1">G22</span>+F5';
    head.innerHTML = s === 2 ? 'Адреса <em>сдвинулись сами</em>' : 'Так — <em>во все цветные</em>';
    note.innerHTML = s === 2 ? 'Формула помнит не адреса, а <b>направление</b>: «сосед справа + плата этой клетки». Вставили в другую жёлтую — она снова правильная.' : 'Копируешь исправленную жёлтую — вставляешь во все жёлтые. Исправленную оранжевую — во все оранжевые. Вручную ничего не правим. А как вставить во все сразу — покажу дальше.';
    if (s === 3) C9.y.forEach(([r, c]) => { const a = r - CR0, b = c - CC0; if (a >= 0 && a < CRS && b >= 0 && b < CCS) sh.cls(a, b, 'pk'); });
  }
};

/* ---------- 939: ответ ---------- */
W.ans939 = {
  init(el) {
    this.T = DP.task(); this.sh = sheet16($('#a9S', el)); this.sh.load(G939.coins);
    C9.y.forEach(([r, c]) => this.sh.cls(r, c, 'y')); C9.o.forEach(([r, c]) => this.sh.cls(r, c, 'o'));
    this.sh.cls(15, 15, 'st'); this.sh.cls(0, 0, 'fin');
  },
  leave() { this.T.stop(); },
  step(el, s, o) {
    const k = this.T.next(), sh = this.sh, anim = o.dir > 0 && !o.enter;
    sh.clearPaths(); sh.clear('got');
    $('#a9Head', el).innerHTML = ['Робот <em>платит</em>', 'Максимум: <em>1945</em>', 'Минимум: <em>949</em>'][s];
    if (s === 0) { sh.bot(15, 15); $('#a9Sum', el).textContent = '0'; $('#a9Box', el).classList.remove('min'); return; }
    const min = s === 2, S = min ? S9n : S9;
    $('#a9Box', el).classList.toggle('min', min); $('#a9Lbl', el).textContent = min ? 'заплатил минимум' : 'заплатил максимум';
    DP.walkPath(sh, G939, S.path, { animate: anim, cls: min ? 'pth min' : 'pth', min, sign: '−', sum: $('#a9Sum', el), alive: () => this.T.alive(k), ms: 170 });
  }
};

/* ---------- угловая клетка ---------- */
const GC = DP.grid(mk(4, 5), { v: [[2, 0, 2]], h: [[2, 1, 2]] });
W.corner = {
  init(el) { this.T = DP.task(); this.sh = new Sheet($('#cnB', el), { rows: 5, cols: 5, cw: 104, ch: 104, heads: false, look: 'board' }); this.sh.load(GC.coins); this.sh.walls(GC); this.sh.el.classList.add('show-out'); },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, anim = o.dir > 0 && !o.enter;
    sh.clearPaths(); sh.clear('fin', 'got', 'st'); clearMarks(sh); sh.cls(0, 0, 'st');
    const b = sh.bot(0, 0); b.classList.remove('stuck');
    const P1 = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [4, 2], [4, 3], [4, 4]], P2 = [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]];
    $('#cnHead', el).innerHTML = ['Где робот <em>застрянет</em>?', 'Правая нижняя — <em>финиш</em>', 'Внутри поля — <em>тоже финиш</em>', 'А здесь — <em>не финиш</em>'][s];
    $('#cnNote', el).innerHTML = [
      'Робот ходит вправо и вниз. Обычно он идёт до правой нижней клетки. Но со стенами может застрять раньше.',
      'Справа и снизу — внешние стены. Ходов нет: сумма <b>итоговая</b>.',
      'Справа стена, снизу стена — робот <b>заперт</b>, хотя до угла поля далеко. Это тоже конечная клетка.',
      'Стена только справа — но вниз можно. Робот пойдёт дальше: это <b>не</b> конечная клетка.'
    ][s];
    const stuck = async P => { sh.path(P, 'pth', anim); if (anim) { await sh.walk(P, () => {}, alive, 260); if (!alive()) return false; } const [r, c] = P[P.length - 1]; sh.bot(r, c); b.classList.remove('stuck'); void b.offsetWidth; b.classList.add('stuck'); sh.cls(r, c, 'fin'); mark(sh, r, c, 'финиш', '', -0.72); return true; };
    if (s === 1) await stuck(P1);
    if (s === 2) { sh.cls(4, 4, 'fin'); mark(sh, 4, 4, 'финиш', '', -0.72); await stuck(P2); }
    if (s === 3) { [[4, 4], [2, 2]].forEach(([r, c]) => { sh.cls(r, c, 'fin'); mark(sh, r, c, 'финиш', '', -0.72); }); sh.bot(1, 2); arrowAt(sh, 1, 2, '↓', 0, 0.55); mark(sh, 1, 2, 'стена только справа', 'no', -0.72); }
  }
};

/* ---------- 23377: ищем финиши ---------- */
function sheet20(host, o = {}) {
  const sh = new Sheet(host, Object.assign({ rows: 20, cols: 20, cw: 34, ch: 31, heads: true, hw: 30 }, o));
  sh.el.style.fontSize = '';
  sh.walls(G23);
  return sh;
}
const LOOK = (() => { const out = []; G23.V.forEach(kk => { const [r, c] = kk.split(',').map(Number); if (!G23.V.has(K(r + 1, c)) && !DP.blocked(G23, r, c, r + 1, c) && S23.val[r][c] !== null) out.push([r, c]); }); return out; })();
W.find = {
  init(el) { this.T = DP.task(); this.sh = sheet20($('#fnS', el)); this.sh.load(G23.coins); this.sh.el.classList.add('small20'); },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, anim = o.dir > 0 && !o.enter;
    sh.clear('fin', 'cand', 'scan', 'st'); clearMarks(sh); sh.cls(0, 0, 'st');
    $('#fnHead', el).innerHTML = ['Ищем <em>все финиши</em>', 'Нашли: <em>O20</em> и <em>T20</em>', 'Похожие — <em>но нет</em>', 'Финишей <em>два</em>'][s];
    $('#fnNote', el).innerHTML = [
      'Робот ходит вправо и вниз из A1. Где у клетки стена <b>справа</b> и стена <b>снизу</b> одновременно?',
      'Внизу у O20 справа стена, снизу — граница поля. Плюс правая нижняя T20. Обе выделяем <b>зелёным</b> — до решения.',
      `Под концом каждой вертикальной стены справа стена есть, а снизу — нет: ${LOOK.map(([r, c]) => DP.addr(r, c)).join(', ')}. Робот спустится ниже — это не финиши.`,
      'Итого два финиша. Ответ будем искать среди сумм <b>в обеих</b> клетках.'
    ][s];
    if (s >= 1 && anim && s === 1) {
      for (let r = 0; r < 20; r++) { for (let c = 0; c < 20; c++) sh.cls(r, c, 'scan'); await wait(45); if (!alive()) return; for (let c = 0; c < 20; c++) sh.cls(r, c, 'scan', false); ENDS.forEach(([er, ec]) => { if (er === r) sh.cls(er, ec, 'fin'); }); }
    }
    if (s >= 1) ENDS.forEach(([r, c]) => { sh.cls(r, c, 'fin'); mark(sh, r, c, DP.addr(r, c), '', -0.9); });
    if (s === 2) LOOK.forEach(([r, c]) => { sh.cls(r, c, 'cand'); arrowAt(sh, r, c, '↓', 0, 0.55); });
  }
};

/* ---------- 23377: разметка с Ctrl ---------- */
W.prep23377 = {
  init(el) { this.T = DP.task(); this.sh = sheet20($('#pcS', el)); this.sh.load(G23.coins); },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, anim = o.dir > 0 && !o.enter, key = $('#pcKey', el);
    sh.clear('y', 'o', 'st', 'fin', 'red', 'gone', 'both', 'pk'); key.classList.remove('on');
    key.style.left = '40px'; key.style.top = (sh.H + 16) + 'px';
    const Y = C23.y.filter(([r, c]) => c > 0), O = C23.o.filter(([r, c]) => r > 0);
    if (s >= 1) { sh.cls(0, 0, 'st'); ENDS.forEach(([r, c]) => sh.cls(r, c, 'fin')); for (let r = 1; r < 20; r++) sh.cls(r, 0, 'y'); for (let c = 1; c < 20; c++) sh.cls(0, c, 'o'); }
    const pick = async (cells, cls) => {
      if (anim) { key.classList.add('on'); for (const [r, c] of cells) { sh.cls(r, c, 'pk'); key.classList.remove('press'); void key.offsetWidth; key.classList.add('press'); await wait(55); if (!alive()) return false; } await wait(450); if (!alive()) return false; key.classList.remove('on'); }
      sh.clear('pk'); cells.forEach(([r, c]) => sh.cls(r, c, cls)); return true;
    };
    if (s >= 2) { if (s === 2) { if (!(await pick(Y, 'y'))) return; } else Y.forEach(([r, c]) => sh.cls(r, c, 'y')); }
    if (s >= 3) { if (s === 3) { if (!(await pick(O, 'o'))) return; } else O.forEach(([r, c]) => sh.cls(r, c, 'o')); }
    if (s >= 4) { sh.cls(13, 17, 'both'); M23.dead.forEach(kk => { const [r, c] = kk.split(',').map(Number); sh.cls(r, c, 'red'); sh.cls(r, c, 'gone'); }); }
    $$('#pcLeg .ml', el).forEach(m => { const kk = +m.dataset.k; m.classList.toggle('off', s < kk); m.classList.toggle('on', s === kk); });
    $('#pcHead', el).innerHTML = ['Выделяем <em>с Ctrl</em>', 'Старт, финиши и <em>уголочек</em>', 'Все жёлтые — <em>за раз</em>', 'Все оранжевые — <em>за раз</em>', 'Красная зона — <em>R14:S18</em>'][s];
    $('#pcNote', el).innerHTML = [
      'Стен много — выделять каждую клетку отдельно долго. Есть способ быстрее.',
      'A1 — старт. Зелёным — <b>оба</b> финиша. От старта: столбец A — жёлтый (стена слева), строка 1 — оранжевая (стена сверху).',
      `Выделил первую жёлтую, зажал <kbd>Ctrl</kbd> (на Mac <kbd>⌘</kbd>) — и кликаешь остальные: ${Y.length} клеток. Один раз выбираешь цвет — красятся все.`,
      `То же с оранжевыми — клетки под стенами: ${O.length} штук.`,
      'В R14 цвета пересеклись: сверху стена, слева стена. В R14:S18 робот не попадёт — выделяем и удаляем.'
    ][s];
  }
};

/* ---------- 23377: одна вставка во все клетки ---------- */
const DEAD23 = M23.dead;
const Y23 = C23.y.filter(([r, c]) => c > 0 && !DEAD23.has(K(r, c))), O23 = C23.o.filter(([r, c]) => r > 0 && !DEAD23.has(K(r, c)));
const solveR = set => DP.solve(G23, { start: 'tl', ends: 'stuck', skip: DEAD23, respect: (r, c) => set.has(K(r, c)) });
const ST23 = (() => { const y = new Set(Y23.map(([r, c]) => K(r, c))), yo = new Set([...y, ...O23.map(([r, c]) => K(r, c))]); const a = solveR(new Set()), b = solveR(y), c = solveR(yo); return [a, a, a, b, c]; })();
W.ctrl = {
  init(el) {
    this.T = DP.task();
    const sh = this.sh = new Sheet($('#ctS', el), { rows: 20, cols: 20, cw: 40, ch: 27, heads: true, hw: 30, chrome: true, file: 'sdkqJhfvE.xls', r0: 22 });
    sh.el.classList.add('small20'); sh.walls(G23);
    C23.y.forEach(([r, c]) => sh.cls(r, c, 'y')); C23.o.forEach(([r, c]) => sh.cls(r, c, 'o'));
    sh.cls(0, 0, 'st'); ENDS.forEach(([r, c]) => sh.cls(r, c, 'fin'));
    DEAD23.forEach(kk => { const [r, c] = kk.split(',').map(Number); sh.cls(r, c, 'red'); sh.cls(r, c, 'gone'); });
    this.last = null;
  },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, anim = o.dir > 0 && !o.enter, key = $('#ctKey', el), S = ST23[s];
    sh.clear('pk', 'hot', 'chgd'); sh.clearFrames(); key.classList.remove('on'); key.style.left = '40px'; key.style.top = (sh.el.offsetHeight + 16) + 'px';
    const render = (St, fl) => { for (let r = 0; r < 20; r++) for (let c = 0; c < 20; c++) { if (DEAD23.has(K(r, c))) { sh.v(r, c, ''); continue; } const v = St.val[r][c], e = sh.v(r, c, v); if (fl && this.last && this.last.val[r][c] !== v) flash(e); } };
    render(anim && (s === 3 || s === 4) ? ST23[s - 1] : S, false);
    const C4 = [3, 2];
    const line = $('#ctLine', el), note = $('#ctNote', el), head = $('#ctHead', el);
    if (s === 0) {
      sh.sel(...C4); sh.fx('=МАКС({B26};{C25})+{C4}', [[3, 1], [2, 2]]);
      head.innerHTML = 'Обычная формула <em>смотрит за стену</em>';
      line.innerHTML = '<small>C26 · жёлтая, стена слева</small>=МАКС(<span class="k1">B26</span>; <span class="k2">C25</span>)+C4';
      note.innerHTML = 'Растянули обычные формулы. Но у жёлтых клеток сосед слева — <b>за стеной</b>. Таких клеток здесь десятки.';
    }
    if (s === 1) {
      sh.sel(...C4); sh.fx('={C25}+{C4}', [[2, 2]]); sh.frame(...C4, ...C4, 'fr ghost');
      head.innerHTML = 'Исправили одну — <em>копируем</em>';
      line.innerHTML = '<small>C26</small><s>=МАКС(B26; </s><span class="k1">C25</span><s>)</s>+C4 → =<span class="k1">C25</span>+C4';
      note.innerHTML = 'Исправляем одну жёлтую вручную и копируем её: правая кнопка → «Копировать».';
    }
    if (s === 2) {
      sh.frame(...C4, ...C4, 'fr ghost');
      head.innerHTML = '<em>Ctrl</em> + клик по всем жёлтым';
      line.innerHTML = `<small>выделено</small>${Y23.length} жёлтых клеток`;
      note.innerHTML = 'Зажимаем <kbd>Ctrl</kbd> (на Mac <kbd>⌘</kbd>) и кликаем все жёлтые клетки таблицы сумм. Ориентируемся по цвету — поэтому мы и красили.';
      sh.sel(...C4); sh.fx('={C25}+{C4}', [[2, 2]]);
      if (anim) { key.classList.add('on'); for (const [r, c] of Y23) { sh.cls(r, c, 'pk'); key.classList.remove('press'); void key.offsetWidth; key.classList.add('press'); await wait(60); if (!alive()) return; } }
      Y23.forEach(([r, c]) => sh.cls(r, c, 'pk'));
    }
    if (s === 3) {
      head.innerHTML = 'Одна вставка — <em>во все жёлтые</em>';
      line.innerHTML = `<small>вставка → ${Y23.length} клеток</small>=сверху + монета`;
      note.innerHTML = 'Нажали «Вставить» один раз — формула встала во все выделенные клетки, и адреса подстроились сами. Можно проверить любую.';
      if (anim) { Y23.forEach(([r, c]) => sh.cls(r, c, 'pk')); await wait(500); if (!alive()) return; sh.clear('pk'); this.last = ST23[2]; render(S, true); }
      sh.sel(4, 2); sh.fx('={C26}+{C5}', [[3, 2]]);
    }
    if (s === 4) {
      head.innerHTML = 'И так же — <em>оранжевые</em>';
      line.innerHTML = `<small>вставка → ${O23.length} клеток</small>=слева + монета`;
      note.innerHTML = `Оранжевые: копируем исправленную «только слева» и вставляем во все за раз. Готово — финиши: O42 = <b>${DP.fmt(S.val[19][14])}</b>, T42 = <b>${DP.fmt(S.val[19][19])}</b>.`;
      if (anim) { O23.forEach(([r, c]) => sh.cls(r, c, 'pk')); await wait(700); if (!alive()) return; sh.clear('pk'); this.last = ST23[3]; render(S, true); }
      sh.sel(8, 2); sh.fx('={B31}+{C9}', [[8, 1]]);
    }
    this.last = S;
  }
};

/* ---------- два финиша ---------- */
W.race = {
  init(el) {
    this.T = DP.task();
    const sh = this.sh = sheet20($('#rcS', el), { cw: 40 }); sh.el.classList.add('small20');
    sh.load(S23.val); DEAD23.forEach(kk => { const [r, c] = kk.split(',').map(Number); sh.v(r, c, ''); sh.cls(r, c, 'red'); });
    sh.cls(0, 0, 'st'); ENDS.forEach(([r, c]) => sh.cls(r, c, 'fin'));
  },
  leave() { this.T.stop(); },
  async step(el, s, o) {
    const k = this.T.next(), alive = () => this.T.alive(k), sh = this.sh, anim = o.dir > 0 && !o.enter;
    sh.clearPaths(); sh.clear('got'); clearMarks(sh); sh.hideBots('a'); sh.bot(0, 0);
    const tds = $$('#raTab td', el);
    tds.forEach(td => td.classList.remove('pick', 'pickm', 'off'));
    const rows = $$('#raTab tr[data-e]', el);
    rows.forEach((tr, i) => { const e = S23.ends[i], en = S23n.ends[i]; tr.children[1].textContent = s >= 1 ? DP.fmt(e.v) : '?'; tr.children[2].textContent = s >= 3 ? DP.fmt(en.v) : '?'; });
    $('#raHead', el).innerHTML = ['Два <em>финиша</em>', 'Суммы в <em>обоих</em> финишах', 'Робот может прийти <em>в любой</em>', 'Ответ: <em>2551 1191</em>', 'Ловушка: <em>только правая нижняя</em>'][s];
    ENDS.forEach(([r, c], i) => mark(sh, r, c, s >= 1 ? DP.fmt(S23.ends[i].v) : '?', i ? 'blue' : 'accent', -0.95));
    if (s >= 2) {
      const p1 = S23.pathTo(...ENDS[0]), p2 = S23.pathTo(...ENDS[1]);
      sh.path(p1, 'pth', anim && s === 2); sh.path(p2, 'pth b2', anim && s === 2);
      if (anim && s === 2) await Promise.all([sh.walk(p1, (r, c) => sh.cls(r, c, 'got'), alive, 130, 'a'), sh.walk(p2, (r, c) => sh.cls(r, c, 'got'), alive, 130, 'b')]);
      else { [...p1, ...p2].forEach(([r, c]) => sh.cls(r, c, 'got')); sh.bot(...ENDS[0], true, 'a'); sh.bot(...ENDS[1], true, 'b'); }
    }
    if (s >= 3) { rows[0].children[1].classList.add('pick'); rows[0].children[2].classList.add('pickm'); rows[1].children[1].classList.add('off'); rows[1].children[2].classList.add('off'); if (anim && s === 3) DP.confetti(60); }
    if (s === 4) { rows[0].children[1].classList.remove('pick'); rows[0].children[2].classList.remove('pickm'); rows[0].children[1].classList.add('off'); rows[0].children[2].classList.add('off'); rows[1].children[1].classList.remove('off'); rows[1].children[2].classList.remove('off'); rows[1].children[1].classList.add('pick'); rows[1].children[2].classList.add('pickm'); }
  }
};

/* ---------- песочница ---------- */
W.sandbox = DP.sandbox({ n: 7, cw: 76, seed: 9, start: 'tl', ends: 'stuck', walls: HW });

/* ---------- квиз ---------- */
W.quiz = DP.quiz([
  { q: 'Робот ходит влево и вверх из правой нижней клетки. Откуда приходит сумма в клетку?', opts: ['Справа или снизу', 'Слева или сверху', 'Слева или снизу', 'Справа или сверху'], a: 0, ex: 'Всегда наоборот ходам: ход влево приходит из клетки <b>справа</b>, ход вверх — из клетки <b>снизу</b>.' },
  { q: 'Что такое красная зона?', opts: ['Клетки, куда робот не может попасть — их удаляют', 'Все клетки рядом со стенами', 'Клетки с самыми большими монетами', 'Клетки, где цвета не пересеклись'], a: 0, ex: 'Там, где жёлтый и оранжевый наехали друг на друга, с обеих сторон стены. Робот туда не попадёт — выделяем и <b>удаляем</b>.' },
  { q: 'Закрасил красную зону красным, но числа не удалил. Что будет?', opts: ['МАКС у соседей подхватит эти числа — ответ неверный', 'Всё правильно: красный цвет и есть удаление', 'Таблица выдаст ошибку', 'Ничего, ответ не изменится никогда'], a: 0, ex: 'Цвет — подсказка только для тебя. Формулы его не видят: числа остаются и попадают в ответ.' },
  { q: 'Скопировал ячейку G27 с формулой =H27+G10 и вставил в F22. Какая формула там получится?', opts: ['=G22+F5', '=H27+G10', '=G27+F10', '=H22+G5'], a: 0, ex: 'Формула относительная: «сосед справа + плата». Сдвинулись на 5 строк вверх и 1 столбец влево — адреса сдвинулись так же.' },
  { q: 'Какая клетка считается «угловой» (конечной), если робот ходит вправо и вниз?', opts: ['У которой стена справа и стена снизу', 'Любая клетка у стены', 'Только правая нижняя клетка поля', 'Любая клетка в углу таблицы'], a: 0, ex: 'Только когда закрыты <b>оба</b> хода — и вправо, и вниз. Стена справа, а снизу свободно — робот пойдёт вниз.' },
  { q: 'Финишей два. Максимумы в них 2551 и 2363, минимумы — 1191 и 1359. Что в ответ?', opts: ['2551 1191', '2363 1359', '2551 1359', '2363 1191'], a: 0, ex: 'Максимум — самый большой среди <b>всех</b> финишей, минимум — самый маленький среди всех: 2551 и 1191.' }
]);

window.DECK = { sections: { 1: 'Повторение', 2: 'Задача 939', 3: 'Угловые клетки', 4: 'Песочница', 5: 'Проверь себя' }, key: 'ion:interactive:18-2:v1', prefix: 'ion18_2', widgets: W };
})();
