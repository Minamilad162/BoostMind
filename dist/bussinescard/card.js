/* Standalone business-card UI. PNG rendering stays on the user's device. */
(() => {
  'use strict';
  const shell = document.querySelector('.card-shell');
  const card = document.querySelector('.business-card');
  const toolbar = document.querySelector('.card-toolbar');
  const button = document.getElementById('download-card');
  const label = document.getElementById('download-label');
  const save = document.getElementById('save-card');
  const status = document.getElementById('card-status');
  if (!shell || !card || !toolbar || !button || !label || !save || !status) return;

  let layoutFrame = 0;
  let libraryPromise;
  let imageUrl;
  let statusTimer;
  const fileName = 'BoostMind-Bishoy-Samuel.png';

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

  function message(text) {
    clearTimeout(statusTimer);
    status.textContent = text;
    if (text) statusTimer = setTimeout(() => { status.textContent = ''; }, 5500);
  }
  function loadRenderer() {
    if (typeof window.html2canvas === 'function') return Promise.resolve(window.html2canvas);
    if (!libraryPromise) {
      libraryPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = '/bussinescard/vendor/html2canvas-1.4.1.min.js';
        script.async = true;
        script.onload = () => typeof window.html2canvas === 'function'
          ? resolve(window.html2canvas) : reject(new Error('Image renderer unavailable'));
        script.onerror = () => reject(new Error('Could not load image renderer'));
        document.head.appendChild(script);
      }).catch(error => { libraryPromise = undefined; throw error; });
    }
    return libraryPromise;
  }
  async function waitForAssets() {
    if (document.fonts) await document.fonts.ready;
    await Promise.all(Array.from(card.querySelectorAll('img'), async img => {
      if (typeof img.decode === 'function') await img.decode();
      else if (!img.complete) await new Promise((resolve, reject) => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', reject, { once: true });
      });
      if (!img.naturalWidth) throw new Error('Brand image unavailable');
    }));
  }
  async function createImage() {
    const render = await loadRenderer();
    await waitForAssets();
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const canvas = await render(card, {
      scale: 3,
      width,
      height,
      backgroundColor: null,
      logging: false,
      imageTimeout: 15000,
      useCORS: false,
      onclone(clonedDocument) {
        const clone = clonedDocument.querySelector('.card-shell');
        clone.style.setProperty('--export-width', width + 'px');
        clone.classList.add('exporting');
      }
    });
    if (!canvas.width || !canvas.height) throw new Error('Empty image');
    return new Promise((resolve, reject) => canvas.toBlob(blob => {
      if (blob && blob.size) resolve(blob);
      else reject(new Error('PNG conversion failed'));
    }, 'image/png'));
  }
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    button.disabled = true;
    label.textContent = 'Preparing…';
    try {
      const blob = await createImage();
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageUrl = URL.createObjectURL(blob);
      save.href = imageUrl;
      save.download = fileName;
      save.hidden = false;
      save.click();
      message('Image ready. Tap Save PNG if the download did not start.');
    } catch (error) {
      console.error('[Boost Mind card export]', error);
      message('Could not prepare the image. Please try again.');
    } finally {
      button.disabled = false;
      label.textContent = 'Download card';
      scheduleFit();
    }
  });
  window.addEventListener('pagehide', event => {
    if (!event.persisted && imageUrl) URL.revokeObjectURL(imageUrl);
  });
})();
