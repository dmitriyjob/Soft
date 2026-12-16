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

const exam = document.querySelector('.exam-data');
const examChoices = exam.querySelectorAll('[data-stat]');
const classroom = exam.querySelector('.exam-class');
const averages = exam.querySelector('.exam-averages');
const caption = classroom.querySelector('.exam-summary span');
examChoices.forEach(choice => {
  choice.addEventListener('click', () => {
    const view = choice.dataset.stat;
    if (view === exam.dataset.view) return;
    exam.dataset.view = view;
    examChoices.forEach(item => item.setAttribute('aria-pressed', String(item === choice)));
    classroom.setAttribute('aria-hidden', String(view === 'average'));
    averages.setAttribute('aria-hidden', String(view !== 'average'));
    caption.textContent = view === 'threshold'
      ? 'из 30 не преодолели порог в 40 баллов'
      : 'из 30 набрали 81 балл или больше';
  });
});
