// 운영 종료용 서비스워커 (2026-12). 예전 회원 앱이 폰에 저장돼 있어도 더 이상 실행되지 않게 해요.
// - 예전 화면 저장본(bog-member-*)을 지우고, 앱 푸시 구독을 끊어요.
// - 이 주소(검수용 preview/ 제외)를 열면 저장본 대신 '운영 종료' 화면만 보여 줘요.
// - 예전 화면이 잠깐 떠 있어도 운영 서버로 가는 저장 요청(과제 체크·컨디션 등)은 보내지 않고 막아요.
// 검수용 preview/ 와 테스트 서버 요청은 그대로 통과해요. 예전 앱 소스는 git 기록에 있어요.
const VERSION = 'closed-1';
const PROD_API = 'https://script.google.com/macros/s/AKfycbz51HeuIP-3WaXXasgJ9td-cqvPgd6TpU_4BbalCcAtFgvjQLFpbiLo5BBJ1ShR2CLp/exec';
const PREVIEW_PATH = new URL('preview/', self.registration.scope).pathname;
const CLOSED_HTML = '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>바디오프짐</title><meta name="robots" content="noindex,nofollow">'
  + '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f8f9fa;color:#191b1e;font:16px/1.6 system-ui,-apple-system,"Noto Sans KR",sans-serif}p{margin:0;padding:24px;text-align:center}</style></head>'
  + '<body><p>이 페이지는 운영을 종료했어요.</p></body></html>';
const closedPage = () => new Response(CLOSED_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
const blocked = () => new Response(JSON.stringify({ ok: false, error: 'APP_CLOSED' }), { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    try { for (const k of await caches.keys()) if (k.startsWith('bog-member-')) await caches.delete(k); } catch (x) { /* 무시 */ }
    try { const sub = await self.registration.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (x) { /* 무시: 서버는 다음 발송 때 끊긴 구독을 지워요 */ }
    await self.clients.claim();   // 이미 열려 있는 예전 화면도 바로 이 서비스워커를 거쳐요(저장 요청 차단). 다음에 열면 종료 화면이 떠요
  })());
});
// 푸시는 구독을 끊었으니 오지 않아요. 혹시 오면 아무것도 하지 않아요.
self.addEventListener('push', () => {});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (u.origin === location.origin) {
    if (u.pathname.indexOf(PREVIEW_PATH) === 0) return;                      // 검수용은 그대로
    if (r.mode === 'navigate') { e.respondWith(closedPage()); return; }       // 예전 앱 화면 대신 종료 화면
    return;                                                                   // 아이콘 등은 그대로
  }
  if (r.url.split('?')[0] === PROD_API) {                                     // 운영 서버 요청: 예전 앱에서 보내는 것이면 막아요
    e.respondWith((async () => {
      const c = e.clientId ? await self.clients.get(e.clientId) : null;
      if (c && new URL(c.url).pathname.indexOf(PREVIEW_PATH) === 0) return fetch(r);
      return blocked();
    })());
  }
});
