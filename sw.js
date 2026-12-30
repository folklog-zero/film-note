// 通信なしでも開けるようにするための仕組み。
// 開くときは端末の控えをすぐ出す。新しい版が置かれていたら裏で取り込み、画面に「更新する」を出す。
// ファイルを直して公開するときは、下の数字と、index.html の先頭にある data-app の数字を、同じ数に1つずつ上げる。
// 数が食い違っている間は取り込まないので、片方だけアップロードしても古い版のまま動き続ける。
const VERSION = 3;
const PREFIX = 'film-note-v';
const CACHE = PREFIX + VERSION;
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})));
    const page = await (await c.match('./index.html')).text();
    if (!page.includes(`data-app="${VERSION}"`)) { await caches.delete(CACHE); throw new Error('index.html と sw.js の版が違います'); }
    // 最初の版（v1）の画面には「更新する」が無いので、そこからの1回だけは待たずに入れ替える。
    if ((await caches.keys()).includes(PREFIX + '1')) await self.skipWaiting();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('activate', e => {
  // 同じ場所に置いた別のアプリの控えは消さない。
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request, {ignoreSearch: true}) || (e.request.mode === 'navigate' ? await c.match('./index.html') : null);
    return hit || fetch(e.request);
  })());
});
