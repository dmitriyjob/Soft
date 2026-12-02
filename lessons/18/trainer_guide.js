/* Тренажёр «Задание 18» — 4 уровня с убывающими подсказками: таблица сумм (ДП), стены, красная зона, МАКС → МИН */
(() => {
'use strict';
const T = window.TR, DP = window.DP18, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = T.wait, L = T.LET;
const isErr = v => typeof v === 'string' && /^(#Н\/Д|#ИМЯ\?|#ЗНАЧ!|#ССЫЛКА!|#ДЕЛ\/0!|Ошибка:\d+)$/.test(v);
const fmt = n => String(n);
const G = { lv: 0, spec: null, mode: 'full', i: 0, si: 0, steps: [], stages: [], auto: false, busy: false, answered: false, hints: true,
  tier: 0, cost: 0, shows: 0, errSeen: new Map(), wrong: 0, t0: 0, tEnd: 0, lastProg: 0, nudged: false, finished: false, watched: false };

/* =============================== state helpers =============================== */
const S0 = () => T.WB.sheets[0];
const base = () => T.WB.base;
const onSheet = i => T.WB.cur === i;
const act = () => T.S().act;
const actAt = (r, c) => onSheet(0) && act().r === r && act().c === c && !T.edit;
const editingAt = (r, c) => !!T.edit && T.edit.si === 0 && T.edit.r === r && T.edit.c === c;
const et = () => (T.edit ? T.edit.text : '');
const A = (r, c) => L(c) + (r + 1);
const selIs = (r1, c1, r2, c2) => { const s = T.S().sel; return onSheet(0) && s.mode === 'cell' && s.r1 === r1 && s.c1 === c1 && s.r2 === r2 && s.c2 === c2 && !(T.S().multi || []).length; };
let memo = { k: '', v: {} };
function cached(key, fn) { const k = T.WB.ver + '|' + T.WB.sheets.map(s => s.ver).join(',') + '|' + G.lv; if (memo.k !== k) memo = { k, v: {} }; if (!(key in memo.v)) memo.v[key] = fn(); return memo.v[key]; }
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ansParts = () => $('#ansIn').value.trim().split(/[\s;,]+/).filter(Boolean).map(x => +x.replace(',', '.'));

/* =============================== geometry =============================== */
const gs = T.els.gs;
function ensureVisible(r, c) {
  const sh = T.S(), xs = T.colX(sh), di = T.dIdx(sh, r); if (di < 0) return;
  const y = di * T.RH, h = gs.clientHeight - 20, x = xs[c], w = gs.clientWidth - 20; let moved = false;
  if (y < gs.scrollTop) { gs.scrollTop = Math.max(0, y - 40); moved = true; } else if (y + T.RH > gs.scrollTop + h) { gs.scrollTop = y + T.RH - h + 60; moved = true; }
  if (x < gs.scrollLeft) { gs.scrollLeft = x; moved = true; } else if (xs[c + 1] > gs.scrollLeft + w) { gs.scrollLeft = xs[c + 1] - w + 30; moved = true; }
  if (moved) T.render();
}
function cellRect(r, c, si) {
  if (si !== undefined && !onSheet(si)) return null;
  const sh = T.S(), xs = T.colX(sh), di = T.dIdx(sh, r); if (di < 0) return null;
  const g = T.rr(T.els.gsp), v = T.rr(gs);
  const R = { x: g.x + xs[c], y: g.y + di * T.RH, w: xs[c + 1] - xs[c], h: T.RH };
  if (R.y + R.h < v.y || R.y > v.y + v.h - 12 || R.x > v.x + v.w - 12 || R.x + R.w < v.x) return null;
  return R;
}
function rangeRect(r1, c1, r2, c2) {
  const a = cellRect(r1, c1), b = cellRect(r2, c2); if (!a && !b) return null;
  if (!a || !b) return a || b;
  return { x: a.x, y: a.y, w: b.x + b.w - a.x, h: b.y + b.h - a.y };
}
const elR = el => { if (typeof el === 'string') el = $(el); return el && el.offsetParent !== null ? T.rr(el) : null; };
const tabEl = i => $(`#tabs .tab[data-si="${i}"]`);

/* =============================== fake cursor =============================== */
const cur = $('#fcur');
async function cmove(R) { if (!R) return; cur.style.display = 'block'; cur.style.left = (R.x + Math.min(R.w * 0.55, R.w - 6)) + 'px'; cur.style.top = (R.y + R.h * 0.55) + 'px'; await wait(560); }
async function cclick(R) { if (R) await cmove(R); cur.classList.remove('click'); void cur.offsetWidth; cur.classList.add('click'); await wait(200); }
async function typeText(s) {
  for (const ch of s) {
    if (!G.busy) return;
    if (!T.edit) T.beginEdit(ch); else { const e = T.edit, p = e.text.length; T.setEditText(e.text + ch, p + 1); }
    await wait(45);
  }
}
async function clickCell(r, c) { ensureVisible(r, c); await cclick(cellRect(r, c)); if (T.edit) T.cancelEdit(); T.closePops(); T.selectCell(r, c); T.render(); }
async function pointCell(r, c) { ensureVisible(r, c); await cclick(cellRect(r, c)); T.insertRef(T.refText(r, c, r, c)); }
async function pressEnter() { await wait(220); T.commit('down'); }
async function dragSel(r1, c1, r2, c2, add) {
  if (T.edit) T.commit('none'); T.closePops();
  ensureVisible(r1, c1); await cclick(cellRect(r1, c1));
  if (!add) { T.selectCell(r1, c1); T.render(); }
  if (r2 !== r1 || c2 !== c1) { ensureVisible(r2, c2); await cmove(cellRect(r2, c2)); }
  T.selectRange(r1, c1, r2, c2, add);
}
async function dragFill(r, c) { await cclick(elR('#fh')); ensureVisible(r, c); await cmove(cellRect(r, c)); T.fillTo(r, c); }
async function setAnswer(txt) {
  const el = $('#ansIn'); await cclick(elR(el)); el.value = '';
  for (const ch of txt) { el.value += ch; await wait(60); }
  el.dispatchEvent(new Event('input'));
}

/* =============================== tasks =============================== */
const KIM = {
  t2348: [
    'Квадрат разлинован на N×N клеток (1 &lt; N &lt; 17). Исполнитель Робот может перемещаться по клеткам, выполняя за одно перемещение одну из двух команд: <mark>вправо или вверх</mark>. По команде вправо Робот перемещается в соседнюю правую клетку, по команде вверх – в соседнюю верхнюю. При попытке выхода за границу квадрата Робот разрушается.',
    'Перед каждым запуском Робота в каждой клетке квадрата лежит <mark>монета достоинством от 1 до 100</mark>. Посетив клетку, Робот забирает монету с собой; это также относится к начальной и конечной клетке маршрута Робота.',
    'Исходные данные записаны в файле <span class="kim-file">18.xls</span> в виде электронной таблицы размером N×N, каждая ячейка которой соответствует клетке квадрата. Определите <mark>максимальную и минимальную</mark> денежную сумму, которую может собрать Робот, пройдя <mark>из левой нижней клетки в правую верхнюю</mark>. В ответе укажите два числа – <mark>сначала максимальную сумму, затем минимальную</mark>.'
  ],
  t1887: [
    'Квадрат разлинован на N×N клеток (1 &lt; N &lt; 17). Исполнитель Робот может перемещаться по клеткам, выполняя за одно перемещение одну из двух команд: <mark>вправо или вниз</mark>. По команде вправо Робот перемещается в соседнюю правую клетку, по команде вниз – в соседнюю нижнюю. Квадрат ограничен внешними стенами. Между соседними клетками квадрата также могут быть внутренние стены. <mark>Сквозь стену Робот пройти не может.</mark>',
    'Перед каждым запуском Робота в каждой клетке квадрата лежит монета достоинством от 1 до 100. Посетив клетку, Робот забирает монету с собой; это также относится к начальной и конечной клеткам маршрута Робота.',
    'Определите максимальную и минимальную денежные суммы, которые может собрать Робот, пройдя <mark>из левой верхней клетки в правую нижнюю</mark>. В ответе укажите два числа – <mark>сначала максимальную сумму, затем минимальную</mark>. Исходные данные представляют собой электронную таблицу размером N×N, каждая ячейка которой соответствует клетке квадрата. Внутренние и внешние стены обозначены утолщёнными линиями.'
  ],
  t939: [
    'Квадрат разлинован на N×N клеток (1 &lt; N &lt; 20). Исполнитель Робот может перемещаться по клеткам, выполняя за одно перемещение одну из двух команд: <mark>влево или вверх</mark>. По команде влево Робот перемещается в соседнюю левую клетку, по команде вверх – в соседнюю верхнюю. <mark>При попытке пересечь границы (внутренние или границы квадрата) Робот разрушается.</mark>',
    'Перед каждым запуском Робота в каждой клетке квадрата указана <mark>плата за посещение</mark> в размере от 1 до 100. Посетив клетку, Робот платит за её посещение; это также относится к начальной и конечной точке маршрута Робота.',
    'Определите максимальную и минимальную денежную сумму, которую заплатит Робот, пройдя <mark>из правой нижней клетки в левую верхнюю</mark>. В ответе укажите два числа – <mark>сначала максимальную сумму, затем минимальную</mark>. Исходные данные записаны в электронной таблице размером N×N, каждая ячейка которой соответствует клетке квадрата. Внутренние стены обозначены утолщёнными линиями.'
  ],
  t23377: [
    'Квадрат разлинован на N×N клеток (1 &lt; N &lt; 30). Исполнитель Робот может перемещаться по клеткам, выполняя за одно перемещение одну из двух команд: <mark>вправо или вниз</mark>. По команде вправо Робот перемещается в соседнюю правую клетку, по команде вниз – в соседнюю нижнюю. Квадрат ограничен внешними стенами. Между соседними клетками квадрата также могут быть внутренние стены. Сквозь стену Робот пройти не может.',
    'Перед каждым запуском Робота в каждой клетке квадрата лежит монета достоинством от 1 до 100. Посетив клетку, Робот забирает монету с собой; это также относится к начальной и конечной клеткам маршрута Робота.',
    'В <mark>«угловых» клетках</mark> поля – тех, которые справа и снизу ограничены стенами, Робот не может продолжать движение, поэтому накопленная сумма считается итоговой. <mark>Таких конечных клеток на поле может быть несколько</mark>, включая правую нижнюю клетку поля. При разных запусках итоговые накопленные суммы могут различаться.',
    'Определите максимальную и минимальную денежные суммы <mark>среди всех возможных итоговых сумм</mark>, которые может собрать Робот, пройдя из левой верхней клетки в конечную клетку маршрута. В ответе укажите два числа – <mark>сначала максимальную сумму, затем минимальную</mark>. Исходные данные представляют собой электронную таблицу размером N×N, каждая ячейка которой соответствует клетке квадрата. Внутренние и внешние стены обозначены утолщёнными линиями.'
  ]
};
window.TG_KIM = KIM;
const LEVELS = [
  { n: 1, mode: 'full', modeName: 'Каждый шаг', key: 't2348', file: '18_2348', src: 'задача 2348', off: 15, task: 'Робот и монеты', taskSub: 'вправо и вверх · без стен',
    title: 'Робот и монеты: максимум и минимум',
    q: 'Робот идёт <mark>из левой нижней клетки в правую верхнюю</mark>, шагая <mark>вправо или вверх</mark>, и собирает монеты. Найди <mark>максимальную и минимальную</mark> сумму. Ответ — два числа: <mark>сначала максимум</mark>.',
    focus: [['Ходы', 'только вправо или вверх', 'Робот ходит только вправо или вверх. Назад он не возвращается.'], ['Монеты', 'в каждой клетке — от 1 до 100', 'В каждой клетке лежит монета. Робот забирает её, даже в первой и последней клетке.'], ['Что ищем', 'максимум и минимум', 'Нужны две суммы: самая большая и самая маленькая.'], ['Откуда → куда', 'A10 → J1', 'Идёт из левой нижней клетки в правую верхнюю. В таблице это от A10 до J1.'], ['Ответ', 'два числа: макс, потом мин', 'В ответе два числа: сначала максимум, потом минимум.']] },
  { n: 2, mode: 'stage', modeName: 'Подсказка на этап', key: 't1887', file: '18_87', src: 'задача 18-87', off: 17, task: 'Стены и красная зона', taskSub: 'вправо и вниз · 16×16',
    title: 'Стены и красная зона',
    colors: { y: 'H', o: 'V' },
    q: 'Робот идёт <mark>из левой верхней клетки в правую нижнюю</mark>, шагая <mark>вправо или вниз</mark>. <mark>Сквозь стены</mark> пройти нельзя. Найди <mark>максимальную и минимальную</mark> сумму монет. Ответ — два числа.',
    focus: [['Ходы', 'только вправо или вниз', 'Теперь робот ходит вправо или вниз.'], ['Стены', 'сквозь стену — нельзя', 'Главное новое — стены. Сквозь стену робот не пройдёт.'], ['Откуда → куда', 'A1 → P16', 'Старт — левая верхняя клетка, финиш — правая нижняя.'], ['Ответ', 'два числа: макс, потом мин', 'Ответ снова из двух чисел: сначала максимум, потом минимум.']] },
  { n: 3, mode: 'plan', modeName: 'Только план', key: 't939', file: '18_939', src: 'задача 939', off: 17, task: 'Робот платит', taskSub: 'влево и вверх · 16×16', pay: true,
    title: 'Робот платит: влево и вверх',
    colors: { y: 'V', o: 'H' },
    q: 'Робот идёт <mark>из правой нижней клетки в левую верхнюю</mark>, шагая <mark>влево или вверх</mark>, и <mark>платит</mark> в каждой клетке. Стены пересекать нельзя. Найди <mark>максимальную и минимальную</mark> плату. Ответ — два числа.',
    focus: [['Ходы', 'только влево или вверх', 'Робот ходит влево или вверх — направление другое.'], ['Стены', 'через стену — нельзя', 'Через внутренние стены проходить нельзя.'], ['Плата', 'считается так же, как монеты', 'Вместо монет — плата. Считаем точно так же.'], ['Откуда → куда', 'P16 → A1', 'Старт в правой нижней клетке, финиш — в левой верхней.'], ['Ответ', 'два числа: макс, потом мин', 'Ответ — два числа: сначала максимум, потом минимум.']] },
  { n: 4, mode: 'exam', modeName: 'Экзамен', key: 't23377', file: '18_23377', src: 'задача 23377', off: 21, task: 'Угловые клетки', taskSub: 'несколько финишей · 20×20', corners: true,
    title: 'Угловые клетки: несколько финишей',
    q: 'Робот идёт из левой верхней клетки <mark>вправо или вниз</mark> до <mark>угловой клетки</mark> — со стеной справа и снизу. Таких финишей <mark>может быть несколько</mark>. Найди <mark>максимум и минимум среди всех</mark> итоговых сумм.',
    focus: [] }
];
const MV = {
  rd: { h: 'вправо', v: 'вниз', hs: 'слева', vs: 'сверху', hw: 'стена слева', vw: 'стена сверху', hdir: 'right', vdir: 'down', hnext: 'вправо', vnext: 'вниз' },
  ru: { h: 'вправо', v: 'вверх', hs: 'слева', vs: 'снизу', hw: 'стена слева', vw: 'стена снизу', hdir: 'right', vdir: 'up', hnext: 'вправо', vnext: 'вверх' },
  lu: { h: 'влево', v: 'вверх', hs: 'справа', vs: 'снизу', hw: 'стена справа', vw: 'стена снизу', hdir: 'left', vdir: 'up', hnext: 'влево', vnext: 'вверх' }
};
const CN = { y: 'жёлтым', o: 'оранжевым', r: 'красным' }, CN1 = { y: 'Жёлтые', o: 'Оранжевые', r: 'Красная зона' }, CNN = { y: 'Жёлтый', o: 'Оранжевый', r: 'Красный' };

function prep(spec) {
  const t = Object.assign({}, window.T18[spec.key], { corners: !!spec.corners, file: spec.file }); DP.prep(t);
  spec.t = t; spec.n = t.n; spec.st = DP.start(t); spec.fin = DP.finishes(t); spec.mv = MV[t.mv];
  spec.mx = DP.solve(t, 'max'); spec.mn = DP.solve(t, 'min');
  spec.answer = DP.answer(t); spec.naive = DP.answer(t, true);
  const M = DP.marks(t); spec.dead = M.dead; spec.deadSet = new Set(M.dead.map(x => x.join(',')));
  spec.H = M.H; spec.V = M.V;
  spec.walls = t.R.length + t.B.length > 0;
  if (spec.colors) {
    spec.Y = spec.colors.y === 'H' ? M.H : M.V; spec.O = spec.colors.o === 'H' ? M.H : M.V;
    spec.ySide = spec.colors.y === 'H' ? spec.mv.hw : spec.mv.vw; spec.oSide = spec.colors.o === 'H' ? spec.mv.hw : spec.mv.vw;
  }
  const traps = [];
  const [mx, mn] = spec.answer;
  traps.push([[mn, mx], 'Порядок другой: <b>сначала максимум</b>, потом минимум — как в условии.']);
  if (spec.walls) {
    traps.push([spec.naive, 'Похоже, стены не учтены: в клетках у стены формула всё ещё смотрит сквозь стену.']);
    traps.push([[spec.naive[0], mn], 'Минимум верный, а максимум посчитан без учёта стен.']);
    traps.push([[mx, spec.naive[1]], 'Максимум верный, а минимум посчитан без учёта стен — проверь цветные клетки.']);
  }
  if (spec.corners) {
    spec.fin.forEach(([r, c]) => { const a = spec.mx[r][c], b = spec.mn[r][c]; if (a !== mx || b !== mn) traps.push([[a, b], `Это только финиш <b>${A(r, c)}</b>. Угловых клеток несколько — сравни <b>все</b>.`]); });
    const br = spec.n - 1; traps.push([[spec.mx[br][br], spec.mn[br][br]], 'Это правая нижняя клетка. Но финишей несколько — максимум и минимум ищем среди всех угловых клеток.']);
  }
  spec.traps = traps.filter(x => !(x[0][0] === mx && x[0][1] === mn));
  return spec;
}

/* =============================== таблица сумм: где она и что в ней =============================== */
function origin() {
  return cached('org', () => {
    const sp = G.spec; if (sp.mode !== 'exam') return [sp.off, 0];
    const [sr, sc] = sp.st, sh = S0(), re = new RegExp(`^=\\s*\\$?${L(sc)}\\$?${sr + 1}\\s*$`, 'i');
    for (let r = 0; r < sh.f.length; r++) { const row = sh.f[r]; if (!row) continue; for (let c = 0; c < row.length; c++) if (row[c] && re.test(row[c])) { const dr = r - sr, dc = c - sc; if (dr >= sp.n || dc >= sp.n) return [dr, dc]; } }
    return [sp.off, 0];
  });
}
const P = (r, c) => { const o = origin(); return [r + o[0], c + o[1]]; };
const PA = (r, c) => A(...P(r, c));
const coin = (r, c) => G.spec.t.grid[r][c];
function dpv(r, c) { const [R, C] = P(r, c), sh = S0(), f = T.fx(sh, R, C); return { R, C, f, v: f ? T.val(0, R, C) : T.raw(sh, R, C) }; }
const isStart = (r, c) => r === G.spec.st[0] && c === G.spec.st[1];
const isDead = (r, c) => G.spec.deadSet.has(r + ',' + c);
const refsOf = f => { const out = new Set(); (f || '').replace(/"[^"]*"/g, '').replace(/(?:^|[^A-Za-zА-Яа-яЁё_\d$])\$?([A-Za-z]{1,3})\$?(\d+)(?![\d(])/g, (m, a, b) => { out.add(a.toUpperCase() + b); return m; }); return out; };
function expVal(r, c, naive, agg) {
  if (isStart(r, c)) return coin(r, c);
  const ps = DP.preds(G.spec.t, r, c, naive).map(([a, b]) => dpv(a, b).v).filter(x => typeof x === 'number');
  return coin(r, c) + (ps.length ? (agg === 'min' ? Math.min(...ps) : Math.max(...ps)) : 0);
}
// формула в клетке таблицы сумм верна «по месту»: без стен (naive) или со стенами (true)
function cellOK(r, c, rule) {
  const d = dpv(r, c); if (!d.f || typeof d.v !== 'number') return false;
  const ok = agg => expVal(r, c, rule === 'naive', agg) === d.v;
  if (!ok('max') && !ok('min')) return false;
  if (rule === 'true') { const s = DP.src(G.spec.t, r, c), rf = refsOf(d.f); if ((s.hb && rf.has(PA(...s.h))) || (s.vb && rf.has(PA(...s.v)))) return false; }
  return true;
}
const anyOK = (r, c) => cellOK(r, c, 'naive') || cellOK(r, c, 'true');
function fText(r, c, rule) {
  const s = DP.src(G.spec.t, r, c);
  if (isStart(r, c)) return '=' + A(r, c);
  const ps = []; if (s.h && (rule === 'naive' || !s.hb)) ps.push(s.h); if (s.v && (rule === 'naive' || !s.vb)) ps.push(s.v);
  if (ps.length === 2) return `=МАКС(${PA(...ps[0])};${PA(...ps[1])})+${A(r, c)}`;
  if (ps.length === 1) return `=${PA(...ps[0])}+${A(r, c)}`;
  return null;
}
const allCells = () => { const n = G.spec.n, out = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) out.push([r, c]); return out; };
const edgeCells = () => allCells().filter(([r, c]) => !isStart(r, c) && DP.preds(G.spec.t, r, c, true).length === 1);
const centerCells = () => allCells().filter(([r, c]) => DP.preds(G.spec.t, r, c, true).length === 2);
const live = list => list.filter(([r, c]) => !isDead(r, c));
const startOK = () => cached('st', () => cellOK(...G.spec.st, 'naive'));
const edgesOK = () => cached('ed', () => live(edgeCells()).every(([r, c]) => anyOK(r, c)));
const edgeHOK = () => cached('eh', () => live(edgeCells()).filter(([r]) => r === G.spec.st[0]).every(([r, c]) => anyOK(r, c)));
const edgeVOK = () => cached('ev', () => live(edgeCells()).filter(([, c]) => c === G.spec.st[1]).every(([r, c]) => anyOK(r, c)));
const centerOK = () => cached('ce', () => live(centerCells()).every(([r, c]) => anyOK(r, c)));
const colorCells = k => k === 'y' ? G.spec.Y : k === 'o' ? G.spec.O : G.spec.dead;
const fixCells = k => live(colorCells(k)).filter(([r, c]) => !isStart(r, c));
const fixOK = k => cached('fx' + k, () => fixCells(k).every(([r, c]) => cellOK(r, c, 'true')));
const wallCells = () => live([...G.spec.H, ...G.spec.V]).filter(([r, c]) => !isStart(r, c));
const wallsOK = () => cached('fw', () => wallCells().every(([r, c]) => cellOK(r, c, 'true')));
const deadOK = () => cached('dd', () => G.spec.dead.every(([r, c]) => { const d = dpv(r, c); return !d.f && d.v === ''; }));
const finVals = () => G.spec.fin.map(([r, c]) => dpv(r, c).v);
const minOK = () => cached('mn', () => { const sh = S0(); for (const row of sh.f) if (row) for (const f of row) if (f && /МАКС|MAX/i.test(f)) return false; const v = finVals(); return G.spec.fin.every(([r, c], i) => v[i] === G.spec.mn[r][c]); });
const maxOK = () => cached('mx', () => { const v = finVals(); return G.spec.fin.every(([r, c], i) => v[i] === G.spec.mx[r][c]); });
const ansMaxOK = () => ansParts()[0] === G.spec.answer[0];
// раскраска поля
const bgOf = (r, c) => T.bgAt(S0(), r, c);
function colorOK(k) {
  return cached('co' + k, () => {
    const need = new Set(colorCells(k).map(x => x.join(','))), n = G.spec.n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const b = bgOf(r, c), want = need.has(r + ',' + c);
      if (want && !(b === k || (k !== 'r' && b === 'r' && isDead(r, c)))) return false;
      if (!want && b === k) return false;
    }
    return true;
  });
}
const paintOK = () => cached('pt', () => allCells().every(([r, c]) => { const b = bgOf(r, c); if (!b || !'yor'.includes(b)) return true; const [R, C] = P(r, c); return T.bgAt(S0(), R, C) === b; }));
// прямоугольники из списка клеток (для выделения с Ctrl)
function rects(list) {
  const set = new Set(list.map(x => x.join(','))), used = new Set(), out = [];
  [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([r, c]) => {
    if (used.has(r + ',' + c)) return;
    let c2 = c; while (set.has(r + ',' + (c2 + 1)) && !used.has(r + ',' + (c2 + 1))) c2++;
    let r2 = r; const rowFull = rr => { for (let k = c; k <= c2; k++) if (!set.has(rr + ',' + k) || used.has(rr + ',' + k)) return false; return true; };
    if (c2 === c) { while (set.has((r2 + 1) + ',' + c) && !used.has((r2 + 1) + ',' + c)) r2++; } else while (rowFull(r2 + 1)) r2++;
    for (let a = r; a <= r2; a++) for (let b = c; b <= c2; b++) used.add(a + ',' + b);
    out.push([r, c, r2, c2]);
  });
  return out;
}
const rTxt = ([r1, c1, r2, c2]) => r1 === r2 && c1 === c2 ? A(r1, c1) : `${A(r1, c1)}:${A(r2, c2)}`;
const rTxtP = ([r1, c1, r2, c2]) => rTxt([...P(r1, c1), ...P(r2, c2)]);
function selCovers(list) { // выделены ровно эти клетки (одной или несколькими областями)
  if (!onSheet(0) || T.edit) return false;
  const want = new Set(list.map(x => x.join(','))), got = new Set();
  for (const g of T.ranges(T.S())) { if ((g.r2 - g.r1 + 1) * (g.c2 - g.c1 + 1) > 2000) return false; for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) got.add(r + ',' + c); }
  return got.size === want.size && [...want].every(x => got.has(x));
}

/* =============================== step builders =============================== */
const info = (tip, opt = {}) => Object.assign({ info: true, tip }, opt);
// формула по кусочкам: литералы печатаем, ссылки — щелчком
function segs(text) {
  const out = []; let m; const re = /\$?([A-Z]{1,3})\$?(\d+)/g; let last = 0;
  while ((m = re.exec(text))) { if (m.index > last) out.push({ t: 'lit', s: text.slice(last, m.index) }); out.push({ t: 'ref', s: m[0], r: +m[2] - 1, c: T.CIDX(m[1]) }); last = m.index + m[0].length; }
  if (last < text.length) out.push({ t: 'lit', s: text.slice(last) });
  return out;
}
const segRe = (sg, k) => new RegExp('^' + sg.slice(0, k + 1).map(x => x.t === 'ref' ? `\\$?${L(x.c)}\\$?${x.r + 1}` : x.s.replace(/\s+/g, '').split('').map(ch => esc(ch) + '\\s*').join('')).join('\\s*') + (k === sg.length - 1 ? '\\s*$' : ''), 'i');
async function typeSegs(R, C, sg, from, to) {
  if (!editingAt(R, C)) { await clickCell(R, C); }
  const want = segRe(sg, from - 1);
  if (from > 0 && !want.test(et())) { const t = sg.slice(0, from).map(x => x.s).join(''); if (!T.edit) T.beginEdit(t); else T.setEditText(t, t.length); }
  for (let k = from; k <= to; k++) { const x = sg[k]; if (x.t === 'lit') await typeText(x.s); else await pointCell(x.r, x.c); }
}
/* набрать формулу в ячейке: выделить → набрать (одним или несколькими шагами) → Enter */
function formulaSteps(o) {
  const { id, R, C, text, ok } = o, sg = segs(text), Ad = A(R, C);
  const inEdit = () => ok() || editingAt(R, C);
  const steps = [{ id, tip: o.selTip || `Щёлкни ячейку <b>${Ad}</b>.`, why: o.selWhy, voice: o.selVoice, cell: () => [R, C], done: () => ok() || actAt(R, C) || editingAt(R, C), act: async () => clickCell(R, C) }];
  const parts = o.parts || [{ upto: sg.length - 1, tip: `Набери <code>${text}</code>`, why: o.why }];
  let from = 0;
  parts.forEach((p, i) => {
    const f0 = from, re = segRe(sg, p.upto);
    steps.push({ tip: p.tip, why: p.why, voice: p.voice, cell: () => [R, C], valid: i > 0 ? inEdit : undefined, back: id, chain: id + 'c', done: () => ok() || (editingAt(R, C) && re.test(et().replace(/\s+/g, ''))), act: async () => typeSegs(R, C, sg, f0, p.upto) });
    from = p.upto + 1;
  });
  steps.push({ tip: o.enterTip || 'Нажми <kbd>Enter</kbd>.', why: o.enterWhy, voice: o.enterVoice, cell: () => [R, C], valid: inEdit, back: id, chain: id + 'c', done: () => ok() && !editingAt(R, C), act: async () => { if (!editingAt(R, C)) await typeSegs(R, C, sg, 0, sg.length - 1); await pressEnter(); } });
  return steps;
}
/* протянуть: выделить источник → потянуть за квадратик */
function fillSteps(o) {
  const { id, src, to, ok } = o, [r1, c1, r2, c2] = src;
  const one = r1 === r2 && c1 === c2;
  const selected = () => selIs(r1, c1, r2, c2);
  return [
    { id, tip: o.selTip || (one ? `Выдели <b>${A(r1, c1)}</b>.` : `Выдели <b>${A(r1, c1)}:${A(r2, c2)}</b>: зажми мышь на ${A(r1, c1)} и протяни до ${A(r2, c2)}.`), why: o.selWhy, voice: o.selVoice, cell: one ? () => [r1, c1] : undefined, rect: one ? undefined : () => rangeRect(r1, c1, r2, c2),
      done: () => ok() || selected(), act: async () => { if (one) await clickCell(r1, c1); else await dragSel(r1, c1, r2, c2); } },
    { tip: o.tip, why: o.why, voice: o.voice, el: '#fh', valid: () => ok() || selected(), back: id, done: ok, act: async () => dragFill(to[0], to[1]) }
  ];
}
function colorSteps(k, opt = {}) {
  const sp = G.spec, list = colorCells(k), R = rects(list), ok = () => colorOK(k), id = 'col' + k;
  const where = R.map(rTxt).join(', ');
  return [
    { id, tip: opt.selTip || (R.length > 1 ? `Выдели <b>${where}</b> — с зажатым <kbd>Ctrl</kbd> (на Mac <kbd>⌘</kbd>) можно выделить несколько областей сразу.` : `Выдели <b>${where}</b>.`), why: opt.why, voice: opt.selVoice, rect: () => rangeRect(R[0][0], R[0][1], R[0][2], R[0][3]),
      done: () => ok() || selCovers(list), act: async () => { for (let i = 0; i < R.length; i++) await dragSel(...R[i], i > 0); } },
    { tip: 'Нажми <b>«Цвет фона»</b> — ведёрко на панели форматирования.', el: '.tbar [data-ic="bcol"]', valid: () => ok() || selCovers(list), back: id, done: () => ok() || T.pal, act: async () => { await cclick(elR('.tbar [data-ic="bcol"]')); T.palOpen(); } },
    { tip: `Выбери <b>${CNN[k]}</b>.`, el: () => $(`#palPop [data-bg="${k}"]`), valid: () => ok() || T.pal || selCovers(list), back: id, done: ok, act: async () => { if (!T.pal) T.palOpen(); await cclick(elR($(`#palPop [data-bg="${k}"]`))); T.applyBg(k); } }
  ];
}
function paintSteps() {
  const n = G.spec.n, [R0, C0] = P(0, 0), ok = paintOK;
  return [
    { id: 'pnt', tip: `Выдели всё поле <b>A1:${A(n - 1, n - 1)}</b>.`, why: 'Перенесём в таблицу сумм цвета и стены — чтобы сразу видеть, какие формулы исправлять.', rect: () => rangeRect(0, 0, n - 1, n - 1), done: () => ok() || selIs(0, 0, n - 1, n - 1) || !!T.painter, act: async () => dragSel(0, 0, n - 1, n - 1) },
    { tip: 'Нажми <b>кисточку</b> — «Клонировать форматирование».', why: 'Кисточка копирует только оформление: цвет и стены. Числа и формулы не трогает.', el: '.tbar [data-ic="clone"]', valid: () => ok() || selIs(0, 0, n - 1, n - 1) || !!T.painter, back: 'pnt', done: () => ok() || !!T.painter, act: async () => { await cclick(elR('.tbar [data-ic="clone"]')); T.painterStart(); } },
    { tip: `Щёлкни <b>${A(R0, C0)}</b> — левый верхний угол таблицы сумм.`, cell: () => [R0, C0], valid: () => ok() || !!T.painter, back: 'pnt', done: ok, act: async () => { ensureVisible(R0, C0); await cclick(cellRect(R0, C0)); T.painterApply(R0, C0); } }
  ];
}
function fixSteps(k, list, opt = {}) {
  if (!list.length) return [];
  const id = 'fx' + k + list[0].join('_'), ok = () => cached(id, () => list.every(([r, c]) => cellOK(r, c, 'true')));
  const [r0, c0] = list[0], [R, C] = P(r0, c0), first = () => cellOK(r0, c0, 'true');
  const steps = formulaSteps({ id, R, C, text: fText(r0, c0, 'true'), ok: () => ok() || first(), selTip: opt.selTip, selWhy: opt.selWhy, why: opt.why });
  const rest = list.slice(1);
  if (!rest.length) return steps;
  // одинаковые клетки — копируем исправленную формулу во все остальные сразу
  const restP = rest.map(([r, c]) => P(r, c)), RR = rects(restP);
  const clipFirst = () => !!T.clip && T.clip.g.r1 === R && T.clip.g.c1 === C && T.clip.g.r2 === R && T.clip.g.c2 === C;
  steps.push(
    { id: id + 's', tip: `Выдели <b>${A(R, C)}</b> и скопируй: <kbd>Ctrl</kbd>+<kbd>C</kbd> (или правая кнопка → «Копировать»).`, why: 'Остальные клетки этого цвета такие же — вставим в них ту же формулу. Адреса сдвинутся сами.', cell: () => [R, C], done: () => ok() || clipFirst(), act: async () => { await clickCell(R, C); await cclick(elR('.tbar [data-ic="copy"]')); T.copySel(); } },
    { tip: RR.length > 1 ? `Выдели остальные: <b>${RR.map(rTxt).join(', ')}</b> — с зажатым <kbd>Ctrl</kbd>.` : `Выдели <b>${RR.map(rTxt).join('')}</b>.`, rect: () => rangeRect(...RR[0]), valid: () => ok() || clipFirst(), back: id + 's', done: () => ok() || (clipFirst() && selCovers(restP)), act: async () => { for (let i = 0; i < RR.length; i++) await dragSel(...RR[i], i > 0); } },
    { tip: 'Вставь: <kbd>Ctrl</kbd>+<kbd>V</kbd>.', el: '.tbar [data-ic="paste"]', valid: () => ok() || (clipFirst() && selCovers(restP)), back: id + 's', done: ok, act: async () => { await cclick(elR('.tbar [data-ic="paste"]')); T.pasteClip(); } }
  );
  return steps;
}
function deadSteps() {
  const D = G.spec.dead.map(([r, c]) => P(r, c)), RR = rects(D), ok = deadOK;
  return [
    { id: 'dead', tip: `Выдели красную зону в таблице сумм: <b>${RR.map(rTxt).join(', ')}</b>.`, rect: () => rangeRect(...RR[0]), done: () => ok() || selCovers(D), act: async () => { for (let i = 0; i < RR.length; i++) await dragSel(...RR[i], i > 0); } },
    { tip: 'Нажми <kbd>Delete</kbd>.', why: 'Удаляем только числа — цвет останется. Пустые клетки МАКС и МИН просто пропускают.', rect: () => rangeRect(...RR[0]), valid: () => ok() || selCovers(D), back: 'dead', done: ok, act: async () => { await wait(300); T.clearSel(); } }
  ];
}
function replaceSteps() {
  const ok = minOK;
  return [
    { id: 'rpl', tip: 'Нажми <kbd>Ctrl</kbd>+<kbd>H</kbd> — откроется «Найти и заменить». Или кнопка с лупой на панели.', why: 'Минимум считается той же таблицей — только вместо МАКС нужна МИН. Заменим во всех формулах разом.', el: '.tbar [data-ic="find"]', done: () => ok() || T.fr.open, act: async () => { await cclick(elR('.tbar [data-ic="find"]')); T.frOpen(); } },
    { tip: 'В поле <b>«Найти»</b> напиши <kbd>МАКС</kbd>.', el: '#frFind', valid: () => ok() || T.fr.open, back: 'rpl', done: () => ok() || /^макс$/i.test(T.fr.find.trim()), act: async () => { await cclick(elR('#frFind')); T.frSet(''); for (const ch of 'МАКС') { T.frSet(T.fr.find + ch); await wait(70); } } },
    { tip: 'В поле <b>«Заменить»</b> напиши <kbd>МИН</kbd>.', el: '#frRepl', valid: () => ok() || T.fr.open, back: 'rpl', done: () => ok() || /^мин$/i.test(T.fr.repl.trim()), act: async () => { await cclick(elR('#frRepl')); T.frSet(undefined, ''); for (const ch of 'МИН') { T.frSet(undefined, T.fr.repl + ch); await wait(70); } } },
    { tip: 'Нажми <b>«Заменить все»</b>.', el: '#frAll', valid: () => ok() || T.fr.open, back: 'rpl', done: ok, act: async () => { await cclick(elR('#frAll')); T.frAll(); } },
    { tip: 'Закрой окно — кнопка <b>«Закрыть»</b>.', el: '#frClose', done: () => ok() && !T.fr.open, act: async () => { await cclick(elR('#frClose')); T.frClose(); } }
  ];
}
const maxStep = tipTxt => ({ id: 'amax', tip: tipTxt, el: '#ansIn', done: () => ansMaxOK() || G.answered, act: async () => setAnswer(String(G.spec.answer[0])) });
const answerStep = tipTxt => ({ id: 'ans', tip: tipTxt, el: '#ansIn', done: () => G.answered, act: async () => { await setAnswer(G.spec.answer.join(' ')); await wait(250); checkAnswer(); } });

/* =============================== stages =============================== */
function buildStages(spec) {
  const st = [], n = spec.n, mv = spec.mv, [sr, sc] = spec.st, full = spec.mode === 'full';
  const [SR, SC] = P(sr, sc), hd = spec.t.mv === 'lu' ? -1 : 1, vd = spec.t.mv === 'rd' ? 1 : -1;
  const hEnd = hd > 0 ? n - 1 : 0, vEnd = vd > 0 ? n - 1 : 0;
  const [mx, mn] = spec.answer, finTxt = spec.fin.map(([r, c]) => A(r, c)).join(' и ');
  const pay = spec.pay ? 'плату' : 'монету', coinW = spec.pay ? 'плата' : 'монета';
  const v = (r, c) => spec.mx[r][c];
  // --- разметка
  if (spec.colors) {
    const yR = rects(spec.Y).map(rTxt).join(', '), oR = rects(spec.O).map(rTxt).join(', ');
    st.push({ key: 'cy', t: 'Жёлтые клетки', sub: spec.ySide, s: colorSteps('y'), goal: () => colorOK('y'), g: 0,
      h1: `Покрась жёлтым клетки поля, у которых <b>${spec.ySide}</b>.`,
      h2: `Робот ходит ${mv.h} и ${mv.v}. Если у клетки ${spec.ySide} — оттуда в неё не прийти. Таких клеток ${spec.Y.length}: <b>${yR}</b>. Выдели их и нажми «Цвет фона» → «Жёлтый».`,
      anchor: () => rangeRect(...rects(spec.Y)[0]) });
    st.push({ key: 'co', t: 'Оранжевые клетки', sub: spec.oSide, s: colorSteps('o'), goal: () => colorOK('o'), g: 0,
      h1: `Покрась оранжевым клетки, у которых <b>${spec.oSide}</b>.`,
      h2: `Клетки, у которых ${spec.oSide}: <b>${oR}</b>. Несколько областей выделяй с зажатым <kbd>Ctrl</kbd>, потом «Цвет фона» → «Оранжевый».`,
      anchor: () => rangeRect(...rects(spec.O)[0]) });
    if (spec.dead.length) {
      const dR = rects(spec.dead).map(rTxt).join(', ');
      st.push({ key: 'cr', t: 'Красная зона', sub: 'туда не попасть', s: colorSteps('r'), goal: () => colorOK('r'), g: 0,
        h1: 'Найди клетки, куда робот вообще не может попасть, и покрась их красным.',
        h2: `Там, где цвета «наехали» и клетку закрыли стена и край поля, робот не пройдёт. Отсюда и вся область за ней недостижима: <b>${dR}</b>. Покрась её красным.`,
        anchor: () => rangeRect(...rects(spec.dead)[0]) });
    }
  }
  // --- таблица сумм
  const startF = fText(sr, sc, 'naive');
  const eh = [sr, sc + hd], ev = [sr + vd, sc], ce = [sr + vd, sc + hd];
  const PH = P(...eh), PV = P(...ev), PC = P(...ce), endH = P(sr, hEnd), endV = P(vEnd, sc), cEndV = P(vEnd, sc + hd), cEndH = P(vEnd, hEnd);
  const fH = fText(...eh, 'naive'), fV = fText(...ev, 'naive'), fC = fText(...ce, 'naive');
  if (full) {
    st.push({ key: 'start', t: 'Старт', sub: A(SR, SC), g: 1, goal: startOK,
      h1: `В ${A(SR, SC)} — сумма на старте.`,
      s: [info(`Робот стартует в <b>${A(sr, sc)}</b> и идёт <b>${mv.h}</b> или <b>${mv.v}</b> до <b>${finTxt}</b>. Таблицу сумм строим ниже: <b>${PA(0, 0)}:${PA(n - 1, n - 1)}</b>. Каждая её клетка — под своей клеткой поля, на ${P(0, 0)[0]} строк ниже.`, { why: 'В клетке таблицы сумм будет записано, сколько монет робот соберёт к этой клетке — по самому выгодному пути.', voice: `Робот стартует в ${A(sr, sc)} и идёт ${mv.h} или ${mv.v} до ${finTxt}. Таблицу сумм строим ниже. Каждая её клетка — под своей клеткой поля. В ней будет записано, сколько монет робот соберёт к этой клетке по самому выгодному пути.` }),
        ...formulaSteps({ id: 'fs', R: SR, C: SC, text: startF, ok: startOK, selWhy: `${A(SR, SC)} — пара для ${A(sr, sc)}, клетки старта. Робот только начал путь.`,
          parts: [{ upto: 1, tip: `Напечатай <kbd>=</kbd> и щёлкни <b>${A(sr, sc)}</b>.`, why: `На старте робот уже взял монету — сумма равна ей. Щелчок сам вставит адрес в формулу.` }],
          enterWhy: `В ${A(SR, SC)} появилось ${coin(sr, sc)} — монета стартовой клетки.` })] });
    const rowNm = sr === n - 1 ? 'нижняя строка' : 'верхняя строка', colNm = sc === 0 ? 'левый столбец' : 'правый столбец';
    st.push({ key: 'eh', t: `Край: ${rowNm}`, sub: `${A(...PH)} → ${A(...endH)}`, g: 1, goal: () => startOK() && edgeHOK(),
      h1: `${rowNm[0].toUpperCase() + rowNm.slice(1)}: робот приходит только ${mv.hs}.`,
      s: [...formulaSteps({ id: 'feh', R: PH[0], C: PH[1], text: fH, ok: () => cellOK(...eh, 'naive') || edgeHOK(), selWhy: `В этом ряду робот может прийти только ${mv.hs}: ${mv.vs} — край поля.`,
          parts: [{ upto: 3, tip: `Набери <code>${fH}</code>: напечатай <kbd>=</kbd>, щёлкни ${A(...P(sr, sc))}, напечатай <kbd>+</kbd>, щёлкни ${A(...eh)}.`, why: `Сумма соседа ${mv.hs} плюс монета этой клетки. Монету берём из поля: ${A(...eh)} — пара для ${A(...PH)}.`, voice: `Набери формулу: равно, щёлкни ${A(...P(sr, sc))}, плюс, щёлкни ${A(...eh)}. Это сумма соседа ${mv.hs} плюс монета этой клетки. Монету берём из поля.` }],
          enterWhy: `${coin(sr, sc)} + ${coin(...eh)} = ${v(...eh)}.` }),
        ...fillSteps({ id: 'fleh', src: [...PH, ...PH], to: endH, ok: edgeHOK, selTip: `Снова выдели <b>${A(...PH)}</b>.`, selWhy: 'Протянем формулу на весь ряд.',
          tip: `Потяни квадратик в правом нижнем углу <b>${A(...PH)}</b> ${mv.hnext} до <b>${A(...endH)}</b>.`, why: `Формула едет вместе с клеткой: в ${A(PH[0], PH[1] + hd)} станет <code>${fText(sr, sc + 2 * hd, 'naive')}</code> — снова «сосед ${mv.hs} + монета».` })] });
    st.push({ key: 'ev', t: `Край: ${colNm}`, sub: `${A(...PV)} → ${A(...endV)}`, g: 1, goal: () => startOK() && edgeHOK() && edgeVOK(),
      h1: `${colNm[0].toUpperCase() + colNm.slice(1)}: робот приходит только ${mv.vs}.`,
      s: [...formulaSteps({ id: 'fev', R: PV[0], C: PV[1], text: fV, ok: () => cellOK(...ev, 'naive') || edgeVOK(), selWhy: `В этом столбце робот приходит только ${mv.vs}: ${mv.hs} — край поля.`,
          parts: [{ upto: 3, tip: `Набери <code>${fV}</code>.`, why: `Сосед ${mv.vs} плюс монета ${A(...ev)}.`, voice: `Набери формулу: равно, щёлкни ${A(...P(sr, sc))}, плюс, щёлкни ${A(...ev)}. Сосед ${mv.vs} плюс монета.` }],
          enterWhy: `${coin(sr, sc)} + ${coin(...ev)} = ${v(...ev)}.` }),
        ...fillSteps({ id: 'flev', src: [...PV, ...PV], to: endV, ok: edgeVOK, selTip: `Снова выдели <b>${A(...PV)}</b>.`,
          tip: `Потяни квадратик ${mv.vnext} до <b>${A(...endV)}</b>.`, why: `Тянуть можно в любую сторону. Робот идёт ${mv.v} — и мы тянем ${mv.vnext}.` })] });
    const fl = fText(...ce, 'naive'), sg = segs(fl);
    st.push({ key: 'center', t: 'Центр: МАКС', sub: 'одна формула на всё', g: 1, goal: () => startOK() && edgesOK() && centerOK(),
      h1: 'В остальные клетки — МАКС из двух соседей плюс монета.',
      s: [...formulaSteps({ id: 'fc', R: PC[0], C: PC[1], text: fl, ok: () => cellOK(...ce, 'naive') || centerOK(),
          selWhy: `Сюда робот приходит либо ${mv.hs} — из ${A(...P(ce[0], ce[1] - hd))} (там ${v(ce[0], ce[1] - hd)}), либо ${mv.vs} — из ${A(...P(ce[0] - vd, ce[1]))} (там ${v(ce[0] - vd, ce[1])}). Нужна наибольшая сумма — берём больший из соседей.`,
          selVoice: `Щёлкни ${A(...PC)}. Сюда робот приходит либо ${mv.hs}, либо ${mv.vs}. Нужна наибольшая сумма — значит, берём больший из двух соседей.`,
          parts: [
            { upto: 0, tip: 'Напечатай <code>=МАКС(</code>', why: 'МАКС выбирает большее из чисел. Пишем русскими буквами, адреса — латиницей.' },
            { upto: 3, tip: `Щёлкни <b>${sg[1].s}</b>, напечатай <kbd>;</kbd> и щёлкни <b>${sg[3].s}</b>.`, why: `Два соседа через точку с запятой: ${mv.hs} и ${mv.vs}.` },
            { upto: 5, tip: `Напечатай <code>)+</code> и щёлкни <b>${sg[5].s}</b>.`, why: `Закрываем скобку и прибавляем монету этой клетки — ${sg[5].s} в поле.` }],
          enterWhy: `Больший сосед ${Math.max(v(ce[0], ce[1] - hd), v(ce[0] - vd, ce[1]))}, плюс монета ${coin(...ce)} — получилось ${v(...ce)}.` }),
        ...fillSteps({ id: 'flc1', src: [...PC, ...PC], to: cEndV, ok: () => centerOK() || cached('c1', () => live(centerCells()).filter(([, c]) => c === ce[1]).every(([r, c]) => anyOK(r, c))), selTip: `Снова выдели <b>${A(...PC)}</b>.`,
          tip: `Потяни квадратик ${mv.vnext} до <b>${A(...cEndV)}</b>.`, why: 'Сначала заполним весь столбик.' }),
        ...fillSteps({ id: 'flc2', src: [Math.min(PC[0], cEndV[0]), PC[1], Math.max(PC[0], cEndV[0]), PC[1]], to: cEndH, ok: centerOK,
          tip: `Потяни квадратик ${mv.hnext} до столбца <b>${L(cEndH[1])}</b>.`, why: 'Весь столбик едет вправо одним движением — таблица заполнится целиком.' }),
        info(`Готово! В <b>${A(...P(...spec.fin[0]))}</b> — финише — <b>${mx}</b>. Это максимальная сумма: компьютер сам выбрал лучший путь из десятков тысяч.`, { voice: `Готово! В финише — ${mx}. Это максимальная сумма. Компьютер сам выбрал лучший путь из десятков тысяч.` })] });
  } else {
    st.push({ key: 'edge', t: 'Старт и края', sub: 'одна дорога', g: 1, goal: () => startOK() && edgesOK(),
      h1: `Построй таблицу сумм под полем: старт и два края.`,
      h2: `Таблица сумм начинается с <b>${A(...P(0, 0))}</b>. Старт <b>${A(SR, SC)}</b>: <code>${startF}</code>. Край-строка <b>${A(...PH)}</b>: <code>${fH}</code> — протяни ${mv.hnext}. Край-столбец <b>${A(...PV)}</b>: <code>${fV}</code> — протяни ${mv.vnext}.`,
      voice: `Таблица сумм — под полем. Старт: равно ${A(sr, sc)}. Край-строка: сосед ${mv.hs} плюс монета — протяни ${mv.hnext}. Край-столбец: сосед ${mv.vs} плюс монета — протяни ${mv.vnext}.`,
      anchor: () => cellRect(SR, SC),
      s: [...formulaSteps({ id: 'fs', R: SR, C: SC, text: startF, ok: startOK }),
        ...formulaSteps({ id: 'feh', R: PH[0], C: PH[1], text: fH, ok: () => cellOK(...eh, 'naive') || edgeHOK() }),
        ...fillSteps({ id: 'fleh', src: [...PH, ...PH], to: endH, ok: edgeHOK }),
        ...formulaSteps({ id: 'fev', R: PV[0], C: PV[1], text: fV, ok: () => cellOK(...ev, 'naive') || edgeVOK() }),
        ...fillSteps({ id: 'flev', src: [...PV, ...PV], to: endV, ok: edgeVOK })] });
    st.push({ key: 'center', t: 'Центр: МАКС', sub: 'одна формула на всё', g: 1, goal: () => startOK() && edgesOK() && centerOK(),
      h1: 'Остальные клетки: МАКС из двух соседей плюс монета.',
      h2: `В <b>${A(...PC)}</b>: <code>${fC}</code>. Протяни ${mv.vnext} до строки ${cEndV[0] + 1}, потом весь столбик — ${mv.hnext} до столбца ${L(cEndH[1])}. Стены пока не трогаем.`,
      voice: `В ${A(...PC)} — МАКС из соседа ${mv.hs} и соседа ${mv.vs}, плюс монета. Протяни ${mv.vnext}, потом весь столбик ${mv.hnext}. Стены пока не трогаем.`,
      anchor: () => cellRect(...PC),
      s: [...formulaSteps({ id: 'fc', R: PC[0], C: PC[1], text: fC, ok: () => cellOK(...ce, 'naive') || centerOK() }),
        ...fillSteps({ id: 'flc1', src: [...PC, ...PC], to: cEndV, ok: () => centerOK() || cached('c1', () => live(centerCells()).filter(([, c]) => c === ce[1]).every(([r, c]) => anyOK(r, c))) }),
        ...fillSteps({ id: 'flc2', src: [Math.min(PC[0], cEndV[0]), PC[1], Math.max(PC[0], cEndV[0]), PC[1]], to: cEndH, ok: centerOK })] });
  }
  // --- стены
  if (spec.colors) {
    st.push({ key: 'paint', t: 'Перенести разметку', sub: 'кисточка', s: paintSteps(), goal: paintOK, g: 2,
      h1: 'Перенеси цвета и стены поля в таблицу сумм.',
      h2: `Выдели поле <b>A1:${A(n - 1, n - 1)}</b>, нажми кисточку «Клонировать форматирование» и щёлкни <b>${A(...P(0, 0))}</b>. Перенесётся только оформление — формулы останутся.`,
      voice: 'Выдели всё поле, нажми кисточку «Клонировать форматирование» и щёлкни левый верхний угол таблицы сумм. Перенесётся только оформление: цвета и стены.',
      anchor: () => elR('.tbar [data-ic="clone"]') });
    ['y', 'o'].forEach(k => {
      const list = fixCells(k); if (!list.length) return;
      const side = k === 'y' ? spec.ySide : spec.oSide, [r0, c0] = list[0], s = DP.src(spec.t, r0, c0), from = s.hb ? mv.vs : mv.hs;
      st.push({ key: 'f' + k, t: `${CN1[k]}: исправить`, sub: side, s: fixSteps(k, list), goal: () => fixOK(k), g: 2,
        h1: `В ${k === 'y' ? 'жёлтых' : 'оранжевых'} клетках таблицы сумм убери соседа за стеной.`,
        h2: `У ${k === 'y' ? 'жёлтых' : 'оранжевых'} клеток ${side} — робот приходит только ${from}. В <b>${PA(r0, c0)}</b> вместо МАКС: <code>${fText(r0, c0, 'true')}</code>. Скопируй её и вставь во все остальные ${k === 'y' ? 'жёлтые' : 'оранжевые'}${spec.dead.length ? ' (кроме красных)' : ''} — адреса сдвинутся сами.`,
        voice: `У ${k === 'y' ? 'жёлтых' : 'оранжевых'} клеток ${side}, значит робот приходит только ${from}. В первой такой клетке напиши формулу без МАКС: сосед ${from} плюс монета. Потом скопируй её и вставь во все остальные клетки этого цвета.`,
        anchor: () => cellRect(...P(r0, c0)) });
    });
  } else if (spec.walls) {
    st.push({ key: 'fw', t: 'Стены', sub: 'клетки у стен', s: [...fixSteps('w', live(spec.H.filter(([r, c]) => !spec.V.some(x => x[0] === r && x[1] === c)))), ...fixSteps('w', live(spec.V.filter(([r, c]) => !spec.H.some(x => x[0] === r && x[1] === c))))], goal: wallsOK, g: 2,
      h1: 'Исправь формулы в клетках у стен.',
      h2: `Где стена ${mv.hs} — формула «сосед ${mv.vs} + монета». Где стена ${mv.vs} — «сосед ${mv.hs} + монета». Удобно сначала разметить такие клетки цветом.`,
      anchor: () => null });
  }
  if (spec.dead.length) {
    st.push({ key: 'dead', t: 'Удалить красную зону', sub: 'Delete', s: deadSteps(), goal: deadOK, g: 2,
      h1: 'Удали из таблицы сумм клетки, куда робот не попадает.',
      h2: `Выдели в таблице сумм красную зону — <b>${rects(spec.dead.map(([r, c]) => P(r, c))).map(rTxt).join(', ')}</b> — и нажми <kbd>Delete</kbd>. Пустые клетки МАКС и МИН пропускают.`,
      voice: 'Выдели в таблице сумм красную зону и нажми делит. Пустые клетки МАКС и МИН просто пропускают.',
      anchor: () => cellRect(...P(...spec.dead[0])) });
  }
  // --- ответ
  const many = spec.fin.length > 1;
  st.push({ key: 'max', t: 'Записать максимум', sub: String(mx), g: 3, goal: ansMaxOK,
    h1: many ? 'Найди все угловые клетки-финиши и запиши наибольшую сумму.' : `Запиши максимум из ${A(...P(...spec.fin[0]))}.`,
    h2: many ? `Финиш — клетка со стеной справа и снизу. Их несколько: найди все и сравни суммы в таблице. Наибольшую впиши в поле «Ответ».` : `Максимум — в финише <b>${A(...P(...spec.fin[0]))}</b>. Впиши его в поле «Ответ» сразу, до замены на МИН.`,
    anchor: () => elR('#ansIn'),
    s: [maxStep(many ? `Впиши в поле «Ответ» наибольшую из сумм в финишах <b>${spec.fin.map(([r, c]) => PA(r, c)).join(', ')}</b> — это <b>${mx}</b>.` : `Впиши <b>${mx}</b> в поле «Ответ» справа — пока только максимум.`)] });
  if (full) st[st.length - 1].s[0].why = 'Запишем сразу: после замены МАКС на МИН это число из таблицы исчезнет.';
  st.push({ key: 'min', t: 'Минимум: Ctrl+H', sub: 'МАКС → МИН', g: 3, goal: minOK,
    h1: 'Посчитай минимум той же таблицей.',
    h2: 'Нажми <kbd>Ctrl</kbd>+<kbd>H</kbd>: найти <b>МАКС</b>, заменить на <b>МИН</b> → «Заменить все». Таблица пересчитается сама.',
    voice: 'Нажми контрол аш. Найти: МАКС, заменить на: МИН. Нажми «Заменить все» — таблица пересчитается сама.',
    anchor: () => elR('.tbar [data-ic="find"]'),
    s: [...replaceSteps(), ...(full ? [info(`В <b>${A(...P(...spec.fin[0]))}</b> теперь <b>${mn}</b> — минимальная сумма. Ничего пересчитывать вручную не пришлось.`, { voice: `В финише теперь ${mn} — минимальная сумма. Ничего пересчитывать вручную не пришлось.` })] : [])] });
  st.push({ key: 'ans', t: 'Ответ', sub: `${mx} ${mn}`, g: 3, goal: () => G.answered,
    h1: 'Допиши минимум и проверь ответ.',
    h2: many ? 'Найди наименьшую сумму среди всех финишей и допиши её через пробел. Сначала максимум, потом минимум.' : 'Допиши через пробел минимум из финиша. Порядок — как в условии: сначала максимум, потом минимум.',
    anchor: () => elR('#ansIn'),
    s: [answerStep(`Допиши через пробел <b>${mn}</b> и нажми «Проверить». Получится <b>${mx} ${mn}</b>.`), ...(full ? [info(`Готово! Ответ <b>${mx} ${mn}</b>. Ты решил задание 18 так же, как на экзамене.`, { final: true, voice: `Готово! Ответ: ${mx} ${mn}. Ты решил задание восемнадцать так же, как на экзамене.` })] : [])] });
  addRecaps(st, spec);
  return st;
}
/* итог этапа: короткая похвала + что получилось (озвучивается) */
function addRecaps(st, spec) {
  const R = {
    cy: 'Отлично! Жёлтые клетки отмечены.', co: 'Супер! Оранжевые тоже на месте.', cr: 'Есть! Красная зона найдена — туда робот не попадёт.',
    start: 'Отлично! Старт готов: сумма равна монете.', eh: 'Супер! Весь нижний ряд посчитан.', ev: 'Есть! И левый столбец тоже.',
    edge: 'Хорошо! Старт и оба края готовы.', center: 'Отлично! Таблица сумм заполнена.', paint: 'Супер! Стены и цвета теперь видны и в таблице сумм.',
    fy: 'Отлично! Жёлтые клетки больше не смотрят сквозь стену.', fo: 'Есть! Оранжевые тоже исправлены.', fw: 'Отлично! Стены учтены.',
    dead: 'Супер! Красная зона удалена.', max: 'Отлично! Максимум записан. Теперь минимум.', min: 'Есть! Все МАКС заменены на МИН.'
  };
  st.forEach(x => { x.recap = R[x.key] || ''; if (spec.mode === 'full' && x.s.length && x.s[x.s.length - 1].info) x.recap = ''; });
}
const GROUPS = ['Разметить поле', 'Построить таблицу сумм', 'Учесть стены', 'Ответ'];
const GROUP_SUB = ['цветом — клетки у стен и красная зона', 'старт, края, центр — и протянуть', 'исправить формулы у стен', 'максимум, Ctrl+H → минимум'];

/* =============================== checker =============================== */
function stIdx(key) { return G.stages.findIndex(s => s.key === key); }
function reached(key) { const i = stIdx(key); return i >= 0 && curStageIdx() >= i; }
function why(r, c) { // почему формула в клетке таблицы сумм неверна
  const sp = G.spec, d = dpv(r, c), at = [0, d.R, d.C], Ad = A(d.R, d.C), rf = refsOf(d.f), s = DP.src(sp.t, r, c), n = sp.n;
  const coinA = A(r, c), fieldRefs = [...rf].filter(a => { const m = /^([A-Z]+)(\d+)$/.exec(a); return m && +m[2] <= n && T.CIDX(m[1]) < n; });
  if (!rf.has(coinA)) {
    if (fieldRefs.length) return `В <b>${Ad}</b> не та ${sp.pay ? 'плата' : 'монета'}: <b>${fieldRefs[0]}</b>. Для этой клетки нужна <b>${coinA}</b> — клетка поля на том же месте.`;
    return `В <b>${Ad}</b> не прибавлена ${sp.pay ? 'плата' : 'монета'} клетки — <b>${coinA}</b> из поля.`;
  }
  const naiveP = DP.preds(sp.t, r, c, true).map(([a, b]) => PA(a, b));
  const dpRefs = [...rf].filter(a => a !== coinA && !fieldRefs.includes(a));
  const stray = dpRefs.filter(a => !naiveP.includes(a));
  if (stray.length) return `В <b>${Ad}</b> ссылка на <b>${stray[0]}</b>. Робот приходит только из соседних клеток: ${[s.h && `${sp.mv.hs} — ${PA(...s.h)}`, s.v && `${sp.mv.vs} — ${PA(...s.v)}`].filter(Boolean).join(', ')}.`;
  if (isStart(r, c)) return `В старте <b>${Ad}</b> — только монета: <code>=${coinA}</code>.`;
  if (naiveP.length === 2 && dpRefs.length === 1 && !(s.hb || s.vb)) return `В <b>${Ad}</b> учтён только один сосед. Робот может прийти и ${sp.mv.hs}, и ${sp.mv.vs}: нужна <code>${fText(r, c, 'naive')}</code>.`;
  if (/\*|\//.test(d.f)) return `В <b>${Ad}</b> суммы только складываются: сосед + ${sp.pay ? 'плата' : 'монета'}.`;
  return `В <b>${Ad}</b> получилось ${d.v}, а должно быть ${expVal(r, c, false, /МИН|MIN/i.test(d.f) ? 'min' : 'max')}. Формула: <code>${fText(r, c, 'true')}</code>.`;
}
function diagnose(deep) {
  const sp = G.spec, out = []; if (!sp) return out;
  if (T.pop || T.menu || T.pal) return null;
  const sh = S0(), n = sp.n;
  // поле не трогаем
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (T.fx(sh, r, c) || T.raw(sh, r, c) !== sp.t.grid[r][c]) { out.push({ id: 'fld' + r + '_' + c, at: [0, r, c], msg: `Поле изменено: в <b>${A(r, c)}</b> была ${sp.pay ? 'плата' : 'монета'} <b>${sp.t.grid[r][c]}</b>. Верни её: <kbd>Ctrl</kbd>+<kbd>Z</kbd>. Таблицу сумм строим отдельно, начиная с <b>${PA(0, 0)}</b>.` }); return out; }
  }
  // ошибки и формулы в таблице сумм
  let maks = 0, mins = 0;
  const order = DP.order(sp.t);
  for (const [r, c] of order) {
    const d = dpv(r, c); if (!d.f) continue;
    if (/МАКС|MAX/i.test(d.f)) maks++; if (/МИН|MIN/i.test(d.f)) mins++;
    if (isErr(d.v)) { out.push({ id: 'e' + r + '_' + c, at: [0, d.R, d.C], msg: d.v === '#ИМЯ?' ? `В <b>${A(d.R, d.C)}</b> ошибка #ИМЯ? — функцию пишем русскими: <b>МАКС</b>, адреса — латиницей.` : d.v === 'Ошибка:522' ? `В <b>${A(d.R, d.C)}</b> циклическая ссылка — формула ссылается сама на себя.` : `В <b>${A(d.R, d.C)}</b> ошибка ${d.v}. Проверь скобки и точку с запятой между соседями.` }); return out; }
    if (isDead(r, c)) continue;
    if (!anyOK(r, c)) { out.push({ id: 'w' + r + '_' + c + d.f, at: [0, d.R, d.C], msg: why(r, c) }); return out; }
  }
  if (maks && mins) out.push({ id: 'mix', at: [0, ...P(...sp.fin[0])], msg: 'В таблице часть формул с МАКС, часть — с МИН. Замени во всех сразу: <kbd>Ctrl</kbd>+<kbd>H</kbd> → «Заменить все».' });
  if (!maks && mins && !ansMaxOK() && !G.answered && stIdx('max') >= 0) out.push({ id: 'lostmax', at: [0, ...P(...sp.fin[0])], msg: 'МАКС уже заменён на МИН, а максимум не записан. Нажми <kbd>Ctrl</kbd>+<kbd>Z</kbd>, впиши максимум в поле «Ответ» и снова замени.' });
  // раскраска
  if (sp.colors && (reached('cy') || deep)) {
    for (const k of ['y', 'o', 'r']) {
      if (k === 'r' && !sp.dead.length) continue;
      const need = new Set(colorCells(k).map(x => x.join(',')));
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (bgOf(r, c) === k && !need.has(r + ',' + c)) {
        const msg = k === 'r' ? `<b>${A(r, c)}</b> покрашена красным, но робот туда попадает.` : `<b>${A(r, c)}</b> покрашена ${CN[k]}, но у неё нет: «${k === 'y' ? sp.ySide : sp.oSide}». Сними цвет: «Цвет фона» → «Нет заливки».`;
        out.push({ id: 'cl' + k + r + '_' + c, at: [0, r, c], msg }); return out;
      }
    }
  }
  // стены: формула смотрит сквозь стену
  if (deep) {
    for (const [r, c] of order) {
      if (isDead(r, c) || isStart(r, c)) continue; const s = DP.src(sp.t, r, c); if (!(s.hb || s.vb)) continue;
      const d = dpv(r, c); if (!d.f) continue;
      if (!cellOK(r, c, 'true')) {
        const k = sp.colors ? ((s.hb ? sp.colors.y === 'H' : sp.colors.y === 'V') ? 'y' : 'o') : '';
        const side = s.hb ? sp.mv.hw : sp.mv.vw, ok = s.hb ? s.v : s.h, okS = s.hb ? sp.mv.vs : sp.mv.hs;
        out.push({ id: 'wl' + r + '_' + c, at: [0, d.R, d.C], msg: `У <b>${A(r, c)}</b> ${side} — сквозь неё робот не пройдёт. В <b>${A(d.R, d.C)}</b> нужен только сосед ${okS}: <code>=${PA(...ok)}+${A(r, c)}</code>.` });
        return out;
      }
    }
  }
  // красная зона
  if (sp.dead.length && deep) {
    const bad = sp.dead.find(([r, c]) => { const d = dpv(r, c); return d.f || d.v !== ''; });
    if (bad) { const d = dpv(...bad); out.push({ id: 'dz', at: [0, d.R, d.C], msg: `В красную зону робот не попадает, а в <b>${A(d.R, d.C)}</b> есть число. Выдели всю красную зону в таблице сумм и нажми <kbd>Delete</kbd>.` }); }
  }
  return out;
}

// показ ошибок
const echk = $('#echk'), ering = $('#eRing'), feed = $('#feed');
let curIssue = null, dismissed = new Set(), fixTimer = 0;
function issueRect(it) { const [si, r, c] = it.at; if (!onSheet(si)) return elR(tabEl(si)); ensureVisible(r, c); return cellRect(r, c, si); }
function runChecker() {
  if (!G.spec || !T.started || G.busy) return;
  if (T.edit) return;
  const iss = diagnose(); if (iss === null) return;
  const ids = new Set(iss.map(x => x.id));
  iss.forEach(it => {
    if (!G.errSeen.has(it.id)) { G.errSeen.set(it.id, { msg: it.msg, fixed: false }); feedAdd(it.id, it.msg, 'err'); }
    else { const e = G.errSeen.get(it.id); if (e.fixed) { e.fixed = false; feedAdd(it.id, it.msg, 'err'); } }
  });
  G.errSeen.forEach((e, id) => { if (!e.fixed && !ids.has(id)) { e.fixed = true; feedAdd(id, 'Исправлено: ' + strip(e.msg).slice(0, 70) + '…', 'ok'); } });
  updCount(iss.length);
  const it = iss.find(x => !dismissed.has(x.id + '|' + x.msg));
  if (it) showIssue(it);
  else if (curIssue && !ids.has(curIssue.id)) { echk.classList.add('fixed'); $('.eh', echk).textContent = 'Исправлено'; $('#eMsg').innerHTML = 'Отлично, ошибки больше нет.'; ering.classList.remove('on'); clearTimeout(fixTimer); fixTimer = setTimeout(hideIssue, 1600); curIssue = null; }
  else if (!it) hideIssue(true);
}
const strip = s => s.replace(/<[^>]+>/g, '');
function showIssue(it) {
  clearTimeout(fixTimer);
  const same = curIssue && curIssue.id === it.id && curIssue.msg === it.msg;
  curIssue = it;
  echk.classList.remove('fixed'); $('.eh', echk).textContent = 'Проверяющий';
  if (!same) $('#eMsg').innerHTML = it.msg;
  echk.classList.add('on');
  const R = issueRect(it);
  if (R) { Object.assign(ering.style, { left: (R.x - 2) + 'px', top: (R.y - 2) + 'px', width: (R.w + 4) + 'px', height: (R.h + 4) + 'px' }); if (!same) { ering.classList.remove('on'); void ering.offsetWidth; } ering.classList.add('on'); } else ering.classList.remove('on');
}
function hideIssue(keepRing) { echk.classList.remove('on', 'fixed'); ering.classList.remove('on'); curIssue = null; }
$('#eOk').addEventListener('click', () => { if (curIssue) dismissed.add(curIssue.id + '|' + curIssue.msg); hideIssue(); });
function feedAdd() {}
function updCount() {}
function feedReset() {}

/* =============================== engine =============================== */
const coach = $('#coach'), spot = $('#spot'), tip = $('#ctip');
function load(n) {
  quiet();
  const spec = prep(Object.assign({}, LEVELS[n - 1]));
  G.lv = n; G.spec = spec; G.mode = spec.mode; G.answered = false; G.i = 0; G.si = 0; G.auto = false; G.busy = false; G.tier = 0; G.cost = 0; G.shows = 0; G.wrong = 0; G.errSeen = new Map(); G.finished = false; G.watched = false; G.nudged = false; G.praised = new Set();
  dismissed = new Set(); hideIssue(); feedReset(); hideNudge();
  T.reset(spec.key);
  G.stages = buildStages(spec);
  G.steps = []; G.stages.forEach((st, si) => st.s.forEach(s => { s.stage = si; G.steps.push(s); }));
  G.t0 = Date.now(); G.tEnd = 0; G.lastProg = Date.now();
  $('#qBox').innerHTML = spec.q; $('#lvTag').textContent = n; $('#lvTitle').textContent = `Уровень ${n} из 4`; $('#lvSub').textContent = ({ full: 'Подсказка на каждый шаг', stage: 'Подсказка на этап', plan: 'Только план', exam: 'Экзамен' })[spec.mode];
  $('#timer').classList.toggle('exam', spec.mode === 'exam');
  $('#ansIn').value = ''; const m = $('#ansMsg'); m.textContent = ''; m.className = 'ansmsg';
  G.hints = true; buildHintCtl();
  renderStages(); progress(true); place();
}
function buildHintCtl() {
  const el = $('#hintCtl'), mode = G.mode;
  const reset = '<button class="sp-reset" id="bReset">↺ начать заново</button>';
  if (mode === 'full') el.innerHTML = `<div class="sp-row"><button class="sbb" id="bShowStep"><b>▶</b> Покажи этот шаг</button><button class="sbb" id="bAuto"><b>⏩</b> Реши за меня</button></div>` +
    `<div class="sp-note" id="hintNote">${G.hints ? 'Подсказка над таблицей показывает, куда нажать. Не получается — «Покажи этот шаг», и я сделаю его сам.' : 'Подсказки над таблицей скрыты. <a id="hintsBack">Вернуть</a>'}</div>${reset}`;
  else if (mode === 'stage') el.innerHTML = `<div class="sp-row one"><button class="sbb" id="bShowStage"><b>▶</b> Покажи этот этап</button></div><div class="sp-note">Карточка над таблицей говорит, что сделать на этапе. Как именно — решаешь сам.</div>${reset}`;
  else el.innerHTML = `<button class="sbb hintbtn" id="bHint"><span class="bulb">💡</span><span><span id="hintLbl">Подсказка</span><small id="hintSub">сначала намёк</small></span></button>${reset}`;
  const on = (id, fn) => { const b = $('#' + id); if (b) b.addEventListener('click', fn); };
  on('bShowStep', () => { if (!G.hints) { G.hints = true; G.collapsed = false; buildHintCtl(); } showStep(); });
  on('bAuto', () => autoplay());
  on('bShowStage', () => showStage());
  on('bReset', () => { G.auto = false; load(G.lv); T.started = true; begin(); T.toast('Начали заново'); });
  on('bHint', () => askHint());
  on('hintsBack', () => { G.hints = true; G.collapsed = false; buildHintCtl(); place(); });
  updHintBtn();
}
function updHintBtn() {
  const lbl = $('#hintLbl'), sub = $('#hintSub'); if (!lbl) return;
  const t = G.tier, free = G.mode === 'plan' && t === 0;
  lbl.textContent = ['Подсказка', 'Подробнее', 'Покажи, как', 'Покажи, как'][t];
  sub.textContent = [free ? 'намёк — бесплатно' : 'намёк · −звезда', 'как сделать', 'сделаю этап сам', 'сделаю этап сам'][t];
}
function idxOf(id) { const i = G.steps.findIndex(s => s.id === id); return i < 0 ? G.i : i; }
let checking = false;
function progress(silent) {
  if (checking || !G.steps.length) return; checking = true;
  try {
    if (G.mode === 'full') {
      const was = G.i, wasSt = curStageIdx(); let guard = 0;
      // формула набирается цепочкой шагов: если уже сделанный шаг цепочки «сломался» (не та ячейка, стёр «;»…) — вернуться к нему
      const cs = G.steps[G.i];
      if (cs && cs.chain) { let j = G.i - 1; while (j >= 0 && G.steps[j].chain === cs.chain) j--; for (let k = j + 1; k < G.i; k++) if (!G.steps[k].done()) { G.i = k; break; } }
      while (G.i < G.steps.length && guard++ < 80) {
        const s = G.steps[G.i];
        if (s.valid && !s.valid()) { const b = idxOf(s.back); if (b < G.i) { G.i = b; continue; } }
        if (!s.info && s.done()) { G.i++; continue; }
        break;
      }
      if (G.i !== was) {
        G.lastProg = Date.now(); if (!silent) flashTip(); renderStages(); enterStep(); tip.classList.remove('on'); spot.classList.remove('pulse'); void spot.offsetWidth; spot.classList.add('pulse');
        if (!silent) {
          const ns = curStageIdx();
          if (G.i < was) { if (!G.busy && !G.auto) oops(); }
          else if (ns > wasSt) stageDone(ns - 1);
          else if (!G.busy && !G.auto && G.steps[was] && !G.steps[was].info) stepPraise();
        }
      }
    } else {
      const was = G.si; let k = 0;
      while (k < G.stages.length && G.stages[k].goal && G.stages[k].goal()) k++;
      if (k !== was) { G.si = k; G.tier = 0; G.cardOff = false; G.lastProg = Date.now(); hideNudge(); updHintBtn(); if (!silent && k > was) { flashTip(); stageDone(k - 1); } renderStages(); }
    }
  } finally { checking = false; }
  place();
}
function enterStep() { const s = G.steps[G.i]; if (s && s.cell) { const c = s.cell(); if (c) ensureVisible(c[0], c[1]); } }
function next() { const s = G.steps[G.i]; if (!s) return; if (s.final) { finish(); return; } G.i++; renderStages(); enterStep(); progress(); }
function curStageIdx() { return G.mode === 'full' ? (G.steps[G.i] ? G.steps[G.i].stage : G.stages.length) : G.si; }
function renderStages() {
  const cs = curStageIdx(), el = $('#stages'), n = G.stages.length, done = Math.min(cs, n);
  $('#planCount').textContent = `${done} из ${n}`;
  if (G.mode === 'exam') {
    el.innerHTML = `<div class="pl-exam"><b>План скрыт — как на экзамене.</b> Решай сам. Ошибки я всё равно покажу.<div class="pl-bar"><i style="width:${Math.round(done / n * 100)}%"></i></div><small>пройдено этапов: ${done} из ${n}</small></div>`;
    return;
  }
  const curG = G.stages[cs] ? G.stages[cs].g : 4;
  let h = '';
  let gNum = 0;
  GROUPS.forEach((gname, g) => {
    const idx = G.stages.map((st, i) => st.g === g ? i : -1).filter(i => i >= 0); if (!idx.length) return;
    gNum++;
    const gDone = idx.every(i => i < cs), gCur = g === curG;
    h += `<div class="pg${gDone ? ' done' : ''}${gCur ? ' cur' : ''}"><div class="pg-h"><i>${gDone ? '✓' : gNum}</i><div><b>${gname}</b>${gCur || gDone ? '' : `<small>${GROUP_SUB[g]}</small>`}</div></div>`;
    if (gCur) {
      h += '<ol>' + idx.map(i => {
        const st = G.stages[i], st2 = i < cs ? 'done' : i === cs ? 'cur' : '';
        let extra = '';
        if (i === cs) {
          if (G.mode === 'full') { const loc = G.steps.filter(x => x.stage === i), k = loc.indexOf(G.steps[G.i]) + 1; extra = `<div class="ps-goal">${st.h1 || ''}</div><div class="ps-prog"><i style="width:${Math.round((k - 1) / loc.length * 100)}%"></i></div><small class="ps-k">шаг ${k} из ${loc.length}</small>`; }
          else if (G.mode === 'stage') extra = `<div class="ps-goal">${st.h1 || ''}</div>`;
        }
        return `<li class="${st2}"><i>${i < cs ? '✓' : ''}</i><div><span>${st.t}</span>${extra}</div></li>`;
      }).join('') + '</ol>';
    }
    h += '</div>';
  });
  if (el._h !== h) { el.innerHTML = h; el._h = h; }
  const li = $('#stages li.cur'); if (li) li.scrollIntoView({ block: 'nearest' });
}
let placeRaf = 0;
function place() { cancelAnimationFrame(placeRaf); placeRaf = requestAnimationFrame(placeNow); }
function card(o) {
  coach.classList.remove('off'); // иначе карточка скрыта и её высота = 0 → неверное место
  $('#ctStage').textContent = o.stage || ''; $('#ctNum').textContent = o.num || '';
  if ($('#ctBody')._h !== o.html) { $('#ctBody').innerHTML = o.html; $('#ctBody')._h = o.html; }
  $('#ctNext').style.display = o.nextBtn ? '' : 'none'; $('#ctNext').textContent = o.final ? 'Ура!' : 'Дальше';
  $('#ctShow').style.display = o.showBtn ? '' : 'none'; $('#ctShow').textContent = G.busy ? '…' : (o.showLabel || 'Показать ▶');
  tip.classList.toggle('lvl3', !!o.gold);
  const R = o.R, pad = 4, W = 360, H = tip.offsetHeight || 150;
  if (R) { Object.assign(spot.style, { left: (R.x - pad) + 'px', top: (R.y - pad) + 'px', width: (R.w + pad * 2) + 'px', height: (R.h + pad * 2) + 'px' }); spot.classList.add('on'); spot.classList.toggle('nodim', !!T.pop || !!T.menu || G.mode !== 'full'); }
  else spot.classList.remove('on');
  let x, y, side;
  if (R) {
    const cx = R.x + R.w / 2;
    if (R.y + R.h + 16 + H < 880) { side = 'b'; y = R.y + R.h + 16; x = cx - W / 2; }
    else if (R.y - 16 - H > 10) { side = 't'; y = R.y - 16 - H; x = cx - W / 2; }
    else if (R.x - 16 - W > 10) { side = 'l'; x = R.x - 16 - W; y = R.y + R.h / 2 - H / 2; }
    else { side = 'r'; x = R.x + R.w + 16; y = R.y + R.h / 2 - H / 2; }
    const ap = $('#afPop.open') || $('#menuPop.open') || $('#palPop.open') || $('#frDlg.open');
    if (ap && side !== 'l' && side !== 'r') { const a = T.rr(ap); if (x < a.x + a.w && x + W > a.x) { side = 'r'; x = a.x + a.w + 16; y = Math.max(10, R.y + R.h / 2 - H / 2); if (x + W > 1590) { side = 'l'; x = a.x - W - 16; } } }
  } else { side = 'n'; x = 1600 - 364 - W - 30; y = 200; }
  x = Math.max(10, Math.min(1600 - W - 10, x)); y = Math.max(10, Math.min(900 - H - 10, y));
  tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.classList.add('on');
  const ar = $('#carr');
  if (side === 'b' || side === 't') { const ax = Math.max(16, Math.min(W - 30, R.x + R.w / 2 - x - 7)); Object.assign(ar.style, { display: 'block', left: ax + 'px', top: side === 'b' ? '-7px' : (H - 7) + 'px', transform: `rotate(${side === 'b' ? 45 : 225}deg)` }); }
  else if (side === 'l' || side === 'r') { const ay = Math.max(14, Math.min(H - 28, R.y + R.h / 2 - y - 7)); Object.assign(ar.style, { display: 'block', top: ay + 'px', left: side === 'r' ? '-7px' : (W - 7) + 'px', transform: `rotate(${side === 'r' ? -45 : 135}deg)` }); }
  else ar.style.display = 'none';
}
function stepRect(s) {
  try {
    if (s.rect) return s.rect();
    if (s.cell) { const c = s.cell(); return c ? cellRect(c[0], c[1]) : null; }
    if (s.el) { const e = typeof s.el === 'function' ? s.el() : $(s.el); return e ? elR(e) : null; }
  } catch (e) { /* ignore */ }
  return null;
}
function placeNow() {
  const on = T.started && !G.finished;
  let show = false;
  colNums();
  if (on && G.mode === 'full' && G.hints && G.steps[G.i]) {
    const s = G.steps[G.i], st = G.stages[s.stage];
    const tp = typeof s.tip === 'function' ? s.tip() : s.tip, wy = typeof s.why === 'function' ? s.why() : s.why;
    const html = `<div class="ta">${tp}</div>` + (wy ? `<div class="tw">${wy}</div>` : '');
    if (G.collapsed && !s.info) { pill(`Шаг ${G.i + 1}: ${strip(tp).slice(0, 46)}${strip(tp).length > 46 ? '…' : ''}`, stepRect(s)); show = false; coach.classList.remove('off'); tip.classList.remove('on'); quiet(); return; }
    card({ stage: st ? st.t : '', num: `шаг ${G.i + 1} из ${G.steps.length}`, html, R: stepRect(s), showBtn: !s.info, nextBtn: !!s.info, final: s.final });
    sayCard(s.voice || tp + ' ' + (wy || ''));
    show = true;
  } else if (on && G.mode !== 'full' && G.stages[G.si]) {
    const st = G.stages[G.si];
    const vis = (G.mode === 'stage' && !G.cardOff) || G.tier > 0;
    if (vis) {
      const t = G.mode === 'stage' ? 2 : G.tier;
      const html = t === 1 ? `💡 ${st.h1}` : st.h2;
      let R = null; if (t >= 2) { try { R = st.anchor && st.anchor(); } catch (e) { R = null; } }
      card({ stage: st.t, num: `этап ${G.si + 1} из ${G.stages.length}`, html, R, showBtn: G.mode === 'stage' || t >= 2, showLabel: 'Показать этап ▶', gold: G.mode !== 'stage' });
      sayCard(t >= 2 && st.voice || html);
      show = true;
    }
  }
  if (!show && on) quiet();
  coach.classList.toggle('off', !show);
  $('#cpill').classList.remove('on');
  if (!show) { spot.classList.remove('on'); tip.classList.remove('on'); }
  if (curIssue) { const R = issueRect(curIssue); if (R) Object.assign(ering.style, { left: (R.x - 2) + 'px', top: (R.y - 2) + 'px', width: (R.w + 4) + 'px', height: (R.h + 4) + 'px' }); }
}
let lastSay = '', voQ = null, voiceRun = 0;
function quiet() { voiceRun++; if (window.VO) VO.stop(); lastSay = ''; voQ = null; }
function warmCards() {
  if (!window.VO) return;
  const text = v => typeof v === 'function' ? v() : v || '';
  const future = G.mode === 'full'
    ? G.steps.slice(G.i + 1, G.i + 4).map(s => s.voice || text(s.tip) + ' ' + text(s.why))
    : G.stages.slice(G.si + 1, G.si + 4).map(s => s.voice || s.h2 || s.h1);
  VO.preload(future);
}
/* реплика карточки ждёт, пока договорит похвала / итог */
function playCard(t) {
  if (!voQ) { VO.play(t); warmCards(); return; }
  const w = voQ, generation = voiceRun;
  VO.preload([t]);
  w.then(() => { if (generation !== voiceRun || lastSay !== t || !T.started || G.auto) return; if (voQ && voQ !== w) playCard(t); else { VO.play(t); warmCards(); } });
}
function sayCard(text) { if (!window.VO || !T.started || G.auto) return; const t = VO.plain(text); if (t === lastSay) return; lastSay = t; if (VO.has(t)) playCard(t); }
function sayNow(text) {
  if (!window.VO || G.auto || !VO.has(text)) return 0;
  const p = VO.play(text); if (!p.done) return 0;
  const d = p.done; voQ = d; d.then(() => { if (voQ === d) voQ = null; });
  return p.dur;
}
/* похвала после действия и итог этапа */
const PRAISE = ['Отлично!', 'Супер!', 'Хорошо!', 'Окей!', 'Есть!', 'Класс!', 'Верно!', 'Так держать!', 'Молодец!', 'Точно!'];
const OOPS = 'Упс, тут что-то не то. Вернёмся на шаг назад.';
let lastPraise = '', praiseGap = 0, praiseT = 0, oopsAt = 0;
function praisePop(html, kind, ms) {
  const el = $('#praise'); if (!el) return;
  clearTimeout(praiseT);
  el.className = 'praise'; void el.offsetWidth;
  el.innerHTML = `<i>${kind === 'oops' ? '↩' : '✓'}</i><span>${html}</span>`;
  el.classList.add('on', kind);
  praiseT = setTimeout(() => { el.classList.remove('on'); el.classList.add('off'); }, ms);
}
function stepPraise() {
  let w; do { w = PRAISE[Math.floor(Math.random() * PRAISE.length)]; } while (w === lastPraise); lastPraise = w;
  const el = $('#cpr'); if (el) { el.classList.remove('on'); void el.offsetWidth; el.innerHTML = `<i>✓</i>${w}`; el.classList.add('on'); }
  if (++praiseGap >= 2 + (Math.random() < 0.5 ? 1 : 0)) { praiseGap = 0; sayNow(w); }
}
function stageDone(i) {
  const st = G.stages[i]; if (!st || !st.recap || G.praised.has(i)) return;
  G.praised.add(i); praiseGap = 0;
  const t = st.recap, m = /^(.+?[!.])\s+(.*)$/.exec(t);
  const html = m ? `<b>${m[1]}</b> ${m[2]}` : `<b>${t}</b>`;
  praisePop(html, 'recap', 3600);
  const d = sayNow(t);
  if (d && d.then) d.then(sec => { if ($('#praise').classList.contains('recap')) { clearTimeout(praiseT); praiseT = setTimeout(() => { const el = $('#praise'); el.classList.remove('on'); el.classList.add('off'); }, Math.max(3000, sec * 1000 + 700)); } });
}
function oops() {
  if (Date.now() - oopsAt < 4000) return; oopsAt = Date.now(); praiseGap = 0;
  praisePop(OOPS, 'oops', 2600); sayNow(OOPS);
}
function pill(text, R) {
  const p = $('#cpill'); $('span', p).textContent = text; p.classList.add('on');
  if (R) { Object.assign(spot.style, { left: (R.x - 4) + 'px', top: (R.y - 4) + 'px', width: (R.w + 8) + 'px', height: (R.h + 8) + 'px' }); spot.classList.add('on'); } else spot.classList.remove('on');
}
function colNums() {
  const box = $('#colnums'); let h = '';
  if (T.started && T.edit && T.edit.text.startsWith('=') && T.WB.cur !== T.edit.si) {
    const nm = T.S().name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\$?'?${nm}'?\\.\\$?([A-Za-z]+)(?:\\$?\\d+)?:\\$?([A-Za-z]+)`, 'gi'); let m, last = null;
    while ((m = re.exec(T.edit.text))) last = m;
    if (last) {
      const c1 = T.CIDX(last[1]), c2 = T.CIDX(last[2]), st = G.mode === 'full' ? G.steps[G.i] : null, need = st && st.idxStep ? st.idxStep : 0;
      for (let c = c1; c <= Math.min(c2, c1 + 12); c++) { const R = colsRect(c, c); if (R.x + R.w < 50 || R.x > 1230) continue; h += `<i class="${need === c - c1 + 1 ? 'need' : ''}" style="left:${R.x + R.w / 2 + 10}px;top:${R.y + 1}px">${c - c1 + 1}</i>`; }
      const RL = colsRect(Math.min(c2, c1 + 12), Math.min(c2, c1 + 12)); h += `<b style="left:${RL.x + RL.w + 8}px;top:${RL.y + 1}px">← номер столбца в диапазоне</b>`;
    }
  }
  if (box._h !== h) { box.innerHTML = h; box._h = h; }
}
function flashTip() { tip.classList.add('done-flash'); setTimeout(() => tip.classList.remove('done-flash'), 450); }
let chkT = 0;
T.onChange = () => { setTimeout(() => progress(), 0); clearTimeout(chkT); chkT = setTimeout(runChecker, 450); };
T.onRender = () => place();
T.onUndo = () => {
  if (G.mode !== 'full') return;
  let i = 0;
  while (i < G.steps.length && i < G.i) { const s = G.steps[i]; if (s.final) break; if (s.info || s.done()) { i++; continue; } break; }
  if (i < G.i) { G.i = i; renderStages(); enterStep(); place(); }
};

/* =============================== show / hints / autoplay =============================== */
async function showStep() {
  const s = G.steps[G.i]; if (!s || G.busy) return;
  if (s.info) { next(); return; }
  G.busy = true; G.shows++; place();
  try { await s.act(); } catch (e) { console.warn(e); }
  await wait(220); G.busy = false; cur.style.display = G.auto ? 'block' : 'none'; progress(); runChecker();
}
async function runStage(st) {
  let guard = 0;
  while (!st.goal() && guard++ < 40 && G.busy) {
    let s = null;
    for (const x of st.s) { if (x.info || x.hidden && x.done()) continue; if (!x.done()) { s = x; break; } }
    if (!s) break;
    try { await s.act(); } catch (e) { console.warn(e); break; }
    await wait(180);
  }
}
async function showStage() {
  const st = G.stages[G.si]; if (!st || G.busy) return;
  G.cardOff = false;
  G.busy = true; G.cost += G.mode === 'stage' ? 1 : 2; G.shows++; hideNudge(); place();
  if (T.edit) T.cancelEdit(); T.closePops();
  await runStage(st);
  await wait(200); G.busy = false; cur.style.display = 'none'; progress(); runChecker();
}
function askHint() {
  if (G.busy) return;
  hideNudge();
  if (G.tier < 2) { G.tier++; if (!(G.mode === 'plan' && G.tier === 1)) G.cost++; updHintBtn(); place(); }
  else showStage();
}
$('#ctShow').addEventListener('click', () => { if (G.mode === 'full') showStep(); else showStage(); });
$('#ctNext').addEventListener('click', () => next());
$('#ctMin').addEventListener('click', () => { G.collapsed = true; place(); });
$('#cpill').addEventListener('click', () => { G.collapsed = false; place(); });
$('#ctClose').addEventListener('click', () => {
  if (G.mode === 'full') { G.hints = false; buildHintCtl(); T.toast('Подсказки скрыты — вернуть можно справа'); }
  else if (G.mode === 'stage') { G.cardOff = true; T.toast('Карточка скрыта до следующего этапа'); }
  else { G.tier = 0; updHintBtn(); }
  place();
});
async function autoplay() {
  if (G.auto) { G.auto = false; $('#bAuto').textContent = '⏩ Решить за меня'; return; }
  quiet();
  G.auto = true; G.watched = true; $('#bAuto').textContent = '⏸ Остановить';
  let stuck = 0;
  while (G.auto && G.i < G.steps.length) {
    const s = G.steps[G.i], before = G.i;
    if (s.final) break;
    if (s.info) { await wait(800); next(); continue; }
    await showStep();
    await wait(160); progress();
    if (G.i === before) { if (++stuck > 2) { T.toast('Автопоказ остановлен: таблица отличается от ожидаемой. Нажми «Заново».', 4000); break; } } else stuck = 0;
  }
  G.auto = false; cur.style.display = 'none'; const b = $('#bAuto'); if (b) b.textContent = '⏩ Решить за меня'; place();
}
async function autoStages() { // для проверки и «решить за меня» на уровнях 2–4
  G.watched = true;
  while (G.si < G.stages.length && !G.finished) {
    const before = G.si; G.busy = true;
    await runStage(G.stages[G.si]); G.busy = false; await wait(200); progress();
    if (G.si === before) return false;
  }
  return true;
}

/* =============================== stuck nudges =============================== */
const nudge = $('#nudge');
function hideNudge() { nudge.classList.remove('on'); const b = $('#bHint') || $('#bShowStage'); if (b) b.classList.remove('pulse', 'hintbtn-p'); }
setInterval(() => {
  if (!G.spec || !T.started) return;
  const sec = Math.floor(((G.tEnd || Date.now()) - G.t0) / 1000);
  $('#timer').textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  if (G.finished || G.busy || G.auto) return;
  const idle = (Date.now() - G.lastProg) / 1000, lim = { full: 999, stage: 50, plan: 40, exam: 80 }[G.mode];
  if (idle > lim && !nudge.classList.contains('on') && G.tier === 0) {
    const st = G.stages[G.si];
    const btn = $('#bHint') || $('#bShowStage');
    if (btn) { btn.classList.add('pulse'); const R = T.rr(btn); nudge.style.top = (R.y - 14) + 'px'; nudge.style.right = (1600 - R.x + 14) + 'px'; }
    $('#nudgeTxt').innerHTML = G.mode === 'stage' ? `Застрял на этапе «${st ? st.t : ''}»? Карточка подсказки — над таблицей, а «Показать этап» сделает его за тебя.` : `Застрял на этапе ${G.si + 1}? Возьми намёк — ${G.mode === 'plan' ? 'первый бесплатно' : 'он стоит звезду'}.`;
    $('#nudgeBtn').textContent = G.mode === 'stage' ? 'Показать этап' : 'Намёк';
    nudge.classList.add('on'); G.lastProg = Date.now();
  }
}, 1000);
$('#nudgeBtn').addEventListener('click', () => { hideNudge(); if (G.mode === 'stage') showStage(); else askHint(); });
$('#nudgeNo').addEventListener('click', () => { hideNudge(); G.lastProg = Date.now(); });

/* =============================== answer & results =============================== */
function checkAnswer() {
  const m = $('#ansMsg'), spec = G.spec, a = ansParts(), [mx, mn] = spec.answer;
  if (!a.length || a.some(x => !isFinite(x))) { m.textContent = 'Впиши два числа через пробел: сначала максимум, потом минимум'; m.className = 'ansmsg bad'; return; }
  if (a.length === 2 && a[0] === mx && a[1] === mn) { m.innerHTML = `Верно! Ответ ${mx} ${mn}.`; m.className = 'ansmsg ok'; G.answered = true; G.tEnd = Date.now(); progress(); setTimeout(finish, 700); return; }
  G.wrong++;
  let msg = '', tr = null;
  if (a.length === 1) msg = a[0] === mx ? 'Это максимум. Нужно два числа: через пробел допиши минимум.' : a[0] === mn ? 'Это минимум. Нужно два числа: сначала максимум, потом минимум.' : 'Нужно два числа через пробел: сначала максимум, потом минимум.';
  else if (a.length > 2) msg = 'Чисел должно быть ровно два: максимум и минимум.';
  else {
    tr = spec.traps.find(t => t[0][0] === a[0] && t[0][1] === a[1]);
    msg = tr ? tr[1] : a[0] === mx ? 'Максимум верный, а минимум — нет. ' : a[1] === mn ? 'Минимум верный, а максимум — нет. ' : 'Пока неверно. ';
  }
  if (a.length === 2 && !tr) {
    const iss = diagnose(true) || [];
    if (iss.length) { msg += 'Проверяющий нашёл, где ошибка, — смотри на таблицу.'; dismissed.clear(); const it = iss[0]; if (!G.errSeen.has(it.id)) G.errSeen.set(it.id, { msg: it.msg, fixed: false }); showIssue(it); }
    else msg += 'Проверь, из какой клетки взято число и порядок: сначала максимум.';
  }
  m.innerHTML = msg; m.className = 'ansmsg bad';
  const box = $('#ansIn'); box.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 });
}
function stars() {
  if (G.watched) return 0;
  let s = 3; const errs = [...G.errSeen.keys()].length;
  if (G.mode === 'full') { if (G.shows > 3) s--; if (errs > 3 || G.wrong > 1) s--; }
  else { if (G.cost >= 1) s--; if (G.cost >= 3) s--; if (G.wrong >= 1 || errs >= 4) s--; }
  return Math.max(1, s);
}
const PKEY = 'ion18_trainer_v1';
const loadProg = () => { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { return {}; } };
const saveProg = p => { try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch (e) {} };
function finish() {
  if (G.finished) return; quiet(); G.finished = true; G.tEnd = G.tEnd || Date.now(); place(); hideIssue(); hideNudge();
  const st = stars(), p = loadProg(); if (!p[G.lv] || st > p[G.lv]) p[G.lv] = st; saveProg(p);
  const sec = Math.floor((G.tEnd - G.t0) / 1000), tm = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  $$('#rStars i').forEach((i, k) => i.classList.toggle('on', k < st));
  $('#rTitle').textContent = G.watched ? 'Решение показано' : `Уровень ${G.lv} пройден!`;
  const fixed = [...G.errSeen.values()].filter(e => e.fixed).length;
  $('#rSub').innerHTML = G.watched ? 'Теперь попробуй сам — звёзды дают только за самостоятельное решение.' : (st === 3 ? 'Идеально: без лишних подсказок и ошибок.' : st === 2 ? 'Хорошо! Ещё раз — и будет три звезды.' : 'Пройдено. Попробуй ещё раз с меньшим числом подсказок.') + (G.lv < 4 ? `<br>Дальше: уровень ${G.lv + 1} — ${LEVELS[G.lv].modeName.toLowerCase()}.` : '<br>Это был финальный уровень — ты готов к заданию 18.');
  $('#rStats').innerHTML = `<div><b>${tm}</b><span>время</span></div><div><b>${G.mode === 'full' ? G.shows : G.cost}</b><span>${G.mode === 'full' ? 'показов' : 'подсказок'}</span></div><div><b>${fixed}</b><span>ошибок исправлено</span></div><div><b>${G.wrong}</b><span>неверных ответов</span></div>`;
  $('#rNext').style.display = G.lv < 4 ? '' : 'none';
  $('#resOv').classList.add('on'); celebrate(st);
}
function celebrate(st) {
  const cols = ['#B9521D', '#FFD8BE', '#2F855A', '#2B6CB0', '#6B46C1', '#18A303', '#F2B705'];
  for (let i = 0; i < 40 + st * 30; i++) {
    const d = document.createElement('div'); d.style.cssText = `position:absolute;z-index:99;top:-14px;left:${Math.random() * 1600}px;width:9px;height:13px;border-radius:2px;background:${cols[i % cols.length]};pointer-events:none`;
    $('#stage').appendChild(d);
    d.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${(Math.random() - .5) * 300}px, ${940 + Math.random() * 100}px) rotate(${Math.random() * 720}deg)` }], { duration: 1900 + Math.random() * 1300, easing: 'cubic-bezier(.2,.6,.4,1)', delay: Math.random() * 400 }).onfinish = () => d.remove();
  }
}
$('#rNext').addEventListener('click', () => { $('#resOv').classList.remove('on'); startLevel(G.lv + 1); });
$('#rAgain').addEventListener('click', () => { $('#resOv').classList.remove('on'); startLevel(G.lv, { skipIntro: true }); });
$('#rMap').addEventListener('click', () => { $('#resOv').classList.remove('on'); openMap(); });
$('#ansBtn').addEventListener('click', checkAnswer);
$('#ansIn').addEventListener('keydown', e => { if (e.key === 'Enter') checkAnswer(); });
$('#ansIn').addEventListener('input', () => { G.lastProg = Date.now(); setTimeout(() => progress(), 0); });

