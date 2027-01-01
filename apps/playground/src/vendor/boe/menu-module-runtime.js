  function findSubmenu(group) {
    if (!group) return null;
    return Array.from(group.children).find(function (child) {
      return child.classList && child.classList.contains('menu-sub');
    }) || group.querySelector('.menu-sub');
  }

export function syncSubmenuAccessibility(menu, group) {
    var submenu = findSubmenu(group);
    if (!menu || !group || !submenu) return;

    var toggle = group.querySelector(':scope > .menu-item') || group.querySelector('[data-menu-toggle]');
    var visible = submenu.classList.contains('is-open') && !menu.classList.contains('is-collapsed');
    if (!visible && submenu.contains(document.activeElement) && toggle) toggle.focus();

    submenu.inert = !visible;
    submenu.toggleAttribute('inert', !visible);
    submenu.setAttribute('aria-hidden', String(!visible));
    submenu.querySelectorAll('.menu-sub-item').forEach(function (item) {
      if (item.hasAttribute('tabindex') || item.getAttribute('role') === 'button') {
        item.setAttribute('tabindex', visible ? '0' : '-1');
      }
    });
    if (toggle) toggle.setAttribute('aria-expanded', String(visible));
  }

