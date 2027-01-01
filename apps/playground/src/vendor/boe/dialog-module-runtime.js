export function installDialog(root, onClose, initialTrigger) {
  const layer = root?.querySelector('[data-dialog-layer]');
  const status = root?.querySelector('[data-dialog-status]');
  if (!root || !layer) return () => {};

  let lastTrigger = null;
  let active = null;
  const announce = (message) => { if (status) status.textContent = message; };
  const closeDialog = (message) => {
    if (!active) return;
    active.hidden = true;
    layer.hidden = true;
    layer.setAttribute('aria-hidden', 'true');
    lastTrigger?.focus();
    announce(message || '对话框已关闭。');
    active = null;
    onClose?.();
  };
  const openDialog = (name, trigger) => {
    const dialog = [...layer.querySelectorAll('[data-dialog]')].find((item) => item.getAttribute('data-dialog') === name);
    if (!dialog) return;
    active = dialog;
    lastTrigger = trigger;
    layer.hidden = false;
    layer.setAttribute('aria-hidden', 'false');
    layer.querySelectorAll('[data-dialog]').forEach((item) => { item.hidden = item !== dialog; });
    (dialog.querySelector('[data-dialog-confirm], [data-dialog-close]') || dialog).focus();
    announce('对话框已打开。');
  };
  const onClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const trigger = target?.closest('[data-dialog-open]');
    if (trigger && root.contains(trigger)) {
      openDialog(trigger.getAttribute('data-dialog-open'), trigger);
      return;
    }
    if (target?.closest('[data-dialog-close], [data-dialog-cancel]')) {
      closeDialog('对话框已取消。');
      return;
    }
    if (target?.closest('[data-dialog-confirm]')) {
      closeDialog('已确认操作。');
      return;
    }
    if (event.target === layer) closeDialog('已点击遮罩关闭对话框。');
  };
  const onKeydown = (event) => {
    if (!active) return;
    if (event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault();
      closeDialog('已按 Escape 关闭对话框。');
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = [...active.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter((item) => !item.hidden && item.getClientRects().length);
    if (!controls.length) {
      event.preventDefault();
      active.focus();
      return;
    }
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || !active.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if(initialTrigger) openDialog('form',initialTrigger);
  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeydown);
  return () => {
    root.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKeydown);
  };
}

