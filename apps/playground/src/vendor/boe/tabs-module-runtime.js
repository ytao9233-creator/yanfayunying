(function () {
  'use strict';

  var installedRoots = new WeakSet();
  var newTabCount = 1;
  var ICON_DOC = '<svg class="tab-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2h6l3 3v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z"/><path d="M10 2v3h3"/></svg>';
  var CLOSE_SVG = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="3" x2="9" y2="9"/><line x1="9" y1="3" x2="3" y2="9"/></svg>';
  var PLUS_SVG = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="7" y1="2" x2="7" y2="12"/><line x1="2" y1="7" x2="12" y2="7"/></svg>';

  function container(item) { return item.parentElement; }

  function activate(item) {
    if (item.classList.contains('disabled')) return;
    var group = container(item);
    group.querySelectorAll(':scope > .boe-line-tab').forEach(function (sibling) {
      sibling.classList.remove('boe-tab-active');
    });
    item.classList.add('boe-tab-active');
  }

  function closeTab(item) {
    var group = container(item);
    var wasActive = item.classList.contains('boe-tab-active');
    item.remove();
    if (wasActive) {
      var next = group.querySelector(':scope > .boe-line-tab:not(.disabled)');
      if (next) next.classList.add('boe-tab-active');
    }
  }

  function decorate(item) {
    if (item.hasAttribute('data-icon') && !item.querySelector('.tab-icon')) {
      item.insertAdjacentHTML('afterbegin', ICON_DOC);
    }
    if (item.hasAttribute('data-closable') && !item.classList.contains('disabled') && !item.querySelector('.tab-close')) {
      var close = document.createElement('span');
      close.className = 'tab-close';
      close.innerHTML = CLOSE_SVG;
      close.title = '关闭';
      close.setAttribute('aria-hidden', 'true');
      item.appendChild(close);
      close.addEventListener('click', function (event) {
        event.stopPropagation();
        closeTab(item);
      });
    }
    if (!item.classList.contains('disabled')) {
      item.addEventListener('click', function () { activate(item); });
    }
  }

  function createTab(label, closable) {
    var item = document.createElement('div');
    item.className = 'boe-line-tab';
    item.textContent = label;
    if (closable) item.setAttribute('data-closable', '1');
    decorate(item);
    return item;
  }

  function install(root) {
    if (!root || installedRoots.has(root)) return;
    installedRoots.add(root);

    root.querySelectorAll('.boe-tabs-line, .boe-tabs-card-bar, .boe-tabs-vertical-nav').forEach(function (group) {
      group.querySelectorAll(':scope > .boe-line-tab').forEach(decorate);
    });

    root.querySelectorAll('.boe-tabs-add').forEach(function (button) {
      button.innerHTML = PLUS_SVG;
      button.addEventListener('click', function () {
        var targetId = button.getAttribute('data-add-target');
        var group = Array.from(root.querySelectorAll('[id]')).find(function (element) {
          return element.id === targetId;
        });
        if (!group) return;
        newTabCount += 1;
        var tab = createTab('新标签' + newTabCount, true);
        group.appendChild(tab);
        activate(tab);
        tab.scrollIntoView({ behavior: 'smooth', inline: 'end', block: 'nearest' });
      });
    });
  }

  window.BOETabsPreview = { install: install };
}());

export const tabs=window.BOETabsPreview;
