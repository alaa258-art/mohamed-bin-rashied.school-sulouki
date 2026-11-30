/* ============================================================
   Ø³Ù„ÙˆÙƒÙŠ â€” Service Worker
   ÙŠØ®Ø²Ù‘Ù† Ù‡ÙŠÙƒÙ„ Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ ÙÙ‚Ø· (HTML/CSS/JS/Ø§Ù„Ø£ÙŠÙ‚ÙˆÙ†Ø§Øª) Ù„ÙŠØ¹Ù…Ù„ Ø¨Ø³Ø±Ø¹Ø©
   ÙˆÙŠÙØªØ­ Ø¨Ø¯ÙˆÙ† Ø¥Ù†ØªØ±Ù†Øª. Ø·Ù„Ø¨Ø§Øª Supabase ÙˆØ§Ù„Ø®Ø·ÙˆØ· ØªÙ…Ø±Ù‘ Ù„Ù„Ø´Ø¨ÙƒØ© Ø¯Ø§Ø¦Ù…Ø§Ù‹.
   ============================================================ */
'use strict';

const CACHE_NAME = 'sulouki-shell-v8';
const SHELL = [
  './',
  './index.html',
  './css/styles.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png?v=8',
  './js/data-real.js',
  './js/i18n.js',
  './js/regulations.js',
  './js/core.js',
  './js/cloud-config.js',
  './js/cloud.js',
  './js/views-staff.js',
  './js/views-extra.js',
  './js/modals.js',
  './js/app.js',
  './js/pwa.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      // ÙƒÙ„ Ù…Ù„Ù Ø¹Ù„Ù‰ Ø­Ø¯Ø© Ø­ØªÙ‰ Ù„Ø§ ÙŠÙØ´Ù„ Ø§Ù„ØªØ«Ø¨ÙŠØª Ø¨Ø³Ø¨Ø¨ Ù…Ù„Ù ÙˆØ§Ø­Ø¯
      return Promise.all(SHELL.map(function (url) {
        return cache.add(url).catch(function () { /* ØªØ¬Ø§Ù‡Ù„ Ø§Ù„Ù…ÙÙ‚ÙˆØ¯ */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function putInCache(request, response) {
  if (!response || response.status !== 200 || response.type === 'opaque') return;
  const copy = response.clone();
  caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
}

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (e) { return; }

  // Ù„Ø§ Ù†ØªØ¯Ø®Ù‘Ù„ ÙÙŠ Supabase Ø£Ùˆ Ø§Ù„Ø®Ø·ÙˆØ· Ø£Ùˆ Ø£ÙŠ Ù†Ø·Ø§Ù‚ Ø®Ø§Ø±Ø¬ÙŠ
  if (url.origin !== self.location.origin) return;

  // ÙØªØ­ Ø§Ù„ØµÙØ­Ø©: Ø§Ù„Ø´Ø¨ÙƒØ© Ø£ÙˆÙ„Ø§Ù‹ Ø«Ù… Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ù…Ø®Ø²Ù‘Ù†Ø© Ø¹Ù†Ø¯ Ø§Ù†Ù‚Ø·Ø§Ø¹ Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (response) {
        putInCache(request, response);
        return response;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) {
          return hit || caches.match('./');
        });
      })
    );
    return;
  }

  // Ø¨Ù‚ÙŠØ© Ø§Ù„Ù…Ù„ÙØ§Øª: Ø§Ù„Ù…Ø®Ø²Ù‘Ù† ÙÙˆØ±Ø§Ù‹ Ù…Ø¹ ØªØ­Ø¯ÙŠØ« ÙÙŠ Ø§Ù„Ø®Ù„ÙÙŠØ©
  event.respondWith(
    caches.match(request).then(function (hit) {
      const network = fetch(request).then(function (response) {
        putInCache(request, response);
        return response;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
