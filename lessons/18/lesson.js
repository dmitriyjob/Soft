(() => {
  function restore() {
    document.querySelectorAll('[data-part]').forEach(link => {
      const part = Number(link.dataset.part), total = part === 1 ? 22 : 19;
      let target = `part-${part}/`;
      try {
        const key = `ion:interactive:18-${part}:v${part === 1 ? 2 : 1}`;
        let p = JSON.parse(localStorage.getItem(key) || 'null');
        if (!p && part === 1) {
          const old = JSON.parse(localStorage.getItem('ion:interactive:18-1:v1') || 'null');
          if (old && Number.isInteger(old.slide) && old.slide >= 1 && old.slide <= 21 && Number.isInteger(old.step) && old.step >= 0 && old.step <= 99) {
            p = { ...old, slide: old.slide + Number(old.slide >= 3) };
            localStorage.setItem(key, JSON.stringify(p));
          }
        }
        if (p && Number.isInteger(p.slide) && p.slide >= 1 && p.slide <= total && Number.isInteger(p.step) && p.step >= 0 && p.step <= 99)
          target += `#${p.slide}${p.step ? '.' + p.step : ''}`;
      } catch {}
      link.href = target;
      const preview = document.querySelector(`[data-preview="${part}"]`);
      if (preview) preview.href = target;
    });
  }
  addEventListener('pageshow', restore); restore();
})();
