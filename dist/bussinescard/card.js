/* Keep the existing card and viewport fit. PNG is a real browser screenshot
 * generated from the same page at a mobile viewport, not a reconstructed drawing. */
(() => {
  'use strict';
  const shell = document.querySelector('.card-shell');
  const card = document.querySelector('.business-card');
  const toolbar = document.querySelector('.card-toolbar');
  const button = document.getElementById('download-card');
  const status = document.getElementById('card-status');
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


  // Native same-origin download works without a screenshot library or an async
  // canvas conversion. The generated PNG excludes the download toolbar.
})();
