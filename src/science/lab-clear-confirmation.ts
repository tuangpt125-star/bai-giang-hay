type ClearConfirmation = {
  trigger: HTMLButtonElement;
  panel: HTMLElement;
  keep: HTMLElement;
  erase: HTMLElement;
  projection?: HTMLDialogElement | null;
  onErase: () => void;
};

export function connectLabClear({ trigger, panel, keep, erase, projection, onErase }: ClearConfirmation) {
  function openConfirmation(open: boolean) {
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
  }
  function cancel() {
    openConfirmation(false);
    trigger.focus({ preventScroll: true });
  }
  trigger.addEventListener('click', () => {
    if (trigger.disabled) return;
    if (!panel.hidden) return cancel();
    openConfirmation(true);
    keep.focus();
  });
  keep.addEventListener('click', cancel);
  erase.addEventListener('click', () => {
    if (panel.hidden) return;
    openConfirmation(false);
    onErase();
  });
  panel.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    cancel();
  });
  if (projection) {
    new MutationObserver(() => {
      if (!projection.open || projection.dataset.view !== 'notebook') openConfirmation(false);
    }).observe(projection, { attributes: true, attributeFilter: ['open', 'data-view'] });
  }
}
