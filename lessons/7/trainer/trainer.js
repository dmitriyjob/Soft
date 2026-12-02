'use strict';

const units = [
  { label: 'бит', target: 'битах', bits: 1 },
  { label: 'байт', target: 'байтах', bits: 8 },
  { label: 'Кбайт', target: 'килобайтах', bits: 8 * 1024 },
  { label: 'Мбайт', target: 'мегабайтах', bits: 8 * 1024 ** 2 },
  { label: 'Гбайт', target: 'гигабайтах', bits: 8 * 1024 ** 3 }
];

const format = new Intl.NumberFormat('ru-RU');
const answer = document.querySelector('#answer');
const feedback = document.querySelector('#feedback');
const steps = document.querySelector('#steps');
let pairs = [];
const taskTypes = ['convert', 'combine', 'split'];
let taskIndex = 0;
let expected;
let celebrated = false;
const confettiLayer = document.querySelector('#confetti-layer');

function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#B9521D', '#FFD8BE', '#2F855A', '#1F6FEB', '#6B46C1'];
  for (let i = 0; i < 60; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.background = colors[i % colors.length];
    confettiLayer.append(piece);
    const drift = (Math.random() - 0.5) * 180;
    piece.animate([
      { transform: 'translateY(0)' },
      { transform: `translate(${drift}px, 110vh) rotate(${Math.random() * 720}deg)` }
    ], { duration: 1300 + Math.random() * 900, delay: Math.random() * 180, easing: 'ease-in' })
      .onfinish = () => piece.remove();
  }
}

function nextPair() {
  if (!pairs.length) {
    const mode = document.querySelector('[name="mode"]:checked').value;
    for (let from = 0; from < units.length; from++) {
      for (let to = 0; to < units.length; to++) {
        if (mode === 'bits' && (units[from].bits <= 8 || units[to].bits !== 1)) continue;
        if (from === to || (mode === 'up' && from > to) || (mode === 'down' && from < to)) continue;
        pairs.push([from, to]);
      }
    }
  }
  const index = Math.floor(Math.random() * pairs.length);
  return pairs.splice(index, 1)[0];
}

function calculation(source, factor, divide, result, unit, label) {
  const line = document.createElement('li');
  const amount = format.format(source);
  const multiplier = format.format(factor);
  line.append(label + ': ');
  if (divide) {
    line.insertAdjacentHTML('beforeend',
      `<math displaystyle="true"><mfrac><mn>${amount}</mn><mn>${multiplier}</mn></mfrac></math>`);
  } else {
    line.append(amount + ' × ' + multiplier);
  }
  line.append(' = ' + format.format(result) + ' ' + unit);
  steps.append(line);
}

function generate() {
  const [from, to] = nextPair();
  // Choose the amount in the larger unit first so every conversion stays exact.
  const largeAmount = 1 + Math.floor(Math.random() * 128);
  const bits = largeAmount * Math.max(units[from].bits, units[to].bits);
  const perFile = bits / units[from].bits;
  const type = taskTypes[taskIndex];
  taskIndex = (taskIndex + 1) % taskTypes.length;
  const files = 2 + Math.floor(Math.random() * 7);
  const given = type === 'split' ? perFile * files : perFile;
  const volume = format.format(given) + ' ' + units[from].label;
  const target = units[to].target;
  const totalBits = type === 'combine' ? bits * files : bits;
  expected = totalBits / units[to].bits;
  let question;
  if (type === 'combine') {
    question = `В папке ${files} ${files <= 4 ? 'файла' : 'файлов'} по ${volume}. Вырази их общий объём в ${target}.`;
  } else if (type === 'split') {
    question = `Архив объёмом ${volume} разделили на равные части. Число частей — ${files}. Вырази объём одной части в ${target}.`;
  } else {
    question = `Вырази ${volume} в ${target}.`;
  }
  document.querySelector('#question').textContent = question;
  document.querySelector('#unit').textContent = units[to].label;
  celebrated = false;
  confettiLayer.replaceChildren();
  answer.value = '';
  answer.removeAttribute('aria-invalid');
  feedback.textContent = '';
  document.querySelector('#solution').open = false;
  steps.replaceChildren();
  if (type === 'combine') {
    calculation(given, files, false, given * files, units[from].label, 'Общий объём');
  } else if (type === 'split') {
    calculation(given, files, true, perFile, units[from].label, 'Объём одной части');
  }
  const direction = Math.sign(to - from);
  for (let i = from; i !== to; i += direction) {
    const next = i + direction;
    const factor = Math.max(units[i].bits, units[next].bits) / Math.min(units[i].bits, units[next].bits);
    calculation(totalBits / units[i].bits, factor, direction > 0, totalBits / units[next].bits,
      units[next].label, units[i].label + ' → ' + units[next].label);
  }
}

document.querySelector('.directions').addEventListener('change', () => {
  pairs = [];
  generate();
});
document.querySelector('#generate').addEventListener('click', () => {
  generate();
  answer.focus();
});
document.querySelector('#exercise').addEventListener('submit', event => {
  event.preventDefault();
  const value = answer.value.trim();
  const valid = /^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(value);
  const correct = valid && Number(value.replace(/\s/g, '')) === expected;
  answer.setAttribute('aria-invalid', String(!correct));
  feedback.classList.toggle('correct', correct);
  if (correct) {
    feedback.textContent = 'Верно! ' + format.format(expected) + ' ' + document.querySelector('#unit').textContent + '.';
    if (!celebrated) celebrate();
    celebrated = true;
  }
  else if (valid) feedback.textContent = 'Пока не сходится. Проверь направление перевода и каждый множитель.';
  else feedback.textContent = 'Введи целое число.';
});
generate();
