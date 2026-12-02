/* Вступление к уровню: условие как на ЕГЭ → что ищем → идея ДП / стены → план */
(() => {
'use strict';
const T = window.TR, TG = window.TG, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ov = $('#intro'), vis = $('#inVis');
let lv = 1, spec = null, list = [], si = 0, timers = [], only = null, built = '', maxSi = 0;
const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
const clearT = () => { timers.forEach(clearTimeout); timers = []; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const COL = { 'Ходы': '#8AB8EF', 'Монеты': '#EBC66F', 'Плата': '#EBC66F', 'Что ищем': '#EBA771', 'Откуда → куда': '#8BCBAD', 'Ответ': '#ED9BBB', 'Стены': '#C0ACED' };
const colOf = lab => COL[lab] || '#EBA771';
const sleep = ms => new Promise(r => later(r, ms));

/* ---------- страница КИМ ---------- */
function kimHTML() {
  let k = 0;
  const paras = window.TG_KIM[spec.key];
  const body = paras.map((p, i) => {
    const last = i === paras.length - 1;
    return `<div class="kz${last ? ' kq' : ''}"><p${last ? ' class="kqp"' : ''}>${p.replace(/<mark>(.*?)<\/mark>/g, (m, t) => `<span class="fm" data-k="${k++}">${t}</span>`)}</p></div>`;
  }).join('');
  return `<div class="ik-page">
    <div class="kim-hd"><span>ЕГЭ · ИНФОРМАТИКА, 11 класс</span><span>Задание 18 · ${spec.src}</span></div>
    <div class="kim-task"><div class="kim-n">18</div><div class="kim-body">
      <div class="kz"><p>Задание выполняется с использованием прилагаемого файла.</p></div>
      ${body}
      <div class="kz"><div class="kans">Ответ: <i></i> <i></i></div></div>
    </div></div>
    <div class="fframe"><i></i><i></i><i></i><i></i></div>
  </div>`;
}

/* ---------- мини-поля для «идеи» и «стен» ---------- */
const focusList = () => spec.focus || [];
function markFocus(i, on = true) {
  const page = $('.ik-page', vis), fr = $('.fframe', vis), m = $$('.fm', vis)[i], F = focusList()[i] || [''];
  if (!m) return;
  m.style.setProperty('--c', colOf(F[0])); m.classList.add('on');
  if (!on) return;
  const R = m.getBoundingClientRect(), Pg = page.getBoundingClientRect(), k = T.realK();
  Object.assign(fr.style, { left: ((R.left - Pg.left) / k - 5) + 'px', top: ((R.top - Pg.top) / k - 3) + 'px', width: (R.width / k + 10) + 'px', height: (R.height / k + 6) + 'px' });
  fr.style.setProperty('--c', colOf(F[0])); fr.classList.add('on');
}
const chip = i => $(`.fchip[data-i="${i}"]`);
const scrollQ = () => { const v = $('.ik-view', vis), q = $('.kq', vis); if (v && q) v.scrollTo({ top: Math.max(0, q.offsetTop - 210), behavior: 'smooth' }); };

// «идея»: кусочек 4×4 из левого нижнего угла поля 2348
const MINI = [[100, 57, 27, 26], [11, 79, 49, 46], [22, 71, 20, 23], [4, 25, 87, 84]];
function miniDP(agg) { const n = 4, D = MINI.map(r => r.map(() => 0)); for (let r = n - 1; r >= 0; r--) for (let c = 0; c < n; c++) { const p = []; if (c > 0) p.push(D[r][c - 1]); if (r < n - 1) p.push(D[r + 1][c]); D[r][c] = MINI[r][c] + (p.length ? (agg === 'min' ? Math.min(...p) : Math.max(...p)) : 0); } return D; }
const gridHTML = (M, cls, sum) => `<div class="dpg${sum ? ' sum' : ''}" style="grid-template-columns:repeat(${M[0].length},66px)">${M.map((row, r) => row.map((x, c) => `<b data-r="${r}" data-c="${c}" class="${cls ? cls(r, c) : ''}">${x}</b>`).join('')).join('')}</div>`;
function ideaHTML() {
  const D = miniDP('max');
  const corner = (r, c) => r === 3 && c === 0 ? 'st' : r === 0 && c === 3 ? 'fin' : '';
  return `<div class="dpv"><div><div class="dpv-in">
    <div><p class="dpv-cap">Поле: монеты</p>${gridHTML(MINI, corner)}</div>
    <div class="dp-sum" style="opacity:0;transition:opacity .4s"><p class="dpv-cap">Таблица сумм</p>${gridHTML(D, corner, true)}</div>
  </div><div class="dpf" id="dpf"></div></div></div>`;
}
const sumCell = (r, c) => $(`.dp-sum b[data-r="${r}"][data-c="${c}"]`, vis);
const fieldCell = (r, c) => $(`.dpv-in > div:first-child b[data-r="${r}"][data-c="${c}"]`, vis);
const showSum = (r, c) => { const b = sumCell(r, c); if (b) b.classList.add('on'); };
function ideaReset() { $$('.dpg b', vis).forEach(b => b.classList.remove('on', 'hot', 'src', 'win')); const s = $('.dp-sum', vis); if (s) s.style.opacity = 0; const f = $('#dpf'); if (f) f.innerHTML = ''; }
const EDGE = [[3, 1], [3, 2], [3, 3], [2, 0], [1, 0], [0, 0]];
const REST = [[2, 1], [2, 2], [2, 3], [1, 1], [1, 2], [1, 3], [0, 1], [0, 2], [0, 3]];
async function ideaFocus(my) {
  const D = miniDP('max'), r = 2, c = 1;
  [sumCell(r, c - 1), sumCell(r + 1, c)].forEach(b => b.classList.add('src'));
  fieldCell(r, c).classList.add('hot');
  $('#dpf').innerHTML = `<code>=МАКС(${D[r][c - 1]}; ${D[r + 1][c]}) + ${MINI[r][c]}</code><small>из соседа слева или снизу — берём больший</small>`;
  await sleep(1300); if (my !== run) return;
  (D[r][c - 1] >= D[r + 1][c] ? sumCell(r, c - 1) : sumCell(r + 1, c)).classList.add('win');
  await sleep(700); if (my !== run) return;
  showSum(r, c); $('#dpf').innerHTML = `<code>=МАКС(${D[r][c - 1]}; ${D[r + 1][c]}) + ${MINI[r][c]} = ${D[r][c]}</code><small>из соседа слева или снизу — берём больший</small>`;
}
function ideaFocusFin() { const D = miniDP('max'); showSum(2, 1); fieldCell(2, 1).classList.add('hot'); [sumCell(2, 0), sumCell(3, 1)].forEach(b => b.classList.add('src')); sumCell(3, 1).classList.add('win'); $('#dpf').innerHTML = `<code>=МАКС(${D[2][0]}; ${D[3][1]}) + ${MINI[2][1]} = ${D[2][1]}</code><small>из соседа слева или снизу — берём больший</small>`; }

// «стены»: поле 5×5, ходы вправо и вниз
const WM = [[12, 40, 7, 55, 18], [33, 9, 61, 24, 70], [5, 48, 16, 39, 27], [44, 21, 58, 13, 36], [29, 66, 8, 50, 11]];
const WY = ['0,3', '1,3'], WO = ['3,0', '3,1'], WR = ['3,0', '3,1', '4,0', '4,1'];
function wallsHTML() {
  return `<div class="dpv"><div class="dpv-in">
    <div><p class="dpv-cap">Ходы: вправо и вниз</p>${gridHTML(WM, (r, c) => (r === 0 && c === 0 ? 'st' : r === 4 && c === 4 ? 'fin' : ''))}</div>
    <div class="dpk">
      <div data-k="0"><i style="background:#fff;box-shadow:inset 4px 0 0 #1D1D1F, inset 0 0 0 1px rgba(0,0,0,.2)"></i><span><b>Стена</b> — сквозь неё не пройти. У клетки за стеной остаётся один сосед.</span></div>
      <div data-k="1"><i style="background:#FFE45C"></i><span><b>Жёлтая</b> — стена слева. Приходим только сверху: <code>=сверху+монета</code></span></div>
      <div data-k="2"><i style="background:#FFAD5C"></i><span><b>Оранжевая</b> — стена сверху. Приходим только слева: <code>=слева+монета</code></span></div>
      <div data-k="3"><i style="background:#FF8B8B"></i><span><b>Красная зона</b> — цвета наехали, туда не попасть. В таблице сумм удаляем.</span></div>
    </div>
  </div></div>`;
}
const wcell = k => { const [r, c] = k.split(','); return $(`.dpg b[data-r="${r}"][data-c="${c}"]`, vis); };
function wallsDraw(on) {
  WY.forEach(k => { const b = wcell(k); b.style.boxShadow = on ? 'inset 4px 0 0 #1D1D1F' : ''; });
  WO.forEach(k => { const b = wcell(k); b.style.boxShadow = on ? 'inset 0 4px 0 #1D1D1F' : ''; });
}
const legend = k => { const d = $(`.dpk [data-k="${k}"]`, vis); if (d) d.classList.add('on'); };
function wallsReset() { $$('.dpg b', vis).forEach(b => b.classList.remove('y', 'o', 'r')); $$('.dpk div', vis).forEach(d => d.classList.remove('on')); wallsDraw(false); }

const SC = {
  task: {
    k: 'Условие', grp: 'kim', h: () => only ? 'Условие' : 'Задание целиком',
    next: () => only ? 'К таблице →' : lv === 4 ? 'Начать экзамен →' : 'Что ищем? →',
    enter() { const v = $('.ik-view', vis); v.classList.remove('find'); $$('.fm', vis).forEach(m => m.classList.remove('on')); $('.fframe', vis).classList.remove('on'); $('.kq', vis).classList.remove('glow'); if (!only) v.scrollTo({ top: 0 }); },
    beats: () => only ? [] : lv === 1 ? [
      { say: 'Это задание восемнадцать — так оно выглядит на экзамене. Прочитай условие сам.' },
      { wait: 'Прочитал →', say: 'Самое важное: откуда и куда идёт робот, как он ходит и в каком порядке записать ответ.', run: () => { scrollQ(); $('.kq', vis).classList.add('glow'); }, fin: () => { scrollQ(); $('.kq', vis).classList.add('glow'); } }
    ] : lv === 4 ? [{ say: 'Это экзамен. Подсказок не будет — только проверка ошибок. Прочитай условие и нажми «Начать».' }]
      : [{ say: 'Новая задача. Сначала прочитай условие.' }]
  },
  find: {
    k: 'Что ищем', grp: 'kim', h: () => 'Что нужно найти',
    next: () => lv === 1 ? 'Как считать? →' : lv === 2 ? 'А стены? →' : 'План →',
    extra: () => `<div class="fchips">${focusList().map(([lab, mean], i) => `<div class="fchip" data-i="${i}" style="--c:${colOf(lab)}"><b>${lab}</b><q>${esc(($$('.fm', vis)[i] || {}).textContent || '')}</q><span>${mean}</span></div>`).join('')}</div>`,
    enter() { const v = $('.ik-view', vis); v.classList.add('find'); $('.kq', vis).classList.remove('glow'); $$('.fm', vis).forEach(m => m.classList.remove('on')); scrollQ(); },
    beats: () => focusList().map(([lab, mean, say], i) => ({
      say, midAt: 0.5,
      run: () => { markFocus(i); chip(i).classList.add('on'); },
      mid: () => chip(i).classList.add('open'),
      fin: () => { markFocus(i, false); chip(i).classList.add('on', 'open'); if (i === focusList().length - 1) $('.fframe', vis).classList.remove('on'); }
    }))
  },
  idea: {
    k: 'Идея', grp: 'idea', h: () => 'Не перебирать — копить',
    next: () => 'План →',
    enter() { ideaReset(); },
    beats: () => [
      { say: 'Перебирать все пути долго: на поле десять на десять их почти пятьдесят тысяч. Возьмём кусочек четыре на четыре.', run: () => { fieldCell(3, 0).classList.add('hot'); }, fin: () => fieldCell(3, 0).classList.remove('hot') },
      { say: 'Идея: во второй таблице для каждой клетки запишем, сколько монет робот может собрать, придя в неё.', run: () => { $('.dp-sum', vis).style.opacity = 1; later(() => showSum(3, 0), 900); }, fin: () => { $('.dp-sum', vis).style.opacity = 1; showSum(3, 0); } },
      { say: 'В нижний ряд робот приходит только слева, в левый столбец — только снизу. Там просто складываем.', run: my => (async () => { for (const [r, c] of EDGE) { await sleep(420); if (my !== run) return; showSum(r, c); } })(), fin: () => EDGE.forEach(([r, c]) => showSum(r, c)) },
      { say: 'В любую другую клетку — либо слева, либо снизу. Берём больший из двух соседей и прибавляем монету.', run: my => ideaFocus(my), fin: ideaFocusFin },
      { say: 'Так, клетка за клеткой, заполняется вся таблица. В правом верхнем углу — максимум.', run: my => (async () => { $$('.dpg b', vis).forEach(b => b.classList.remove('hot', 'src', 'win')); $('#dpf').innerHTML = ''; for (const [r, c] of REST) { await sleep(300); if (my !== run) return; showSum(r, c); } sumCell(0, 3).classList.add('win'); $('#dpf').innerHTML = `<code>максимум = ${miniDP('max')[0][3]}</code>`; })(), fin: () => { REST.forEach(([r, c]) => showSum(r, c)); $$('.dpg b', vis).forEach(b => b.classList.remove('hot', 'src')); sumCell(0, 3).classList.add('win'); $('#dpf').innerHTML = `<code>максимум = ${miniDP('max')[0][3]}</code>`; } },
      { say: 'А для минимума то же самое, только вместо МАКС пишем МИН. В таблице это делается одной заменой.', run: () => { $('#dpf').innerHTML = `<code>МАКС → МИН</code><small>минимум = ${miniDP('min')[0][3]}</small>`; }, fin: () => { $('#dpf').innerHTML = `<code>МАКС → МИН</code><small>минимум = ${miniDP('min')[0][3]}</small>`; } }
    ]
  },
  walls: {
    k: 'Стены', grp: 'walls', h: () => 'Стены и цвета',
    next: () => 'План →',
    enter() { wallsReset(); },
    beats: () => [
      { say: 'Стены меняют только одно: через стену робот не пройдёт. У клетки за стеной остаётся один сосед.', run: () => { wallsDraw(true); legend(0); }, fin: () => { wallsDraw(true); legend(0); } },
      { say: 'Если стена слева — красим клетку жёлтым. В неё приходят только сверху.', run: () => { WY.forEach(k => wcell(k).classList.add('y')); legend(1); }, fin: () => { WY.forEach(k => wcell(k).classList.add('y')); legend(1); } },
      { say: 'Если стена сверху — оранжевым. В неё приходят только слева.', run: () => { WO.forEach(k => wcell(k).classList.add('o')); legend(2); }, fin: () => { WO.forEach(k => wcell(k).classList.add('o')); legend(2); } },
      { say: 'А где цвета наехали друг на друга или на край поля, туда не попасть вообще. Это красная зона — в таблице сумм её удаляем.', run: () => { later(() => { WR.forEach(k => { const b = wcell(k); b.classList.remove('o'); b.classList.add('r'); }); legend(3); }, 900); }, fin: () => { WR.forEach(k => { const b = wcell(k); b.classList.remove('o'); b.classList.add('r'); }); legend(3); } }
    ]
  },
  plan: {
    k: 'План', grp: 'plan', h: () => 'План',
    next: () => 'Начать →',
    enter() { $$('.ppg', vis).forEach(g => g.classList.remove('on')); },
    beats: () => [{
      say: ({ 1: 'План такой: построить таблицу сумм, записать максимум и заменить МАКС на МИН. Я буду подсказывать каждый шаг. Поехали!', 2: 'План: разметить стены цветом, построить таблицу, исправить формулы у стен и убрать красную зону. Подсказка — одна на этап.', 3: 'Теперь только план. Направление другое, но приём тот же. Застрянешь — жми «Подсказка».' })[lv] || '',
      run: () => $$('.ppg', vis).forEach((g, i) => later(() => g.classList.add('on'), 150 + i * 380)),
      fin: () => $$('.ppg', vis).forEach(g => g.classList.add('on'))
    }]
  }
};
function planHTML() {
  const st = TG.G.stages; let k = 0;
  return `<div class="pp">${TG.GROUPS.map((g, gi) => {
    const items = st.filter(x => x.g === gi); if (!items.length) return '';
    return `<div class="ppg"><div class="ppg-n">${++k}</div><div class="ppg-b"><b>${g}</b><small>${TG.GROUP_SUB[gi]}</small></div></div>`;
  }).join('')}</div>`;
}

/* ---------- каркас ---------- */
function buildVis(grp) {
  if (built === grp + lv) return;
  built = grp + lv; clearT();
  if (grp === 'kim') {
    vis.innerHTML = `<div class="ik-view"><div class="ik-pad">${kimHTML()}</div></div><div class="ik-scroll">прокрути ↓</div>`;
    const v = $('.ik-view', vis); v.addEventListener('scroll', () => { $('.ik-scroll', vis).classList.toggle('off', v.scrollTop > 60); }, { passive: true });
  } else if (grp === 'idea') vis.innerHTML = ideaHTML();
  else if (grp === 'walls') vis.innerHTML = wallsHTML();
  else vis.innerHTML = planHTML();
  vis.className = 'in-vis g-' + (grp === 'idea' || grp === 'walls' ? 'tables' : grp);
}
function splitIn(el, text) { el.innerHTML = text.split(' ').map((w, i) => `<span style="animation-delay:${i * 50}ms">${w}</span>`).join(' '); }

/* реплики */
let run = 0, beats = [], bi = 0, tw = null, beatBusy = false;
const say = $('#inSay'), sayT = $('#inSayT');
function nextLabel() {
  const B = beats[bi];
  if (B && B.wait && !beatBusy) return B.wait;
  if (bi < beats.length) return 'Дальше →';
  return SC[list[si]].next();
}
function updBtn() { const b = $('#inNext'); b.textContent = nextLabel(); b.classList.toggle('ready', bi >= beats.length || (beats[bi] && beats[bi].wait && !beatBusy)); }
async function playFrom(k) {
  const my = ++run;
  for (bi = k; bi < beats.length; bi++) {
    const B = beats[bi];
    if (B.wait && !B._go) { beatBusy = false; updBtn(); return; }
    beatBusy = true; updBtn();
    say.classList.remove('talk', 'idle'); say.classList.add('loading');
    say.setAttribute('aria-busy', 'true'); sayT.innerHTML = '';
    const p = VO.play(B.say);
    const nextSection = list[si + 1];
    VO.preload([...beats.slice(bi + 1).map(b => b.say), ...(nextSection ? SC[nextSection].beats().map(b => b.say) : [])]);
    const started = p.audio ? await p.started : false; if (my !== run) return;
    say.classList.remove('loading'); say.setAttribute('aria-busy', 'false');
    if (p.audio && !started) { sayT.innerHTML = B.say; beatBusy = false; updBtn(); return; }
    const dur = await p.dur; if (my !== run) return;
    say.classList.add('talk');
    tw = VO.type(sayT, B.say, dur * 1000, started ? p.clock : null);
    if (B.mid) {
      const mid = () => { if (my === run) B.mid(); };
      if (started) p.at(dur * (B.midAt || 0.5), mid);
      else later(mid, dur * 1000 * (B.midAt || 0.5));
    }
    const vis2 = B.run ? Promise.resolve(B.run(my)) : Promise.resolve();
    await Promise.all([p.audio ? p.done : sleep(dur * 1000), vis2]); if (my !== run) return;
    tw.finish(); say.classList.remove('talk'); if (B.mid) B.mid(); if (B.fin) B.fin();
    await sleep(380); if (my !== run) return;
  }
  beatBusy = false; say.classList.remove('talk'); updBtn();
}
function skipBeat() {
  const B = beats[bi]; run++; VO.stop(); clearT();
  if (tw) tw.finish(); say.classList.remove('talk', 'loading'); say.setAttribute('aria-busy', 'false');
  if (B && !(B.wait && !B._go && !beatBusy)) { if (B.mid) B.mid(); if (B.fin) B.fin(); bi++; }
  if (beats[bi] && beats[bi].wait) beats[bi]._go = true;
  playFrom(bi);
}
function show(i) {
  si = Math.max(0, Math.min(list.length - 1, i)); maxSi = Math.max(maxSi, si);
  const key = list[si], sc = SC[key];
  run++; VO.stop(); clearT();
  if (tw) { tw.finish(); tw = null; }
  buildVis(sc.grp);
  $('#inSteps').innerHTML = list.length > 1 ? list.map((k, j) => `<button class="${j < si ? 'done' : j === si ? 'cur' : ''}" data-j="${j}" ${j > maxSi ? 'disabled' : ''} title="${SC[k].k}"><i>${j < si ? '✓' : j + 1}</i><u>${SC[k].k}</u></button>`).join('<em></em>') : '';
  $$('#inSteps button').forEach(b => b.addEventListener('click', () => { if (+b.dataset.j !== si) show(+b.dataset.j); }));
  splitIn($('#inH'), sc.h());
  $('#inExtra').innerHTML = sc.extra ? sc.extra() : '';
  $('#inBack').style.visibility = si > 0 ? '' : 'hidden';
  $('#inSkip').style.display = (only || list.length < 2) ? 'none' : '';
  sc.enter && sc.enter();
  beats = sc.beats(); beats.forEach(b => { b._go = false; });
  say.style.display = beats.length ? '' : 'none';
  sayT.innerHTML = ''; say.classList.add('idle');
  bi = 0; beatBusy = false; updBtn();
  VO.preload(beats.map(b => b.say));
  playFrom(0);
}
const LIST = { 1: ['task', 'find', 'idea', 'plan'], 2: ['task', 'find', 'walls', 'plan'], 3: ['task', 'find', 'plan'], 4: ['task'] };
function open(n, opt = {}) {
  lv = n; spec = TG.G.spec; only = opt.only || null; built = ''; maxSi = 0;
  list = only === 'task' ? ['task'] : LIST[n];
  $('#inLevels').style.display = only ? 'none' : '';
  ov.classList.add('on'); show(0);
}
function close() { run++; VO.stop(); clearT(); if (tw) { tw.finish(); tw = null; } say.classList.remove('talk', 'loading'); say.setAttribute('aria-busy', 'false'); ov.classList.remove('on'); }
function done() { const wasOnly = only; close(); if (!wasOnly) TG.begin(); }
function next() {
  const B = beats[bi];
  if (B && B.wait && !beatBusy) { B._go = true; playFrom(bi); return; }
  if (bi < beats.length) { skipBeat(); return; }
  if (si < list.length - 1) show(si + 1); else done();
}
$('#inNext').addEventListener('click', e => { e.currentTarget.blur(); next(); });
$('#inBack').addEventListener('click', e => { e.currentTarget.blur(); show(si - 1); });
$('#inSkip').addEventListener('click', () => done());
$('#inLevels').addEventListener('click', () => { close(); TG.openMap(); });
$('#inReplay').addEventListener('click', e => { e.stopPropagation(); e.currentTarget.blur(); show(si); });
say.addEventListener('click', () => { if (beatBusy) skipBeat(); });
VO.mount($('#inVol'));
addEventListener('keydown', e => {
  if (!ov.classList.contains('on')) return;
  e.stopImmediatePropagation();
  if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); if (si > 0) show(si - 1); else { close(); TG.openMap(); } }
  else if (e.key === 'Escape') { e.preventDefault(); done(); }
  else if (e.key === 'm' || e.key === 'ь') { VO.toggleMute(); }
}, true);
/* все реплики уровня — для генерации озвучки */
function script(n) {
  const keep = [lv, spec, only, list];
  lv = n; spec = TG.LEVELS[n - 1]; only = null;
  const out = LIST[n].flatMap(k => SC[k].beats().map(b => b.say)).filter(Boolean);
  [lv, spec, only, list] = keep;
  return out;
}
window.TI = { open, close, script, get on() { return ov.classList.contains('on'); }, show: i => show(i), next, get si() { return si; }, get bi() { return bi; } };
})();
