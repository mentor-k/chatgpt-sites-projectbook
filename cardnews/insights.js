(() => {
  'use strict';
  const form = document.querySelector('[data-archive-filters]');
  if (!form) return;
  const rows = [...document.querySelectorAll('[data-archive-card]')];
  const search = document.getElementById('mentor-card-search');
  const category = document.getElementById('mentor-card-category');
  const result = document.querySelector('[data-archive-count]');
  const empty = document.querySelector('[data-archive-empty]');
  const norm = value => value.normalize('NFKC').toLocaleLowerCase('ko-KR').replace(/\s+/g,' ').trim();
  const text = rows.map(row => norm(row.textContent));
  function filter() {
    const words = norm(search.value).split(' ').filter(Boolean);
    let count = 0;
    rows.forEach((row, i) => {
      const visible = (!category.value || row.dataset.category === category.value) && words.every(word => text[i].includes(word));
      row.hidden = !visible;
      if (visible) count++;
    });
    empty.hidden = count !== 0;
    result.textContent = `${rows.length}개 중 ${count}개 표시`;
  }
  form.hidden = false;
  search.addEventListener('input', filter);
  category.addEventListener('change', filter);
  form.addEventListener('submit', event => { event.preventDefault(); filter(); });
  form.addEventListener('reset', () => queueMicrotask(filter));
  filter();
})();
