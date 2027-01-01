const buttonVariants = Object.freeze({
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  default: 'btn-default',
  dashed: 'btn-dashed',
  text: 'btn-text',
  success: 'btn-success',
  danger: 'btn-danger',
});
const buttonSizes = Object.freeze({
  sm: 'btn-sm',
  md: 'btn-md',
  medium: 'btn-medium',
  lg: 'btn-lg',
});
function getButtonAttributes({
  variant = 'primary',
  size = 'md',
  type = 'button',
  block = false,
  disabled = false,
  loading = false,
  className = '',
} = {}) {
  const resolvedVariant = Object.hasOwn(buttonVariants, variant) ? variant : 'primary';
  const resolvedSize = Object.hasOwn(buttonSizes, size) ? size : 'md';
  const unavailable = Boolean(disabled || loading);

  return {
    type: type === 'submit' || type === 'reset' ? type : 'button',
    className: [
      'btn', buttonVariants[resolvedVariant], buttonSizes[resolvedSize], className,
      block && 'btn-block', disabled && !loading && 'disabled', loading && 'loading',
    ].filter(Boolean).join(' '),
    disabled: unavailable,
    'aria-disabled': String(unavailable),
    'aria-busy': String(Boolean(loading)),
    'data-boe-variant': resolvedVariant,
    'data-boe-size': resolvedSize,
    'data-boe-block': String(Boolean(block)),
  };
}

