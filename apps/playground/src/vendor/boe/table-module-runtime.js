function installTablePreview(root) {
  if (!root) return () => {};

  const queryAll = (selector) => Array.from(root.querySelectorAll(selector));
  const originalRows = new WeakMap();
  queryAll("table").forEach((table) => { if (table.tBodies[0]) originalRows.set(table, Array.from(table.tBodies[0].rows)); });
  queryAll('[data-table-pagination]').forEach((container) => {
    let current = Number(container.dataset.current) || 1;
    const total = Number(container.dataset.total) || 1;
    const render = () => window.BOEPaginationPreview?.renderMini(container, current, total, (page) => {
      current = page;
      render();
    });
    render();
  });
  const live = (selector, text) => {
    const node = root.querySelector(selector);
    if (node) node.textContent = text;
  };

  const syncSelection = (table) => {
    if (!table) return;
    const rows = Array.from(table.querySelectorAll('[data-row-check]'));
    const selected = rows.filter((box) => box.getAttribute('aria-checked') === 'true');
    rows.forEach((box) => {
      const row = box.closest('tr');
      if (row) row.classList.toggle('is-selected', box.getAttribute('aria-checked') === 'true');
    });
    const all = table.querySelector('[data-select-all]');
    if (all) {
      all.setAttribute('aria-checked', selected.length === 0 ? 'false' : (selected.length === rows.length ? 'true' : 'mixed'));
    }
    const surface = table.closest('.table-card') || table.parentElement;
    surface?.querySelectorAll('[data-table-bulk]').forEach((bar) => {
      bar.hidden = false;
      bar.classList.toggle('is-empty', selected.length === 0);
      bar.querySelectorAll('[data-bulk-label]').forEach((label) => {
        label.textContent = '已选择 ' + selected.length + ' 项';
      });
      bar.querySelectorAll('[data-bulk-action]').forEach((button) => {
        const inactive = selected.length === 0;
        button.setAttribute('aria-disabled', String(inactive));
        button.dataset.tooltip = inactive ? '请勾选表格项后进行批量操作' : '';
        if (!inactive) button.classList.remove('is-tooltip-visible');
      });
    });
  };

  const syncConfiguredColumns = (surface) => {
    if (!surface) return;
    const table = surface.closest('.table-card')?.querySelector('[data-boe-table="config"]');
    const displayList = surface.querySelector('[data-config-display-list]');
    const availableList = surface.querySelector('[data-config-available-list]');
    if (!table || !displayList || !availableList) return;
    const visibleKeys = Array.from(displayList.querySelectorAll('[data-config-field]')).map((field) => field.dataset.columnKey);
    const allKeys = visibleKeys.concat(Array.from(availableList.querySelectorAll('[data-config-field]')).map((field) => field.dataset.columnKey));
    table.querySelectorAll('tr').forEach((row) => {
      const cells = new Map(Array.from(row.children).map((cell) => [cell.dataset.columnKey, cell]));
      allKeys.forEach((key) => { const cell = cells.get(key); if (cell) row.appendChild(cell); });
    });
    table.querySelectorAll('[data-column-key]').forEach((cell) => { cell.hidden = !visibleKeys.includes(cell.dataset.columnKey); });
  };

  const captureConfigState = (surface) => {
    const displayList = surface?.querySelector('[data-config-display-list]');
    const availableList = surface?.querySelector('[data-config-available-list]');
    if (!displayList || !availableList) return;
    surface.dataset.configSnapshot = JSON.stringify({
      display: Array.from(displayList.querySelectorAll('[data-config-field]')).map((field) => field.dataset.columnKey),
      available: Array.from(availableList.querySelectorAll('[data-config-field]')).map((field) => field.dataset.columnKey),
    });
  };

  const restoreConfigState = (surface) => {
    if (!surface?.dataset.configSnapshot) return;
    const snapshot = JSON.parse(surface.dataset.configSnapshot);
    const displayList = surface.querySelector('[data-config-display-list]');
    const availableList = surface.querySelector('[data-config-available-list]');
    const fields = new Map(Array.from(surface.querySelectorAll('[data-config-field]')).map((field) => [field.dataset.columnKey, field]));
    snapshot.display.forEach((key) => { const field = fields.get(key); if (field) displayList.appendChild(field); });
    snapshot.available.forEach((key) => { const field = fields.get(key); if (field) availableList.appendChild(field); });
    snapshot.display.forEach((key) => fields.get(key)?.querySelector('[data-config-toggle]')?.setAttribute('checked', ''));
    snapshot.available.forEach((key) => fields.get(key)?.querySelector('[data-config-toggle]')?.removeAttribute('checked'));
    snapshot.display.concat(snapshot.available).forEach((key) => {
      const input = fields.get(key)?.querySelector('[data-config-toggle]');
      if (input) input.checked = snapshot.display.includes(key);
    });
    syncConfiguredColumns(surface);
  };

  const applyConditionFilter = (surface) => {
    if (!surface) return;
    const table = surface.querySelector('[data-boe-table="condition-filter"]');
    if (!table) return;
    const query = (surface.querySelector('[data-condition-search]')?.value || '').trim().toLowerCase();
    const allowed = queryAll('[data-condition-filter]:checked').map((input) => input.value);
    let visible = 0;
    table.querySelectorAll('tbody tr').forEach((row) => {
      const matchesQuery = !query || row.textContent.toLowerCase().includes(query);
      const matchesStatus = allowed.includes(row.children[1]?.textContent.trim() || '');
      row.hidden = !(matchesQuery && matchesStatus);
      if (!row.hidden) visible += 1;
    });
    const count = surface.querySelector('[data-condition-count]');
    if (count) count.textContent = '显示 ' + visible + ' 条';
    surface.querySelectorAll('[data-condition-tag]').forEach((tag) => {
      tag.hidden = !allowed.includes(tag.dataset.conditionTag);
    });
    const tags = surface.querySelector('.table-condition__tags');
    if (tags) tags.hidden = allowed.length === 0;
  };

  const closePopups = (except) => {
    root.querySelectorAll('.table-filter.is-open, .table-config.is-open, .boe-table__more.is-open').forEach((surface) => {
      if (surface === except) return;
      surface.classList.remove('is-open');
      surface.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', 'false');
    });
  };

  const onClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const rowCheck = target.closest('[data-row-check]');
    if (rowCheck && root.contains(rowCheck)) {
      rowCheck.setAttribute('aria-checked', rowCheck.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
      syncSelection(rowCheck.closest('table'));
      return;
    }
    const selectAll = target.closest('[data-select-all]');
    if (selectAll && root.contains(selectAll)) {
      const next = selectAll.getAttribute('aria-checked') !== 'true';
      selectAll.closest('table')?.querySelectorAll('[data-row-check]').forEach((box) => box.setAttribute('aria-checked', String(next)));
      syncSelection(selectAll.closest('table'));
      return;
    }
    const bulkAction = target.closest('[data-bulk-action]');
    if (bulkAction && root.contains(bulkAction)) {
      if (bulkAction.getAttribute('aria-disabled') === 'true') {
        bulkAction.classList.add('is-tooltip-visible');
        const status = bulkAction.closest('.table-card')?.querySelector('[data-bulk-live]');
        if (status) status.textContent = '请先勾选表格项后再进行批量操作。';
        window.setTimeout(() => bulkAction.classList.remove('is-tooltip-visible'), 2200);
        return;
      }
      const message = '批量操作：' + bulkAction.textContent.trim() + '（演示）';
      const status = bulkAction.closest('.table-card')?.querySelector('[data-bulk-live]');
      if (status) status.textContent = message;
      else live('[data-sort-live]', message);
      return;
    }
    const resetFilter = target.closest('[data-filter-reset]');
    if (resetFilter && root.contains(resetFilter)) {
      const surface = resetFilter.closest('[data-condition-surface]');
      surface?.querySelectorAll('[data-condition-filter]').forEach((input) => { input.checked = true; });
      const search = surface?.querySelector('[data-condition-search]');
      if (search) search.value = '';
      applyConditionFilter(surface);
      return;
    }
    const applyFilter = target.closest('[data-filter-apply]');
    if (applyFilter && root.contains(applyFilter)) {
      applyConditionFilter(applyFilter.closest('[data-condition-surface]'));
      return;
    }
    const sortButton = target.closest('[data-sort-key]');
    if (sortButton && root.contains(sortButton)) {
      const table = sortButton.closest('table');
      const state = sortButton.getAttribute('data-sort');
      const first = sortButton.dataset.sortFirst === 'desc' ? 'desc' : 'asc';
      const second = first === 'asc' ? 'desc' : 'asc';
      const next = state === 'none' ? first : (state === first ? second : 'none');
      table?.querySelectorAll('[data-sort-key]').forEach((other) => {
        if (other !== sortButton) other.setAttribute('data-sort', 'none');
      });
      sortButton.setAttribute('data-sort', next);
      const body = table?.tBodies[0];
      if (body && next !== 'none') {
        const key = sortButton.getAttribute('data-sort-key');
        const rows = Array.from(body.rows);
        rows.sort((a, b) => {
          const aValue = key === 'amount' ? Number(a.dataset.amount) : a.dataset.name;
          const bValue = key === 'amount' ? Number(b.dataset.amount) : b.dataset.name;
          return (aValue > bValue ? 1 : (aValue < bValue ? -1 : 0)) * (next === 'asc' ? 1 : -1);
        });
        rows.forEach((row) => body.appendChild(row));
      } else if (body) {
        (originalRows.get(table) || []).forEach((row) => body.appendChild(row));
      }
      live('[data-sort-live]', next === 'none' ? '当前未排序' : '按' + sortButton.textContent.trim() + (next === 'asc' ? '升序' : '降序'));
      return;
    }
    const filterTrigger = target.closest('[data-filter-trigger]');
    if (filterTrigger && root.contains(filterTrigger)) {
      const surface = filterTrigger.closest('.table-filter');
      const open = surface?.classList.toggle('is-open') || false;
      filterTrigger.setAttribute('aria-expanded', String(open));
      if (open) closePopups(surface);
      return;
    }
    const configClose = target.closest('[data-config-close]');
    if (configClose && root.contains(configClose)) {
      const surface = configClose.closest('.table-config');
      if (configClose.hasAttribute('data-config-cancel')) restoreConfigState(surface);
      surface?.classList.remove('is-open');
      surface?.querySelector('[data-config-trigger]')?.setAttribute('aria-expanded', 'false');
      return;
    }
    const configMove = target.closest('[data-config-move]');
    if (configMove && root.contains(configMove)) {
      const field = configMove.closest('[data-config-field]');
      const siblings = field ? Array.from(field.parentElement.querySelectorAll(':scope > [data-config-field]')) : [];
      const index = siblings.indexOf(field);
      const direction = configMove.dataset.configMove;
      const neighbor = siblings[index + (direction === 'up' ? -1 : 1)];
      if (field && neighbor) {
        if (direction === 'up') field.parentElement.insertBefore(field, neighbor);
        else field.parentElement.insertBefore(neighbor, field);
        syncConfiguredColumns(configMove.closest('.table-config'));
      }
      return;
    }
    const configTrigger = target.closest('[data-config-trigger]');
    if (configTrigger && root.contains(configTrigger)) {
      const surface = configTrigger.closest('.table-config');
      const open = surface?.classList.toggle('is-open') || false;
      configTrigger.setAttribute('aria-expanded', String(open));
      if (open) {
        captureConfigState(surface);
        closePopups(surface);
      }
      return;
    }
    const moreTrigger = target.closest('[data-more-trigger]');
    if (moreTrigger && root.contains(moreTrigger)) {
      const surface = moreTrigger.closest('.boe-table__more');
      const open = surface?.classList.toggle('is-open') || false;
      moreTrigger.setAttribute('aria-expanded', String(open));
      if (open) closePopups(surface);
      return;
    }
    const expandTrigger = target.closest('[data-expand-row]');
    if (expandTrigger && root.contains(expandTrigger)) {
      const id = expandTrigger.getAttribute('aria-controls');
      const detail = id ? root.querySelector('#' + id) : null;
      const open = expandTrigger.getAttribute('aria-expanded') === 'true';
      expandTrigger.setAttribute('aria-expanded', String(!open));
      if (detail) detail.hidden = open;
      return;
    }
    const saveButton = target.closest('[data-save-edit]');
    if (saveButton && root.contains(saveButton)) {
      const editor = saveButton.closest('.boe-table__inline-edit');
      const cell = saveButton.closest('td');
      const input = editor?.querySelector('input');
      if (cell && editor && input) {
        const value = input.value || editor.dataset.originalValue || '';
        const valueNode = document.createElement('span'); valueNode.textContent = value; cell.replaceChildren(valueNode);
        const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'boe-table__action'; edit.setAttribute('data-edit-cell', ''); edit.setAttribute('aria-label', '编辑内容'); edit.textContent = '编辑'; cell.append(' ', edit);
        live('[data-edit-live]', '已保存编辑内容');
      }
      return;
    }
    const cancelButton = target.closest('[data-cancel-edit]');
    if (cancelButton && root.contains(cancelButton)) {
      const editor = cancelButton.closest('.boe-table__inline-edit');
      const cell = cancelButton.closest('td');
      if (cell && editor) {
        const valueNode = document.createElement('span'); valueNode.textContent = editor.dataset.originalValue || ''; cell.replaceChildren(valueNode);
        const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'boe-table__action'; edit.setAttribute('data-edit-cell', ''); edit.setAttribute('aria-label', '编辑内容'); edit.textContent = '编辑'; cell.append(' ', edit);
        live('[data-edit-live]', '已取消编辑');
      }
      return;
    }
    const editButton = target.closest('[data-edit-cell]');
    if (editButton && root.contains(editButton)) {
      const clickedCell = editButton.closest('td');
      const cell = clickedCell?.classList.contains('editable-cell') ? clickedCell : editButton.closest('tr')?.querySelector('.editable-cell');
      if (!cell || cell.querySelector('.boe-table__inline-edit')) return;
      const value = (cell.querySelector('span') || cell).textContent.trim();
      const wrapper = document.createElement('span');
      wrapper.className = 'boe-table__inline-edit';
      wrapper.dataset.originalValue = value;
      const input = document.createElement('input');
      input.type = 'text';
      input.setAttribute('aria-label', '编辑表格内容');
      input.value = value;
      const save = document.createElement('button');
      save.type = 'button';
      save.setAttribute('data-save-edit', '');
      save.setAttribute('aria-label', '保存');
      save.textContent = '✓';
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.setAttribute('data-cancel-edit', '');
      cancel.setAttribute('aria-label', '取消');
      cancel.textContent = '×';
      wrapper.append(input, save, cancel);
      cell.replaceChildren(wrapper);
      input.focus();
      input.addEventListener('keydown', (keyEvent) => {
        if (keyEvent.key === 'Enter') save.click();
        if (keyEvent.key === 'Escape') cancel.click();
      });
      return;
    }
    const pageButton = target.closest('[data-table-page]');
    if (pageButton && root.contains(pageButton)) {
      if (pageButton.disabled) return;
      const nav = pageButton.closest('[aria-label="表格分页"]');
      if (!nav) return;
      const current = Number(nav.querySelector('[aria-current="page"]')?.dataset.tablePage) || 1;
      const requested = pageButton.dataset.tablePage === 'prev'
        ? current - 1
        : (pageButton.dataset.tablePage === 'next' ? current + 1 : Number(pageButton.dataset.tablePage));
      const next = Math.max(1, Math.min(3, requested));
      nav.querySelectorAll('[data-table-page]').forEach((item) => {
        const page = item.dataset.tablePage;
        item.classList.toggle('active', page === String(next));
        if (page === String(next)) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
        if (page === 'prev') item.disabled = next === 1;
        if (page === 'next') item.disabled = next === 3;
      });
    }
  };

  const onChange = (event) => {
    const target = event.target instanceof HTMLInputElement ? event.target : null;
    if (!target) return;
    if (target.hasAttribute('data-config-toggle')) {
      const field = target.closest('[data-config-field]');
      const surface = target.closest('.table-config');
      const displayList = surface?.querySelector('[data-config-display-list]');
      const availableList = surface?.querySelector('[data-config-available-list]');
      const destination = target.checked ? displayList : availableList;
      if (!field || !destination) return;
      if (target.checked && field.dataset.columnKey !== 'actions') destination.insertBefore(field, displayList.querySelector('[data-column-key="actions"]'));
      else destination.appendChild(field);
      syncConfiguredColumns(surface);
      return;
    }
    if (target.hasAttribute('data-column-toggle')) {
      const label = target.getAttribute('data-column-toggle');
      const table = root.querySelector('[data-boe-table="config"]');
      if (!table) return;
      const index = Array.from(table.querySelectorAll('th')).findIndex((header) => header.textContent.trim() === label);
      if (index < 0) return;
      table.querySelectorAll('tr').forEach((row) => {
        if (row.children[index]) row.children[index].hidden = !target.checked;
      });
      return;
    }
    if (target.hasAttribute('data-condition-filter')) {
      applyConditionFilter(target.closest('[data-condition-surface]'));
      return;
    }
    if (target.hasAttribute('data-column-filter-option')) {
      const surface = target.closest('[data-column-filter]');
      const table = surface?.closest('.table-card')?.querySelector('[data-boe-table="sort"]');
      if (!surface || !table) return;
      const allowed = Array.from(surface.querySelectorAll('[data-column-filter-option]:checked')).map((input) => input.value);
      let visible = 0;
      table.querySelectorAll('tbody tr').forEach((row) => {
        const value = row.cells[1]?.textContent.trim() || '';
        row.hidden = !allowed.includes(value);
        if (!row.hidden) visible += 1;
      });
      live('[data-sort-live]', '按表头名称二筛选，显示 ' + visible + ' 条');
    }
  };

  const onInput = (event) => {
    const target = event.target instanceof HTMLInputElement ? event.target : null;
    if (target?.matches('[data-condition-search]')) applyConditionFilter(target.closest('[data-condition-surface]'));
  };

  const onDocumentClick = (event) => {
    const target = event.target instanceof Node ? event.target : null;
    root.querySelectorAll('.table-filter.is-open, .table-config.is-open, .boe-table__more.is-open').forEach((surface) => {
      if (target && surface.contains(target)) return;
      surface.classList.remove('is-open');
      surface.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', 'false');
    });
  };
  const onDocumentKeydown = (event) => {
    if (event.key === 'Escape') closePopups();
  };

  let draggedConfigField = null;
  const onDragStart = (event) => {
    const field = event.target.closest?.('[data-config-field][draggable="true"]');
    if (!field || !root.contains(field)) return;
    draggedConfigField = field;
    field.classList.add('is-dragging');
    event.dataTransfer?.setData('text/plain', field.dataset.columnKey || 'field');
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  };
  const onDragOver = (event) => {
    const field = event.target.closest?.('[data-config-field]');
    if (!draggedConfigField || !field || field === draggedConfigField || !field.closest('[data-config-display-list]') || !draggedConfigField.closest('[data-config-display-list]')) return;
    event.preventDefault();
    field.classList.add('is-drop-target');
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  };
  const onDrop = (event) => {
    const field = event.target.closest?.('[data-config-field]');
    if (!draggedConfigField || !field || field === draggedConfigField || !field.closest('[data-config-display-list]') || !draggedConfigField.closest('[data-config-display-list]')) return;
    event.preventDefault();
    const rect = field.getBoundingClientRect();
    const insertAfter = event.clientY > rect.top + rect.height / 2;
    field.parentElement.insertBefore(draggedConfigField, insertAfter ? field.nextSibling : field);
    syncConfiguredColumns(draggedConfigField.closest('.table-config'));
  };
  const onDragEnd = () => {
    root.querySelectorAll('.table-config__field').forEach((field) => field.classList.remove('is-dragging', 'is-drop-target'));
    draggedConfigField = null;
  };
  root.addEventListener('click', onClick);
  root.addEventListener('dragstart', onDragStart);
  root.addEventListener('dragover', onDragOver);
  root.addEventListener('drop', onDrop);
  root.addEventListener('dragend', onDragEnd);
  root.querySelectorAll('.table-config').forEach((surface) => {
    syncConfiguredColumns(surface);
    if (surface.classList.contains('is-open')) captureConfigState(surface);
  });
  root.addEventListener('change', onChange);
  root.addEventListener('input', onInput);
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onDocumentKeydown);
  queryAll('[data-boe-table="selection"], [data-boe-table="batch"]').forEach(syncSelection);
  queryAll('[data-condition-surface]').forEach(applyConditionFilter);

  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('dragstart', onDragStart);
    root.removeEventListener('dragover', onDragOver);
    root.removeEventListener('drop', onDrop);
    root.removeEventListener('dragend', onDragEnd);
    root.removeEventListener('change', onChange);
    root.removeEventListener('input', onInput);
    document.removeEventListener('click', onDocumentClick);
    document.removeEventListener('keydown', onDocumentKeydown);
  };
}

export { installTablePreview };
