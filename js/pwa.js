/* ============================================================
   سلوكي — تسجيل Service Worker (تحويل التطبيق إلى PWA)
   ============================================================ */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js', { scope: './' }).then(function (reg) {
      reg.addEventListener('updatefound', function () {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', function () {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            try {
              window.S && window.S.toast && window.S.toast('تم تنزيل تحديث التطبيق — أعد فتحه لتفعيله', 'info');
            } catch (e) { /* تجاهل */ }
          }
        });
      });
    }).catch(function () { /* المتصفح لا يدعم أو الملف غير متاح */ });
  });
})();
