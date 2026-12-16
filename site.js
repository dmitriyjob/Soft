const menu = document.querySelector('.menu');
const nav = document.querySelector('#nav');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const tabs = [...document.querySelectorAll('.tasks button')];
const problems = [...document.querySelectorAll('.problem')];
function select(index) {
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-pressed', String(i === index));
    problems[i].hidden = i !== index;
  });
}
select(0);
tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));
problems.forEach(problem => {
  const options = problem.querySelectorAll('.options button');
  const feedback = problem.querySelector('.result');
  options.forEach(button => button.addEventListener('click', () => {
    const correct = button.hasAttribute('data-right');
    options.forEach(other => {
      other.classList.remove('yes', 'no');
      other.setAttribute('aria-pressed', String(other === button));
    });
    button.classList.add(correct ? 'yes' : 'no');
    feedback.textContent = correct ? 'Верно! Сверь своё решение с разбором.' : 'Пока не сходится. Попробуй ещё раз или открой разбор.';
    if (correct) problem.querySelector('details').open = true;
  }));
});
