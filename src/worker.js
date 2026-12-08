import { ASSETS } from './assets.js';
import { FONTS } from './fonts.js';

// Baqtek is a static site: the worker only serves the files that build.mjs
// inlined from public/. No API, no external calls, nothing stored.

const NOT_FOUND = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>الصفحة مش موجودة</title>
<body style="background:#070d16;color:#e8eef7;font-family:system-ui,sans-serif;text-align:center;padding:60px 20px">
<h1 style="font-size:22px">الصفحة مش موجودة</h1>
<p style="color:#93a4bd">اللينك غلط أو الصفحة اتشالت.</p>
<p><a href="/" style="color:#7bd0ff">رجوع للصفحة الرئيسية</a></p></body></html>`;

// Local font files, served from the worker so the page needs no CDN.
const FONT_BYTES = new Map();
function fontResponse(name) {
  const encoded = FONTS[name];
  if (!encoded) return null;
  let bytes = FONT_BYTES.get(name);
  if (!bytes) {
    const binary = atob(encoded);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    FONT_BYTES.set(name, bytes);
  }
  return new Response(bytes, {
    headers: {
      'content-type': 'font/woff2',
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
}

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

    if (path.startsWith('/f/')) {
      const font = fontResponse(path.slice(3));
      if (font) return font;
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
