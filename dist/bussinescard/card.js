/* Keep the existing card and viewport fit. PNG is a real browser screenshot
 * generated from the same page at a mobile viewport, not a reconstructed drawing. */
(() => {
  'use strict';
  const shell = document.querySelector('.card-shell');
  const card = document.querySelector('.business-card');
  const toolbar = document.querySelector('.card-toolbar');
  const button = document.getElementById('download-card');
  const status = document.getElementById('card-status');
  const picture = document.getElementById('save-picture');
  if (!shell || !card || !toolbar || !button || !status) return;
  let layoutFrame = 0;
  function fitCard() {
    const viewport = window.visualViewport;
    // Do not fight user pinch-zoom. The document remains scrollable if required.
    if (viewport && Math.abs(viewport.scale - 1) > 0.02) return;
    const bodyStyle = getComputedStyle(document.body);
    const paddingX = parseFloat(bodyStyle.paddingLeft) + parseFloat(bodyStyle.paddingRight);
    const paddingY = parseFloat(bodyStyle.paddingTop) + parseFloat(bodyStyle.paddingBottom);
    const width = Math.max(1, Math.min(440, Math.floor(document.documentElement.clientWidth - paddingX)));
    shell.style.setProperty('--natural-width', width + 'px');
    shell.classList.add('fit-ready');
    const height = card.offsetHeight;
    if (!height) return;
    const gap = parseFloat(getComputedStyle(shell).rowGap) || 0;
    const available = Math.max(0, Math.floor(viewport?.height || window.innerHeight) - paddingY - toolbar.offsetHeight - gap - 2);
    // Extremely short screens and landscape preserve legibility rather than
    // compressing the text indefinitely. Normal phone screens fit without scroll.
    const fit = Math.max(0.74, Math.min(1, available / height));
    shell.style.setProperty('--fit-scale', String(fit));
    shell.style.setProperty('--fit-width', (width * fit) + 'px');
    shell.style.setProperty('--fit-height', (height * fit) + 'px');
  }
  function scheduleFit() {
    if (layoutFrame) cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(() => { layoutFrame = 0; fitCard(); });
  }
  window.addEventListener('resize', scheduleFit, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleFit, { passive: true });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(scheduleFit);
    observer.observe(card);
    observer.observe(toolbar);
  }
  document.fonts?.ready.then(scheduleFit);
  window.addEventListener('load', scheduleFit, { once: true });
  scheduleFit();


  // iOS can offer Save Image in its native share sheet when given a PNG File.
  // Fetch before the tap so navigator.share is called during user activation.
  // If unavailable/not ready, the normal anchor opens the actual PNG (not a download),
  // where Safari/Chrome can save it with a long press.
  if (picture && typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' && typeof File === 'function') {
    let preparedFile = null;
    let sharing = false;
    fetch(picture.href, { credentials: 'same-origin', cache: 'default' })
      .then(response => {
        if (!response.ok) throw new Error('Picture unavailable');
        return response.blob();
      })
      .then(blob => {
        if (blob.type !== 'image/png' || !blob.size) throw new Error('Invalid PNG');
        const file = new File([blob], 'BoostMind-Bishoy-Samuel.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) preparedFile = file;
      })
      .catch(() => { /* The real PNG link is always available as a fallback. */ });

    picture.addEventListener('click', event => {
      if (sharing) { event.preventDefault(); return; }
      if (!preparedFile) return;
      event.preventDefault();
      sharing = true;
      const fallback = error => {
        sharing = false;
        if (error?.name === 'AbortError') return;
        // Native share denied or failed: open the actual image, without download.
        window.location.assign(picture.href);
      };
      try {
        navigator.share({ files: [preparedFile] })
          .then(() => { sharing = false; }, fallback);
      } catch (error) { fallback(error); }
    });
  }
  // The second link remains a direct same-origin file download on every device.
})();
