const CHECK_ICON = '<svg class="boe-control-icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M6.64 11.52 3 7.87l.67-.67 2.97 2.97 5.68-5.68.68.67z"/></svg>';
const CLOSE_ICON = '<svg class="boe-control-icon boe-control-icon--sm" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1ZM5.67 4.95 8 7.29l2.33-2.34.71.7L8.7 8l2.34 2.35-.71.7L8 8.71l-2.33 2.34-.71-.7L7.3 8 4.96 5.65z"/></svg>';
function installSelects(root) {
  const selects = [...root.querySelectorAll('[data-select]')];
  const multipleSelects = [...root.querySelectorAll('.boe-select.is-multiple')];
  let overflowFrame = 0;
  const pendingOverflow = new Set();
  const updateOverflow = select => {
    const container = select.querySelector('.boe-select-tags');
    if (!container) return;
    const tags = [...container.querySelectorAll(':scope > .boe-select-tag')];
    let more = container.querySelector(':scope > .boe-select-more');
    tags.forEach(tag => { tag.hidden = false; });
    if (select.classList.contains('is-multiple-wrap')) { more?.remove(); return; }
    if (!more) {
      more = document.createElement('span');
      more.className = 'boe-select-more';
      container.insertBefore(more, container.querySelector('.boe-select-search'));
    }
    const searchInput = container.querySelector(':scope > .boe-select-search');
    if (more.nextElementSibling !== searchInput || (!searchInput && container.lastElementChild !== more)) {
      container.insertBefore(more, searchInput);
    }
    const width = container.clientWidth;
    if (!width) { more.hidden = true; return; }
    const search = container.querySelector(':scope > .boe-select-search');
    const searchWidth = search && getComputedStyle(search).display !== 'none' ? parseFloat(getComputedStyle(search).minWidth) || 0 : 0;
    const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
    const widths = tags.map(tag => tag.getBoundingClientRect().width);
    const needed = (visible, summaryWidth) => {
      const count = visible + (summaryWidth ? 1 : 0) + (searchWidth ? 1 : 0);
      return widths.slice(0, visible).reduce((sum, value) => sum + value, 0) + summaryWidth + searchWidth + Math.max(0, count - 1) * gap;
    };
    if (needed(tags.length, 0) <= width) { more.hidden = true; return; }
    more.hidden = false;
    let visible = tags.length - 1;
    while (visible >= 0) {
      more.textContent = '+' + (tags.length - visible) + ' 更多';
      if (needed(visible, more.getBoundingClientRect().width) <= width || visible === 0) break;
      visible--;
    }
    const hiddenTags = tags.slice(visible);
    hiddenTags.forEach(tag => { tag.hidden = true; });
    const names = hiddenTags.map(tag => tag.dataset.value || tag.querySelector('span')?.textContent.trim()).filter(Boolean);
    more.title = names.join('、');
    more.setAttribute('aria-label', '还有 ' + hiddenTags.length + ' 项：' + names.join('、'));
  };
  const scheduleOverflow = select => {
    if (!select?.classList.contains('is-multiple')) return;
    pendingOverflow.add(select);
    if (overflowFrame) return;
    overflowFrame = requestAnimationFrame(() => {
      overflowFrame = 0;
      pendingOverflow.forEach(updateOverflow);
      pendingOverflow.clear();
    });
  };
  const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(entries => {
    entries.forEach(entry => scheduleOverflow(entry.target.closest('.boe-select')));
  }) : null;
  multipleSelects.forEach(select => {
    const container = select.querySelector('.boe-select-tags');
    if (container) resizeObserver?.observe(container);
    scheduleOverflow(select);
  });
  const onResize = () => multipleSelects.forEach(scheduleOverflow);
  if (!resizeObserver) window.addEventListener('resize', onResize);
  const setOpen = (select, open, focusTrigger = false) => {
    if (select.classList.contains('is-disabled')) return;
    select.classList.toggle('is-open', open);
    const trigger = select.querySelector('.boe-select-trigger');
    trigger?.setAttribute('aria-expanded', String(open));
    if (open) select.querySelector('.boe-select-search')?.focus();
    else if (focusTrigger) trigger?.focus();
  };
  const setSelected = (option, selected) => {
    option.classList.toggle('is-selected', selected);
    option.setAttribute('aria-selected', String(selected));
    let check = option.querySelector('.boe-select-option-check');
    if (selected && !check) {
      check = document.createElement('span');
      check.className = 'boe-select-option-check';
      check.setAttribute('aria-hidden', 'true');
      check.innerHTML = CHECK_ICON;
      option.append(check);
    } else if (!selected) check?.remove();
  };
  const addTag = (select, value) => {
    const tags = select.querySelector('.boe-select-tags');
    if (!tags || [...tags.querySelectorAll('.boe-select-tag')].some(tag => tag.dataset.value === value)) return;
    const tag = document.createElement('span');
    tag.className = 'boe-select-tag';
    tag.dataset.value = value;
    const label = document.createElement('span');
    label.textContent = value;
    const remove = document.createElement('span');
    remove.className = 'boe-select-tag-remove boe-control-inline-clear';
    remove.setAttribute('aria-label', '移除' + value);
    remove.innerHTML = CLOSE_ICON;
    tag.append(label, remove);
    tags.insertBefore(tag, tags.querySelector('.boe-select-search'));
  };
  const choose = (select, option) => {
    if (!option || option.classList.contains('is-disabled')) return;
    if (option.classList.contains('boe-select-create')) {
      const value = select.querySelector('.boe-select-search')?.value.trim();
      if (!value) return;
      const newOption = document.createElement('div');
      newOption.className = 'boe-select-option';
      newOption.setAttribute('role', 'option');
      newOption.tabIndex = 0;
      newOption.textContent = value;
      select.querySelector('.boe-select-options')?.append(newOption);
      option = newOption;
    }
    const value = option.dataset.value || option.firstChild?.textContent.trim();
    if (!value) return;
    if (select.hasAttribute('data-multiple')) {
      const selected = !option.classList.contains('is-selected');
      setSelected(option, selected);
      if (selected) addTag(select, value);
      else [...select.querySelectorAll('.boe-select-tag')].find(tag => tag.dataset.value === value)?.remove();
      scheduleOverflow(select);
    } else {
      select.querySelectorAll('.boe-select-option:not(.boe-select-create)').forEach(item => setSelected(item, item === option));
      const display = select.querySelector('.boe-select-value');
      if (display) { display.textContent = value; display.classList.remove('boe-select-placeholder'); display.classList.add('has-value'); }
      setOpen(select, false, true);
    }
    const search = select.querySelector('.boe-select-search');
    if (search) { search.value = ''; search.dispatchEvent(new Event('input', { bubbles: true })); }
  };
  selects.forEach(select => {
    select.querySelectorAll('.boe-select-option').forEach(option => {
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', String(option.classList.contains('is-selected')));
      if (option.classList.contains('is-disabled')) option.setAttribute('aria-disabled', 'true');
      else option.tabIndex = 0;
    });
  });
  const onClick = event => {
    const select = event.target.closest('[data-select]');
    if (!select || !root.contains(select)) return;
    const remove = event.target.closest('.boe-select-tag-remove');
    if (remove) {
      event.stopPropagation();
      const tag = remove.closest('.boe-select-tag');
      const value = tag?.dataset.value || tag?.querySelector('span')?.textContent.trim();
      [...select.querySelectorAll('.boe-select-option')].filter(option => (option.dataset.value || option.firstChild?.textContent.trim()) === value).forEach(option => setSelected(option, false));
      tag?.remove();
      scheduleOverflow(select);
      return;
    }
    const option = event.target.closest('.boe-select-option');
    if (option && !option.hidden) { choose(select, option); return; }
    if (event.target.closest('.boe-select-trigger') && !event.target.matches('input')) setOpen(select, !select.classList.contains('is-open'));
  };
  const onInput = event => {
    if (!event.target.matches('.boe-select-search')) return;
    const select = event.target.closest('[data-select]');
    const query = event.target.value.trim().toLowerCase();
    let visible = 0;
    const options = [...select.querySelectorAll('.boe-select-option:not(.boe-select-create)')];
    options.forEach(option => { const show = option.textContent.toLowerCase().includes(query); option.hidden = !show; if (show) visible++; });
    const create = select.querySelector('.boe-select-create');
    if (create) { create.hidden = !select.hasAttribute('data-creatable') || !query || options.some(option => option.firstChild?.textContent.trim().toLowerCase() === query); create.textContent = '创建「' + event.target.value.trim() + '」'; }
    const empty = select.querySelector('.boe-select-empty');
    if (empty) empty.hidden = visible > 0 || (create && !create.hidden);
  };
  const onKey = event => {
    const select = event.target.closest('[data-select]');
    if (!select || !root.contains(select)) return;
    if (event.key === 'Escape') { event.preventDefault(); setOpen(select, false, true); return; }
    if (event.target.matches('.boe-select-search')) { if (event.key === 'Enter') { const option = select.querySelector('.boe-select-option:not([hidden]):not(.is-disabled)'); if (option) { event.preventDefault(); choose(select, option); } } return; }
    const option = event.target.closest('.boe-select-option');
    if (option && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); choose(select, option); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!select.classList.contains('is-open')) setOpen(select, true);
      const options = [...select.querySelectorAll('.boe-select-option:not([hidden]):not(.is-disabled)')];
      if (options.length) options[(Math.max(0, options.indexOf(option)) + (option ? (event.key === 'ArrowDown' ? 1 : -1) : 0) + options.length) % options.length].focus();
    }
  };
  const onOutside = event => { if (!root.contains(event.target)) selects.forEach(select => setOpen(select, false)); else selects.filter(select => !select.contains(event.target) && !select.classList.contains('demo-static')).forEach(select => setOpen(select, false)); };
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('keydown', onKey);
  document.addEventListener('click', onOutside);
  return () => { resizeObserver?.disconnect(); window.removeEventListener('resize', onResize); if (overflowFrame) cancelAnimationFrame(overflowFrame); root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); root.removeEventListener('keydown', onKey); document.removeEventListener('click', onOutside); };
}

export { installSelects };
