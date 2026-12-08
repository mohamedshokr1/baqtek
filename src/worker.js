import { ASSETS } from './assets.js';

// Baqtek is a static site: the worker only serves the files that build.mjs
// inlined from public/. No API, no external calls, nothing stored.

const NOT_FOUND = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>الصفحة مش موجودة</title>
<body style="background:#070d16;color:#e8eef7;font-family:system-ui,sans-serif;text-align:center;padding:60px 20px">
<h1 style="font-size:22px">الصفحة مش موجودة</h1>
<p style="color:#93a4bd">اللينك غلط أو الصفحة اتشالت.</p>
<p><a href="/" style="color:#7bd0ff">رجوع للصفحة الرئيسية</a></p></body></html>`;

function notFound() {
  return new Response(NOT_FOUND, {
    status: 404,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    // A malformed percent-escape ("/%E0%A4%A") is a bad link, not a server error.
    let path;
    try {
      path = decodeURIComponent(url.pathname);
    } catch {
      return notFound();
    }

    if (path === '/') path = '/index.html';
    if (path.endsWith('/')) path += 'index.html';

    let asset = ASSETS[path];
    if (!asset && !path.includes('.')) {
      path += '/index.html';
      asset = ASSETS[path];
    }

    if (!asset) return notFound();

    const immutable = /\.(css|js|svg|png|ico)$/.test(path);
    return new Response(asset.body, {
      headers: {
        'content-type': asset.type,
        'cache-control': immutable
          ? 'public, max-age=300'
          : 'public, max-age=60, must-revalidate',
        'x-content-type-options': 'nosniff',
      },
    });
  },
};