(function () {
  'use strict';

  var registry = {
    button: {
      element: 'button',
      baseClass: 'btn',
      variants: { ...buttonVariants },
      sizes: { ...buttonSizes },
      defaultVariant: 'primary',
      defaultSize: 'md'
    },
    'icon-button': {
      element: 'button',
      baseClass: 'btn btn-icon-circle',
      variants: {
        default: '',
        primary: 'btn-icon-primary'
      },
      sizes: {
        sm: 'btn-sm',
        md: 'btn-md',
        lg: 'btn-lg'
      },
      defaultVariant: 'default',
      defaultSize: 'md'
    },
    'floating-button': {
      element: 'button',
      baseClass: 'btn-float',
      variants: {},
      sizes: {},
      defaultVariant: null,
      defaultSize: null
    },
    'split-button': {
      element: 'div',
      baseClass: 'btn-split',
      variants: {},
      sizes: {},
      defaultVariant: null,
      defaultSize: null
    }
  };

  var componentSelector = '[data-boe-component]';
  var originalHtmlKey = 'boeButtonOriginalHtml';
  var originalDisabledKey = 'boeButtonOriginalDisabled';
  var splitInstalledKey = 'boeButtonSplitInstalled';

  function definition(root) {
    return registry[root && root.getAttribute('data-boe-component')];
  }

  function isRegistered(root) {
    return Boolean(root && root.matches && definition(root));
  }

  function isButtonComponent(root) {
    var def = definition(root);
    return Boolean(def && def.element === 'button' && root.tagName === 'BUTTON');
  }

  function isSplitButton(root) {
    return Boolean(root && root.getAttribute('data-boe-component') === 'split-button');
  }

  function booleanValue(value, fallback) {
    if (value === null || value === undefined) return fallback;
    if (value === '' || value === 'true' || value === '1') return true;
    if (value === 'false' || value === '0') return false;
    return fallback;
  }

  function hasClass(root, className) {
    return className && root.classList.contains(className);
  }

  function readMappedValue(root, attribute, classes, fallback) {
    var explicit = root.getAttribute(attribute);
    if (explicit && Object.prototype.hasOwnProperty.call(classes, explicit)) return explicit;
    var matched = Object.keys(classes).find(function (value) { return hasClass(root, classes[value]); });
    return matched || fallback;
  }

  function replaceMappedClass(root, classes, value) {
    Object.keys(classes).forEach(function (key) {
      var className = classes[key];
      if (className) root.classList.remove(className);
    });
    if (classes[value]) root.classList.add(classes[value]);
  }

  function syncAttribute(root, name, value) {
    if (value === null || value === undefined) root.removeAttribute(name);
    else root.setAttribute(name, value);
  }

  function syncBaseClasses(root, def, kind) {
    def.baseClass.split(' ').forEach(function (className) {
      if (className) root.classList.add(className);
    });

    if (kind === 'floating-button') return;

    var variant = readMappedValue(root, 'data-boe-variant', def.variants, def.defaultVariant);
    if (variant) {
      replaceMappedClass(root, def.variants, variant);
      syncAttribute(root, 'data-boe-variant', variant);
    }

    var size = readMappedValue(root, 'data-boe-size', def.sizes, def.defaultSize);
    if (size) {
      replaceMappedClass(root, def.sizes, size);
      syncAttribute(root, 'data-boe-size', size);
    }

    if (kind === 'button') {
      var block = booleanValue(root.getAttribute('data-boe-block'), hasClass(root, 'btn-block'));
      root.classList.toggle('btn-block', block);
      syncAttribute(root, 'data-boe-block', String(block));
    }
  }

  function isLoading(root) {
    return root.getAttribute('data-boe-loading') === 'true'
      || root.getAttribute('aria-busy') === 'true'
      || root.classList.contains('loading');
  }

  function isDisabled(root) {
    return Boolean(root.disabled)
      || root.getAttribute('aria-disabled') === 'true'
      || root.classList.contains('disabled');
  }

  function spinnerClass(root) {
    var solid = root.classList.contains('btn-primary')
      || root.classList.contains('btn-success')
      || root.classList.contains('btn-danger')
      || root.classList.contains('btn-icon-primary');
    return solid ? 'spinner' : 'spinner spinner-blue';
  }

  function loadingLabel(root) {
    return root.getAttribute('data-boe-loading-label') || '加载中';
  }

  function setLoadingContent(root, loading) {
    if (loading) {
      if (root.dataset[originalHtmlKey] === undefined) root.dataset[originalHtmlKey] = root.innerHTML;
      if (!root.hasAttribute('aria-label') && root.textContent.trim()) {
        root.setAttribute('aria-label', root.textContent.trim());
      }
      root.innerHTML = '<span class="' + spinnerClass(root) + '" aria-hidden="true"></span>'
        + '<span class="boe-button-loading-label">' + loadingLabel(root) + '</span>';
      return;
    }
    if (root.dataset[originalHtmlKey] !== undefined) {
      root.innerHTML = root.dataset[originalHtmlKey];
      delete root.dataset[originalHtmlKey];
    }
  }

  function syncState(root) {
    if (!isButtonComponent(root)) return root;
    if (!root.getAttribute('type')) root.setAttribute('type', 'button');

    var explicitDisabled = root.getAttribute('data-boe-disabled');
    if (explicitDisabled !== null) root.disabled = booleanValue(explicitDisabled, root.disabled);
    if (explicitDisabled === null && root.classList.contains('disabled')) root.disabled = true;

    var loading = isLoading(root);
    root.classList.toggle('loading', loading);
    root.setAttribute('aria-busy', String(loading));
    if (loading) {
      if (root.dataset[originalDisabledKey] === undefined) root.dataset[originalDisabledKey] = String(root.disabled);
      root.disabled = true;
      setLoadingContent(root, true);
    } else {
      if (root.dataset[originalDisabledKey] !== undefined) {
        root.disabled = root.dataset[originalDisabledKey] === 'true';
        delete root.dataset[originalDisabledKey];
      }
      setLoadingContent(root, false);
    }
    root.classList.toggle('disabled', Boolean(root.disabled));
    root.setAttribute('aria-disabled', String(Boolean(root.disabled)));
    return root;
  }

  function syncButton(root) {
    var kind = root.getAttribute('data-boe-component');
    var def = registry[kind];
    if (!isButtonComponent(root)) return root;
    syncBaseClasses(root, def, kind);
    if ((kind === 'icon-button' || kind === 'floating-button')
      && !root.getAttribute('aria-label')
      && !root.getAttribute('title')) {
      root.setAttribute('data-boe-a11y-warning', 'missing-aria-label');
    } else {
      root.removeAttribute('data-boe-a11y-warning');
    }
    return syncState(root);
  }

  function splitParts(root) {
    return {
      main: root.querySelector('[data-boe-split-main], .btn-split-main'),
      trigger: root.querySelector('[data-boe-split-trigger], .btn-split-arrow'),
      menu: root.querySelector('[data-boe-split-menu]')
    };
  }

  function setSplitOpen(root, open) {
    var parts = splitParts(root);
    var nextOpen = Boolean(open);
    root.classList.toggle('is-open', nextOpen);
    if (parts.trigger) parts.trigger.setAttribute('aria-expanded', String(nextOpen));
    if (parts.menu) parts.menu.hidden = !nextOpen;
    root.dispatchEvent(new CustomEvent('boe-button-split-toggle', {
      bubbles: true,
      detail: { open: nextOpen }
    }));
    return root;
  }

  function syncSplitButton(root) {
    if (!isSplitButton(root)) return root;
    root.classList.add('btn-split');
    if (!root.getAttribute('role')) root.setAttribute('role', 'group');
    var parts = splitParts(root);
    [parts.main, parts.trigger].forEach(function (button) {
      if (button && button.tagName === 'BUTTON' && !button.getAttribute('type')) button.setAttribute('type', 'button');
    });
    if (parts.trigger) {
      parts.trigger.setAttribute('aria-haspopup', 'menu');
      if (parts.menu && parts.menu.id) parts.trigger.setAttribute('aria-controls', parts.menu.id);
      if (!parts.trigger.hasAttribute('aria-expanded')) parts.trigger.setAttribute('aria-expanded', 'false');
      if (!root[splitInstalledKey]) {
        parts.trigger.addEventListener('click', function (event) {
          event.preventDefault();
          setSplitOpen(root, !root.classList.contains('is-open'));
        });
      }
    }
    root[splitInstalledKey] = true;
    if (parts.menu) parts.menu.hidden = !root.classList.contains('is-open');
    return root;
  }

  function sync(root) {
    if (!isRegistered(root)) return root;
    if (isSplitButton(root)) return syncSplitButton(root);
    return syncButton(root);
  }

  function install(root) {
    if (!isRegistered(root) || root._boeButtonInstalled) return root;
    root._boeButtonInstalled = true;
    sync(root);
    if (isButtonComponent(root)) {
      root.addEventListener('click', function (event) {
        if (isLoading(root) || root.disabled || root.classList.contains('disabled')) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }, true);
    }
    return root;
  }

  function installAll(scope) {
    var container = scope && scope.querySelectorAll ? scope : document;
    container.querySelectorAll(componentSelector).forEach(function (root) {
      if (isRegistered(root)) install(root);
    });
  }

  function setLoading(root, loading) {
    if (!isButtonComponent(root)) return root;
    root.setAttribute('data-boe-loading', String(Boolean(loading)));
    if (!loading) root.classList.remove('loading');
    return sync(root);
  }

  function setDisabled(root, disabled) {
    if (!isButtonComponent(root)) return root;
    var nextDisabled = Boolean(disabled);
    root.setAttribute('data-boe-disabled', String(nextDisabled));
    root.disabled = nextDisabled;
    root.classList.toggle('disabled', nextDisabled);
    return sync(root);
  }

  function setVariant(root, variant) {
    if (!isButtonComponent(root)) return root;
    root.setAttribute('data-boe-variant', variant);
    return sync(root);
  }

  function setSize(root, size) {
    if (!isButtonComponent(root)) return root;
    root.setAttribute('data-boe-size', size);
    return sync(root);
  }

  window.BOEButton = {
    registry: registry,
    install: install,
    installAll: installAll,
    sync: sync,
    setLoading: setLoading,
    setDisabled: setDisabled,
    setVariant: setVariant,
    setSize: setSize,
    setSplitOpen: setSplitOpen
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { installAll(document); });
  else installAll(document);
}());

export const button = window.BOEButton;
