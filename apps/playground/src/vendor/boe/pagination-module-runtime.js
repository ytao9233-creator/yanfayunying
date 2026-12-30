(function () {
  'use strict';
  var installedRoots = new WeakSet();
  var paginationDemoIds = ['pg-basic-short', 'pg-basic-long', 'pg-total', 'pg-size', 'pg-full', 'pg-simple-basic', 'pg-simple-input', 'pg-mini-basic', 'pg-mini-full', 'pg-mini-simple'];

  var LEFT_SVG  = '<svg class="boe-page-arrow" viewBox="0 0 14 14" aria-hidden="true"><polyline points="9,2 4,7 9,12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var RIGHT_SVG = '<svg class="boe-page-arrow" viewBox="0 0 14 14" aria-hidden="true"><polyline points="5,2 10,7 5,12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function pageList(current, total) {
    if (total <= 7) {
      var arr = [];
      for (var i = 1; i <= total; i++) arr.push(i);
      return arr;
    }
    if (current <= 4) return [1, 2, 3, 4, 5, '…', total];
    if (current >= total - 3) return [1, '…', total-4, total-3, total-2, total-1, total];
    return [1, '…', current-2, current-1, current, current+1, current+2, '…', total];
  }

  function renderPages(container, current, total, onChange) {
    if (!container) return;
    container.replaceChildren();

    var prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'boe-page-btn' + (current === 1 ? ' disabled' : '');
    prev.disabled = current === 1;
    prev.setAttribute('aria-label', '上一页');
    prev.innerHTML = LEFT_SVG;
    prev.title = '上一页';
    if (current > 1) prev.onclick = function() { onChange(current - 1); };
    container.appendChild(prev);

    pageList(current, total).forEach(function(p) {
      if (p === '…') {
        var el = document.createElement('span');
        el.className = 'boe-page-ellipsis';
        el.textContent = '…';
        container.appendChild(el);
      } else {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'boe-page-btn' + (p === current ? ' active' : '');
        btn.textContent = p;
        if (p === current) btn.setAttribute('aria-current', 'page');
        else btn.onclick = function() { onChange(p); };
        container.appendChild(btn);
      }
    });

    var next = document.createElement('button');
    next.type = 'button';
    next.className = 'boe-page-btn' + (current === total ? ' disabled' : '');
    next.disabled = current === total;
    next.setAttribute('aria-label', '下一页');
    next.innerHTML = RIGHT_SVG;
    next.title = '下一页';
    if (current < total) next.onclick = function() { onChange(current + 1); };
    container.appendChild(next);
  }

  function renderSizeSelect(sizes, currentSize, onChange) {
    var sel = document.createElement('select');
    sel.className = 'boe-page-size-select';
    sizes.forEach(function(s) {
      var opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s + '条/页';
      if (s === currentSize) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.onchange = function() { onChange(parseInt(this.value)); };
    return sel;
  }

  /* ── 渲染跳转框 ── */
  function renderJumper(current, total, onChange) {
    var wrap = document.createElement('span');
    wrap.className = 'boe-pagination-jumper';
    var label = document.createElement('span');
    label.textContent = '跳至';
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'boe-page-jumper-input';
    input.value = current;
    input.setAttribute('inputmode', 'numeric');
    input.onkeydown = function(e) {
      if (e.key === 'Enter') {
        var v = parseInt(this.value);
        if (!isNaN(v)) onChange(Math.max(1, Math.min(total, v)));
      }
    };
    input.onblur = function() {
      var v = parseInt(this.value);
      if (!isNaN(v) && v !== current) onChange(Math.max(1, Math.min(total, v)));
    };
    var unit = document.createElement('span');
    unit.textContent = '页';
    wrap.appendChild(label);
    wrap.appendChild(input);
    wrap.appendChild(unit);
    return wrap;
  }

  function install(root) {
    if (!root || installedRoots.has(root)) return function () {};
    installedRoots.add(root);
    function get(id) { return root.querySelector('#' + id); }

  /* ── 渲染每页条数下拉 ── */
  /* ── 创建状态机 ── */
  function createState(opts) {
    var state = { current: opts.current || 1, pageSize: opts.pageSize || 10 };
    state.totalPages = function() {
      return Math.max(1, Math.ceil((opts.total || 0) / state.pageSize));
    };
    return state;
  }

  /* ────────────────────────────────────────
     各 Demo 初始化
  ──────────────────────────────────────── */

  /* 1. 基础 · 少页 */
  (function() {
    var el = get('pg-basic-short');
    var s = { current: 1, total: 5 };
    function render() { renderPages(el, s.current, s.total, function(p) { s.current=p; render(); }); }
    render();
  })();

  /* 2. 基础 · 多页 */
  (function() {
    var el = get('pg-basic-long');
    var s = { current: 1, total: 11 };
    function render() { renderPages(el, s.current, s.total, function(p) { s.current=p; render(); }); }
    render();
  })();

  /* 3. 带总数 */
  (function() {
    var wrap = get('pg-total');
    var s = { current: 1, pageSize: 10, total: 220 };
    function render() {
      wrap.innerHTML = '';
      var totalPages = Math.ceil(s.total / s.pageSize);
      var span = document.createElement('span');
      span.className = 'boe-pagination-total';
      span.textContent = '共' + s.total + '条';
      var pg = document.createElement('div');
      pg.className = 'boe-pagination';
      wrap.appendChild(span);
      wrap.appendChild(pg);
      renderPages(pg, s.current, totalPages, function(p) { s.current=p; render(); });
    }
    render();
  })();

  /* 4. 带页数选择 */
  (function() {
    var wrap = get('pg-size');
    var s = { current: 1, pageSize: 10, total: 220 };
    var sizes = [10, 20, 50, 100];
    function render() {
      wrap.innerHTML = '';
      var totalPages = Math.ceil(s.total / s.pageSize);
      var pg = document.createElement('div');
      pg.className = 'boe-pagination';
      wrap.appendChild(pg);
      renderPages(pg, s.current, totalPages, function(p) { s.current=p; render(); });
      wrap.appendChild(renderSizeSelect(sizes, s.pageSize, function(sz) {
        s.pageSize = sz;
        s.current = 1;
        render();
      }));
    }
    render();
  })();

  /* 5. 完整功能 */
  (function() {
    var wrap = get('pg-full');
    var s = { current: 1, pageSize: 10, total: 220 };
    var sizes = [10, 20, 50, 100];
    function render() {
      wrap.innerHTML = '';
      var totalPages = Math.ceil(s.total / s.pageSize);
      var span = document.createElement('span');
      span.className = 'boe-pagination-total';
      span.textContent = '共' + s.total + '条';
      var pg = document.createElement('div');
      pg.className = 'boe-pagination';
      wrap.appendChild(span);
      wrap.appendChild(pg);
      renderPages(pg, s.current, totalPages, function(p) { s.current=p; render(); });
      wrap.appendChild(renderSizeSelect(sizes, s.pageSize, function(sz) {
        s.pageSize = sz; s.current = 1; render();
      }));
      wrap.appendChild(renderJumper(s.current, totalPages, function(p) { s.current=p; render(); }));
    }
    render();
  })();

  /* 6. 简约 · 基础（无边框数字） */
  (function() {
    var el = get('pg-simple-basic');
    var s = { current: 1, total: 8 };
    function render() {
      el.innerHTML = '';
      var prev = document.createElement('button');
      prev.className = 'boe-page-btn' + (s.current===1?' disabled':'');
      prev.disabled = s.current===1;
      prev.innerHTML = LEFT_SVG;
      if (s.current>1) prev.onclick = function(){ s.current--; render(); };
      el.appendChild(prev);
      for (var i=1; i<=s.total; i++) {
        var btn = document.createElement('button');
        btn.className = 'boe-page-btn' + (i===s.current?' active':'');
        btn.style.border = 'none';
        btn.style.background = 'transparent';
        btn.textContent = i;
        if (i!==s.current) { (function(p){ btn.onclick=function(){ s.current=p; render(); }; })(i); }
        el.appendChild(btn);
      }
      var next = document.createElement('button');
      next.className = 'boe-page-btn' + (s.current===s.total?' disabled':'');
      next.disabled = s.current===s.total;
      next.innerHTML = RIGHT_SVG;
      if (s.current<s.total) next.onclick = function(){ s.current++; render(); };
      el.appendChild(next);
    }
    render();
  })();

  /* 7. 简约 · 输入框 */
  (function() {
    var el = get('pg-simple-input');
    var s = { current: 1, total: 8 };
    function render() {
      el.innerHTML = '';
      var prev = document.createElement('button');
      prev.className = 'boe-page-btn' + (s.current===1?' disabled':'');
      prev.disabled = s.current===1;
      prev.innerHTML = LEFT_SVG;
      if (s.current>1) prev.onclick = function(){ s.current--; render(); };
      el.appendChild(prev);
      var pager = document.createElement('span');
      pager.className = 'boe-simple-pager';
      var input = document.createElement('input');
      input.className = 'boe-simple-input';
      input.type = 'text';
      input.value = s.current;
      input.onkeydown = function(e) {
        if (e.key==='Enter') {
          var v = parseInt(this.value);
          if (!isNaN(v)) { s.current=Math.max(1,Math.min(s.total,v)); render(); }
        }
      };
      input.onblur = function() {
        var v = parseInt(this.value);
        if (!isNaN(v) && v!==s.current) { s.current=Math.max(1,Math.min(s.total,v)); render(); }
      };
      var slash = document.createElement('span');
      slash.textContent = '/ ' + s.total;
      pager.appendChild(input);
      pager.appendChild(slash);
      el.appendChild(pager);
      var next = document.createElement('button');
      next.className = 'boe-page-btn' + (s.current===s.total?' disabled':'');
      next.disabled = s.current===s.total;
      next.innerHTML = RIGHT_SVG;
      if (s.current<s.total) next.onclick = function(){ s.current++; render(); };
      el.appendChild(next);
    }
    render();
  })();

  /* 8. Mini · 基础 */
  (function() {
    var el = get('pg-mini-basic');
    var s = { current: 1, total: 11 };
    function render() { renderPages(el, s.current, s.total, function(p){ s.current=p; render(); }); }
    render();
  })();

  /* 9. Mini · 完整 */
  (function() {
    var wrap = get('pg-mini-full');
    var s = { current: 1, pageSize: 10, total: 220 };
    var sizes = [10, 20, 50, 100];
    function render() {
      wrap.innerHTML = '';
      var totalPages = Math.ceil(s.total / s.pageSize);
      var span = document.createElement('span');
      span.className = 'boe-pagination-total';
      span.textContent = '共' + s.total + '条';
      var pg = document.createElement('div');
      pg.className = 'boe-pagination mini';
      wrap.appendChild(span);
      wrap.appendChild(pg);
      renderPages(pg, s.current, totalPages, function(p){ s.current=p; render(); });
      var sel = renderSizeSelect(sizes, s.pageSize, function(sz){ s.pageSize=sz; s.current=1; render(); });
      wrap.appendChild(sel);
      var jumper = renderJumper(s.current, totalPages, function(p){ s.current=p; render(); });
      var ji = jumper.querySelector('.boe-page-jumper-input');
      if (ji) ji.style.width='36px';
      wrap.appendChild(jumper);
    }
    render();
  })();

  /* 10. Mini · 简约 */
  (function() {
    var el = get('pg-mini-simple');
    var s = { current: 1, total: 8 };
    function render() {
      el.innerHTML = '';
      var prev = document.createElement('button');
      prev.className = 'boe-page-btn' + (s.current===1?' disabled':'');
      prev.disabled = s.current===1;
      prev.innerHTML = LEFT_SVG;
      if (s.current>1) prev.onclick = function(){ s.current--; render(); };
      el.appendChild(prev);
      var pager = document.createElement('span');
      pager.className = 'boe-simple-pager';
      var input = document.createElement('input');
      input.className = 'boe-simple-input';
      input.style.width = '32px';
      input.type = 'text';
      input.value = s.current;
      input.onkeydown = function(e) {
        if (e.key==='Enter') {
          var v=parseInt(this.value);
          if (!isNaN(v)) { s.current=Math.max(1,Math.min(s.total,v)); render(); }
        }
      };
      var slash = document.createElement('span');
      slash.textContent = '/ ' + s.total;
      pager.appendChild(input);
      pager.appendChild(slash);
      el.appendChild(pager);
      var next = document.createElement('button');
      next.className = 'boe-page-btn' + (s.current===s.total?' disabled':'');
      next.disabled = s.current===s.total;
      next.innerHTML = RIGHT_SVG;
      if (s.current<s.total) next.onclick = function(){ s.current++; render(); };
      el.appendChild(next);
    }
    render();
  })();

    return function dispose() {
      installedRoots.delete(root);
      paginationDemoIds.forEach(function (id) {
        var container = get(id);
        if (container) container.replaceChildren();
      });
    };
  }
  window.BOEPaginationPreview = {
    renderSizeSelect, renderJumper,
    install: install,
    renderMini: function(container, current, total, onChange) {
      renderPages(container, current, total, onChange);
    },
  };
})();

export const pagination = window.BOEPaginationPreview;
