/*
This file is part of Shopping App
Copyright (C) 2025 Rikard Svenningsen

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.
*/
// Version in the manifest.json
let CACHE_NAME; // Bliver sat dynamisk i install eventet

const urlsToCache = [
'/ItemsAppMultiLang/',
'/ItemsAppMultiLang/about_da.html',
'/ItemsAppMultiLang/about_de.html',
'/ItemsAppMultiLang/about_en.html',
'/ItemsAppMultiLang/about_es.html',
'/ItemsAppMultiLang/about_fi.html',
'/ItemsAppMultiLang/about_fr.html',
'/ItemsAppMultiLang/about_no.html',
'/ItemsAppMultiLang/about_sv.html',
'/ItemsAppMultiLang/categories.html',
'/ItemsAppMultiLang/cat_script.js',
'/ItemsAppMultiLang/cat_style.css',
'/ItemsAppMultiLang/helpadm_da.html',
'/ItemsAppMultiLang/helpadm_de.html',
'/ItemsAppMultiLang/helpadm_en.html',
'/ItemsAppMultiLang/helpadm_es.html',
'/ItemsAppMultiLang/helpadm_fi.html',
'/ItemsAppMultiLang/helpadm_fr.html',
'/ItemsAppMultiLang/helpadm_no.html',
'/ItemsAppMultiLang/helpadm_sv.html',
'/ItemsAppMultiLang/helpind_da.html',
'/ItemsAppMultiLang/helpind_de.html',
'/ItemsAppMultiLang/helpind_en.html',
'/ItemsAppMultiLang/helpind_es.html',
'/ItemsAppMultiLang/helpind_fi.html',
'/ItemsAppMultiLang/helpind_fr.html',
'/ItemsAppMultiLang/helpind_no.html',
'/ItemsAppMultiLang/helpind_sv.html',
'/ItemsAppMultiLang/index.html',
'/ItemsAppMultiLang/lang_cat.js',
'/ItemsAppMultiLang/lang.html',
'/ItemsAppMultiLang/lang.json',
'/ItemsAppMultiLang/lang_shop.js',
'/ItemsAppMultiLang/manifest.json',
'/ItemsAppMultiLang/modal.css',
'/ItemsAppMultiLang/modal.js',
'/ItemsAppMultiLang/offline.html',
'/ItemsAppMultiLang/README.md',
'/ItemsAppMultiLang/release.txt',
'/ItemsAppMultiLang/shopping_trolly_512x512.png',
'/ItemsAppMultiLang/shopscript.js',
'/ItemsAppMultiLang/shopstyle.css',
'/ItemsAppMultiLang/sw.js'];

console.log('[SW] Service Worker loaded');

// Installer service worker, hent version dynamisk, og cache filer
self.addEventListener('install', event => {
  console.log('[SW] Install event');
  self.skipWaiting(); // ⭐ NYT: Tvinger SW til at aktivere med det samme, uden at vente på gamle klienter.
  event.waitUntil(
    fetch('/ItemsAppMultiLang/manifest.json')
      .then(response => response.json())
      .then(data => {
        CACHE_NAME = `shopping-app-cache-v${data.version}`; // Dynamisk version
        console.log(`[SW] Set CACHE_NAME to: ${CACHE_NAME}`);
        
        // ⭐ KORREKTION: Cache alle URL'er EFTER vi har hentet cache navnet
        return caches.open(CACHE_NAME).then(cache => {
          console.log('[SW] Caching all assets...');
          return cache.addAll(urlsToCache);
        });
      })
      .catch(error => {
        console.error('[SW] Failed to load manifest or cache files:', error);
        // Fallback: Brug en fast cache-navn, hvis manifest fejler. Dette er vigtigt.
        CACHE_NAME = 'shopping-app-cache-v-fallback';
        return caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(urlsToCache);
        });
      })
  );
});

// Aktivér og ryd gammel cache
self.addEventListener('activate', event => {
  console.log('[SW] Activate event');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(name => {
          // Sikrer, at vi kun sletter gamle versioner
          if (name.startsWith('shopping-app-cache-v') && name !== CACHE_NAME) {
            console.log(`[SW] Deleting old cache: ${name}`);
            return caches.delete(name);
          }
        })
      );
    }).then(() => {
      clients.claim(); // Tager kontrol over de eksisterende åbne klienter
    })
  );
});

// Fetch og cache-håndtering
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request).then(networkResponse => {
        console.log('[SW] Fetched from network:', event.request.url);
        // Forsøger kun at cache gyldige svar
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
            return networkResponse;
        }
        
        return caches.open(CACHE_NAME).then(cache => {
          cache.put(event.request, networkResponse.clone());
          return networkResponse;
        });
      }).catch(() => {
        console.warn('[SW] Fetch failed; serving offline fallback');
        // Viser offline.html eller index.html som fallback
        return caches.match('/ItemsAppMultiLang/offline.html') || caches.match('/ItemsAppMultiLang/index.html');
      });
    })
  );
});
