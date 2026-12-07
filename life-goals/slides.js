const slides = Array.from(document.querySelectorAll('.slide'));
const el = id => document.getElementById(id);
const video = el('short');
const notes = el('notes');
let current = -1;
let exerciseTimer;

function showPlayState() {
  const label = video.ended ? 'Сначала' : video.paused ? 'Воспроизвести' : 'Пауза';
  el('play').textContent = video.ended ? '↻ Сначала' : video.paused ? '▶' : 'Ⅱ';
  el('play').setAttribute('aria-label', label);
}

function playShort() {
  video.play().catch(showPlayState);
}

function render() {
  const value = Number(location.hash.slice(1));
  const index = Number.isInteger(value) && value >= 1 && value <= slides.length ? value - 1 : 0;
  if (index === current) return;
  if (notes.open) notes.close();
  clearInterval(exerciseTimer);
  el('examples').hidden = true;
  el('pause').hidden = false;
  exerciseTimer = undefined;
  el('pause').textContent = 'Дать 5 секунд на ответ';
  current = index;
  slides.forEach((s, i) => { s.hidden = i !== index; });
  el('count').textContent = (index + 1) + ' / ' + slides.length;
  el('back').disabled = index === 0;
  el('next').disabled = index === slides.length - 1;
  if (index === 0) {
    video.currentTime = 0;
    playShort();
  } else {
    video.pause();
  }
}

function go(index) {
  if (index >= 0 && index < slides.length) location.hash = index + 1;
}

function openNotes() {
  const n = speakerNotes[current];
  el('timing').textContent = 'Слайд ' + (current + 1) + ' · ' + n.time;
  el('notes-title').textContent = n.title;
  el('speech').replaceChildren(...n.paragraphs.map(text => {
    const p = document.createElement('p');
    p.textContent = text;
    return p;
  }));
  notes.showModal();
  notes.scrollTop = 0;
}

async function fullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
}

function showExample() {
  clearInterval(exerciseTimer);
  exerciseTimer = undefined;
  el('pause').hidden = true;
  el('examples').hidden = false;
}

el('pause').onclick = () => {
  if (exerciseTimer !== undefined) {
    showExample();
    return;
  }
  let seconds = 5;
  el('pause').textContent = 'Показать пример · ' + seconds;
  exerciseTimer = setInterval(() => {
    seconds -= 1;
    if (seconds === 0) showExample();
    else el('pause').textContent = 'Показать пример · ' + seconds;
  }, 1000);
};
el('play').onclick = () => video.paused || video.ended ? playShort() : video.pause();
video.onplay = video.onpause = video.onended = showPlayState;
el('next').onclick = () => go(current + 1);
el('back').onclick = () => go(current - 1);
el('notes-open').onclick = openNotes;
el('notes-close').onclick = () => notes.close();
el('full').hidden = !document.fullscreenEnabled;
el('full').onclick = fullscreen;
document.onfullscreenchange = () => { el('full').textContent = document.fullscreenElement ? 'Свернуть' : 'Полный экран'; };
window.addEventListener('keydown', e => {
  if (notes.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === ' ' && e.target.closest('button')) return;
  switch (e.code) {
    case 'ArrowRight': case 'PageDown': case 'Space': go(current + 1); break;
    case 'ArrowLeft': case 'PageUp': go(current - 1); break;
    case 'Home': go(0); break;
    case 'End': go(slides.length - 1); break;
    case 'KeyN': openNotes(); break;
    case 'KeyF': if (document.fullscreenEnabled) fullscreen(); break;
    default: return;
  }
  e.preventDefault();
});
window.addEventListener('hashchange', render);
render();
