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
  const largeAmount = (1 + Math.floor(Math.random() * 96)) / 4;
  const bits = largeAmount * Math.max(units[from].bits, units[to].bits);
  const given = bits / units[from].bits;
  expected = bits / units[to].bits;

  document.querySelector('#question').textContent =
    'Вырази ' + format.format(given) + ' ' + units[from].label + ' в ' + units[to].target + '.';
  document.querySelector('#unit').textContent = units[to].label;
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
    line.textContent = format.format(bits / units[i].bits) + ' ' + units[i].label +
      (direction > 0 ? ' ÷ ' : ' × ') + format.format(factor) + ' = ' +
      format.format(bits / units[next].bits) + ' ' + units[next].label;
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
  const value = answer.value.trim().replace(',', '.');
  const valid = /^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:\.\d+)?$/.test(value);
  const normalized = value.replace(/\s/g, '').replace(/^0+(?=\d)/, '')
    .replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  const correct = valid && normalized === String(expected);
  answer.setAttribute('aria-invalid', String(!correct));
  feedback.classList.toggle('correct', correct);
  if (correct) feedback.textContent = 'Верно! ' + format.format(expected) + ' ' + document.querySelector('#unit').textContent + '.';
  else if (valid) feedback.textContent = 'Пока не сходится. Проверь направление перевода и каждый множитель.';
  else feedback.textContent = 'Введи число. Дробную часть можно отделить запятой или точкой.';
});
generate();