/* =============================== campaign map =============================== */
const qShort = q => q.replace(/^Используя информацию из приведённой базы данных, определите,?\s*/, '').replace(/\s*В ответе запишите только число\.$/, '');
function openMap() {
  quiet(); T.started = false; G.finished = true; place(); hideIssue(); hideNudge();
  if (window.TI) window.TI.close();
  const p = loadProg(); let rec = 1; for (let i = 1; i <= 4; i++) { if (!p[i]) { rec = i; break; } rec = Math.min(4, i + 1); }
  $('#lvls').innerHTML = LEVELS.map(l => `<button class="mlv${l.n === rec ? ' rec' : ''}${p[l.n] ? ' passed' : ''}" data-n="${l.n}" style="--d:${l.n * 70}ms">

      <span class="mlv-top"><span class="mlv-n">${l.n}</span>${p[l.n] ? '<span class="mlv-tag ok">Пройден</span>' : ''}</span>
      <span class="mlv-mode">${['С подсказками', 'По этапам', 'По плану', 'Самостоятельно'][l.n - 1]}</span>
      <span class="mlv-task"><b>${l.task}</b>${l.taskSub}</span>
    </button>`).join('');
  $$('#lvls .mlv').forEach(c => {
    c.addEventListener('click', () => startLevel(+c.dataset.n));
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%'); c.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%'); });
  });
  $('#mpGoT').textContent = p[1] ? `Продолжить: уровень ${rec}` : 'Начать с уровня 1';
  $('#mpGo').onclick = () => startLevel(rec);
  const sm = $('#startOv'); sm.classList.remove('hide'); sm.classList.remove('play'); void sm.offsetWidth; sm.classList.add('play');
}
function begin() { G.t0 = Date.now(); G.tEnd = 0; G.lastProg = Date.now(); T.started = true; G.finished = false; renderStages(); progress(true); place(); }
function startLevel(n, opt = {}) {
  quiet();
  $('#startOv').classList.add('hide');
  load(n); T.started = false; place();
  if (opt.skipIntro || !window.TI) { begin(); return; }
  window.TI.open(n);
}
$('#toMap').addEventListener('click', () => openMap());
$('#bTask').addEventListener('click', () => { if (window.TI && G.lv) window.TI.open(G.lv, { only: 'task' }); });

/* =============================== boot =============================== */
const qs = new URLSearchParams(location.search);
const lvq = +(qs.get('lv') || (qs.get('task') === 'demo' ? 4 : 0));
if (window.VO) VO.mount($('#tVol'));
window.TG = { G, LEVELS, GROUPS, GROUP_SUB, load, begin, startLevel, openMap, progress, place, showStep, showStage, autoplay, autoStages, next, diagnose, runChecker, askHint, checkAnswer, finish, qShort, PRAISE, OOPS, origin, P, A, fText,
  checks: { startOK, edgesOK, centerOK, colorOK, paintOK, fixOK, wallsOK, deadOK, minOK, maxOK, ansMaxOK, cellOK } };
window.TG.ready = () => {
if (qs.has('go')) startLevel(lvq >= 1 && lvq <= 4 ? lvq : 1, { skipIntro: true });
else if (qs.has('intro')) setTimeout(() => startLevel(+qs.get('intro') || 1), 0);
else openMap();
};
})();
