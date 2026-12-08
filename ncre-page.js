/* 苏伊温德日历 · WPS备考全屏挂载模块 */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let loaded = false;

  function syncBodyScroll() {
    const anyOpen =
      $('ncrePage')?.classList.contains('matrix-open') ||
      $('matrixPage')?.classList.contains('matrix-open') ||
      $('baziPage')?.classList.contains('bazi-open') ||
      $('xlrPage')?.classList.contains('xlr-open');
    document.body.style.overflow = anyOpen ? 'hidden' : '';
  }

  function ensureLoaded() {
    if (loaded) return;
    const frame = $('ncreFrame');
    if (!frame) return;
    frame.src = './ncre2/index.html?embed=1&v=433';
    loaded = true;
  }

  function openNcre() {
    const page = $('ncrePage');
    if (!page) return;
    ensureLoaded();
    page.classList.add('matrix-open');
    page.setAttribute('aria-hidden', 'false');
    syncBodyScroll();
  }

  function closeNcre() {
    const page = $('ncrePage');
    if (!page) return;
    page.classList.remove('matrix-open');
    page.setAttribute('aria-hidden', 'true');
    syncBodyScroll();
    if (location.hash === '#ncre' || location.hash === '#wps') {
      history.replaceState(null, '', location.pathname + location.search);
    }
    $('ncreBtn')?.focus();
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('ncreBtn')?.addEventListener('click', openNcre);
    $('ncreClose')?.addEventListener('click', closeNcre);
    $('ncreNewTabBtn')?.addEventListener('click', () => {
      window.open('./ncre2/index.html', '_blank', 'noopener');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('ncrePage')?.classList.contains('matrix-open')) {
        closeNcre();
      }
    });

    if (location.hash === '#ncre' || location.hash === '#wps') {
      openNcre();
    }
  });
})();
