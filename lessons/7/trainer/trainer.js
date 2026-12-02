'use strict';

const units = [
  { label: 'бит', target: 'битах', bits: 1 },
  { label: 'байт', target: 'байтах', bits: 8 },
  { label: 'Кбайт', target: 'килобайтах', bits: 8 * 1024 },
  { label: 'Мбайт', target: 'мегабайтах', bits: 8 * 1024 * 1024 }
];

const format = new Intl.NumberFormat('ru-RU');
const answer = document.querySelector('#answer');
const feedback = document.querySelector('#feedback');
const steps = document.querySelector('#steps');
let pairs = [];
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
        if (from === to || (mode === 'up' && from > to) || (mode === 'down' && from < to)) continue;
        pairs.push([from, to]);
      }
    }
  }
  const index = Math.floor(Math.random() * pairs.length);
  return pairs.splice(index, 1)[0];
}

function generate() {
  const [from, to] = nextPair();
  // Choose the amount in the larger unit first so every conversion stays exact.
  const largeAmount = 1 + Math.floor(Math.random() * 96);
  const bits = largeAmount * Math.max(units[from].bits, units[to].bits);
  const given = bits / units[from].bits;
  expected = bits / units[to].bits;

  document.querySelector('#question').textContent =
    'Вырази ' + format.format(given) + ' ' + units[from].label + ' в ' + units[to].target + '.';
  document.querySelector('#unit').textContent = units[to].label;
  celebrated = false;
  confettiLayer.replaceChildren();
  answer.value = '';
  answer.removeAttribute('aria-invalid');
  feedback.textContent = '';
  document.querySelector('#solution').open = false;
  steps.replaceChildren();
  const direction = Math.sign(to - from);
  for (let i = from; i !== to; i += direction) {
    const next = i + direction;
    const factor = Math.max(units[i].bits, units[next].bits) / Math.min(units[i].bits, units[next].bits);
    const line = document.createElement('li');
    const amount = format.format(bits / units[i].bits);
    const multiplier = format.format(factor);
    line.append(units[i].label + ' → ' + units[next].label + ': ');
    if (direction > 0) {
      line.insertAdjacentHTML('beforeend',
        `<math displaystyle="true"><mfrac><mn>${amount}</mn><mn>${multiplier}</mn></mfrac></math>`);
    } else {
      line.append(amount + ' × ' + multiplier);
    }
    line.append(' = ' + format.format(bits / units[next].bits) + ' ' + units[next].label);
    steps.append(line);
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
