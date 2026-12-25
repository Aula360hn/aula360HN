/* ============================================================================
 * Aula 360 HN — Capa de Compatibilidad Aislada para iOS (iPhone / iPad)
 * ----------------------------------------------------------------------------
 * Se ejecuta EXCLUSIVAMENTE en iPhone / iPad / iPod Touch.
 * En Android, Windows, macOS desktop y Linux sale de inmediato sin hacer nada.
 * ============================================================================ */
(function () {
  'use strict';

  var ua = navigator.userAgent || '';
  var isIOS = /iP(hone|ad|od)/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (!isIOS) return;

  var root = document.documentElement;
  root.classList.add('a360-ios');

  var isStandalone = (window.navigator.standalone === true) ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  if (isStandalone) {
    root.classList.add('a360-ios-standalone');
  }

  // 1. Altura dinámica real vinculada a visualViewport (corrige barra de Safari y teclado)
  function syncViewportHeight() {
    var h = (window.visualViewport && window.visualViewport.height) || window.innerHeight || 0;
    if (h > 0) {
      root.style.setProperty('--a360-vh', (h * 0.01) + 'px');
    }
  }
  syncViewportHeight();
  window.addEventListener('resize', syncViewportHeight, { passive: true });
  window.addEventListener('orientationchange', function () {
    setTimeout(syncViewportHeight, 120);
    setTimeout(syncViewportHeight, 350);
  }, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewportHeight, { passive: true });
  }

  // 2. Evitar desplazamiento fantasma al cerrar el teclado virtual en iOS
  document.addEventListener('focusout', function (ev) {
    var tag = ev && ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      setTimeout(function () {
        if (window.scrollY > 0) {
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        }
        syncViewportHeight();
      }, 80);
    }
  }, true);

  // 3. Guía discreta para instalar Aula 360 HN en pantalla de inicio (solo Safari iOS no instalada)
  var isSafariIOS = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  var DISMISS_KEY = 'a360_ios_install_dismissed_at';
  var DISMISS_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 días

  function shouldShowInstallBanner() {
    if (isStandalone || !isSafariIOS) return false;
    try {
      var ts = parseInt(localStorage.getItem(DISMISS_KEY) || '0', 10);
      if (ts && (Date.now() - ts) < DISMISS_TTL_MS) return false;
    } catch (_) {}
    return true;
  }

  function showInstallBanner() {
    if (!shouldShowInstallBanner()) return;
    if (document.getElementById('a360-ios-install-banner')) return;

    var el = document.createElement('div');
    el.id = 'a360-ios-install-banner';
    el.className = 'a360-ios-install-banner';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Instalar Aula 360 HN en iPhone');
    el.innerHTML =
      '<div class="a360-ios-install-ico">' +
        '<img src="apple-touch-icon.png" alt="Aula 360 HN" />' +
      '</div>' +
      '<div class="a360-ios-install-text">' +
        '<strong>Instala Aula 360 en tu iPhone</strong>' +
        'Toca <span class="a360-ios-install-share" aria-label="Compartir">' +
          '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>' +
          '</svg>' +
        '</span> Compartir y elige <b>Agregar a pantalla de inicio</b>.' +
      '</div>' +
      '<button type="button" class="a360-ios-install-close" aria-label="Cerrar aviso" title="Cerrar">&times;</button>';

    var closeBtn = el.querySelector('.a360-ios-install-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (_) {}
        el.remove();
      });
    }
    document.body.appendChild(el);
  }

  function scheduleInstallBanner() {
    if (!shouldShowInstallBanner()) return;
    setTimeout(showInstallBanner, 3200);
  }

  window.addEventListener('a360:ready', scheduleInstallBanner, { once: true });
  // Respaldo si a360:ready ya se disparó antes de cargar este script
  if (document.readyState === 'complete') {
    setTimeout(showInstallBanner, 4500);
  }
})();
