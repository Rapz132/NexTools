// Daftar kategori alat. Saat sebuah halaman alat selesai dibuat,
// ubah status ke "ready" dan isi href-nya. Kartu otomatis menjadi tautan aktif.
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

export const TOOLS = [
  { id: "dev", title: "Developer Tools", status: "ready", href: "tools/developer.html",
    desc: "JSON formatter, Base64, URL encode, hash, dan alat harian developer.",
    icon: icon('<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>') },
  { id: "image", title: "Image Tools", status: "soon", href: "tools/image.html",
    desc: "Kompres, ubah ukuran, dan konversi format gambar di browser.",
    icon: icon('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 9"/>') },
  { id: "pdf", title: "PDF Tools", status: "soon", href: "tools/pdf.html",
    desc: "Gabung, pisah, dan susun ulang halaman PDF tanpa unggah file.",
    icon: icon('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 14h6M9 17h4"/>') },
  { id: "qr", title: "QR Generator", status: "ready", href: "tools/qr.html",
    desc: "Buat QR untuk URL, teks, atau Wi-Fi, lalu unduh sebagai PNG atau SVG.",
    icon: icon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h3M20 17v4"/>') },
  { id: "qr-ai", title: "AI QR Studio", status: "ready", ai: true, href: "tools/qr-studio.html",
    desc: "Unggah gambar anime 2D dan masukkan URL. QR ditempatkan otomatis dan tetap bisa dipindai.",
    icon: icon('<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>') },
  { id: "agent", title: "AI Agent", status: "soon", ai: true, href: "tools/agent.html",
    desc: "Analisis error, penjelasan kode, dan solusi langkah demi langkah dengan Gemini.",
    icon: icon('<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 13v.01M15 13v.01M9 17h6"/>') },
];
