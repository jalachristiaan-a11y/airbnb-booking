export function installExternalLinkConfirmation(root: HTMLElement) {
  const overlay = document.createElement('div');
  overlay.className = 'external-confirm-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <section class="external-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="external-confirm-title" aria-describedby="external-confirm-copy">
      <div class="external-confirm-icon" aria-hidden="true">↗</div>
      <p class="external-confirm-kicker">Leaving this website</p>
      <h2 id="external-confirm-title">You’re opening an external application</h2>
      <p id="external-confirm-copy">You are about to leave Bohol Royal Palm and open another website or application. Any activity there is governed by that service.</p>
      <div class="external-confirm-actions">
        <button type="button" class="external-stay">Stay on this website</button>
        <button type="button" class="external-continue">Continue</button>
      </div>
    </section>`;
  document.body.append(overlay);
  let pendingUrl = '';
  let pendingLabel = '';
  const close = () => { overlay.hidden = true; pendingUrl = ''; pendingLabel = ''; };
  overlay.querySelector('.external-stay')?.addEventListener('click', close);
  overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });
  overlay.querySelector('.external-continue')?.addEventListener('click', () => {
    if (pendingUrl) window.open(pendingUrl, '_blank', 'noopener,noreferrer');
    close();
  });
  const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !overlay.hidden) close(); };
  document.addEventListener('keydown', onKey);
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target as Element | null;
    const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor || !root.contains(anchor)) return;
    const url = new URL(anchor.href, window.location.href);
    if (!/^https?:$/.test(url.protocol) || url.origin === window.location.origin) return;
    const isFacebookProfile = url.hostname === 'www.facebook.com' && /^\/cskilen1998\/?$/.test(url.pathname);
    const isMessengerConversation = url.hostname === 'www.facebook.com' && /^\/messages\/e2ee\/t\/\d+\/?$/.test(url.pathname);
    if (isFacebookProfile || isMessengerConversation) return;
    event.preventDefault();
    pendingUrl = url.href;
    pendingLabel = url.hostname;
    const title = overlay.querySelector<HTMLElement>('#external-confirm-title');
    const copy = overlay.querySelector<HTMLElement>('#external-confirm-copy');
    const button = overlay.querySelector<HTMLButtonElement>('.external-continue');
    if (title) title.textContent = /facebook\.com|m\.me/.test(url.hostname) ? 'You’re opening Facebook or Messenger' : 'You’re opening an external website';
    if (copy) copy.textContent = `You are about to leave Bohol Royal Palm and continue to ${pendingLabel}. You can return to this website at any time.`;
    if (button) button.textContent = /facebook\.com|m\.me/.test(url.hostname) ? 'Continue to Facebook' : 'Continue';
    overlay.hidden = false;
    overlay.querySelector<HTMLButtonElement>('.external-stay')?.focus();
  };
  root.addEventListener('click', onClick);
  return () => { root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); overlay.remove(); };
}
