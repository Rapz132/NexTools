# NEXTOOLS

Platform online tools. Frontend statis, siap untuk Cloudflare Pages.

## Struktur
- `index.html` : homepage
- `css/` : `tokens.css` (warna & font), `base.css`, `components.css`
- `js/` : `main.js` (pintu masuk), `navbar.js`, `home.js`, `tools-registry.js`, `base64-demo.js`
- `assets/` : favicon dan aset statis
- `_headers` : header keamanan Cloudflare Pages

## Deploy ke Cloudflare Pages
Hubungkan repo GitHub. Framework preset: None. Build command: kosongkan. Output directory: `/`.

## Menambah alat baru
Buat halaman alatnya, lalu ubah `status` menjadi `"ready"` di `js/tools-registry.js`.
