Berikut step-by-step checklist implementasi, diurutkan dari paling fundamental hingga siap production:
FASE 0: FOUNDATION — Setup & Infrastructure
Tujuan: Lingkungan dev/build/database siap.
- 0.1 Clone repo & install dependencies (npm ci)
- 0.2 Salin .env.example → .env.local, isi semua variabel (DATABASE_URL, NEXTAUTH_SECRET, MIDTRANS keys, UPSTASH_REDIS, dll)
- 0.3 Setup database Neon PostgreSQL — jalankan src/db/schema.sql + semua migrasi di src/db/migrations/
- 0.4 Seed admin user: jalankan npx tsx scripts/seed-admin.ts (pastikan ADMIN_SEED_PASSWORD terisi)
- 0.5 Verifikasi koneksi database: npm run dev → buka /admin/login → login berhasil
- 0.6 Setup CI/CD: pastikan .github/workflows/ci.yml jalan (lint → typecheck → test → build)
- 0.7 Setup Vitest: pastikan npm test bisa jalan dengan test yang ada
- 0.8 Setup production domain & DNS (misal: pkspamekasan.id atau subdomain)
- 0.9 Setup deployment target (Vercel / Google Cloud Run / VPS)
FASE 1: BRANDING — Logo, Favicon, Identitas Visual
Tujuan: Website punya identitas visual yang sahih.
- 1.1 Ganti placeholder logo di Header — Header.tsx:162 ganti teks )|( dengan <Image src="/icons/icon-192.svg" ...> logo resmi PKS (bulan sabit oranye)
- 1.2 Ganti placeholder logo di Footer — Footer.tsx:76 dan 110 ganti dengan logo yang sama
- 1.3 Favicon lengkap: buat sizes 16x16, 32x32, 48x48 dari SVG logo
- 1.4 Apple touch icon: 180x180 untuk iOS — tambah di <head> layout
- 1.5 Theme color: pastikan #F05A24 (oranye) konsisten di manifest.json, <meta theme-color>, dan browser address bar
- 1.6 Splash screen PWA: siapkan screen dengan logo tengah + background biru
- 1.7 Logo variasi: horizontal (untuk header) + square (untuk app icon) + monochrome (untuk dark mode / high contrast)
- 1.8 Verifikasi: buka di browser, inspeksi logo muncul dengan benar di Header, Footer, tab icon, dan PWA install prompt
FASE 2: IMAGE INFRASTRUCTURE — Upload, Storage, Fallback
Tujuan: Semua gambar bisa diupload, disimpan, dan ditampilkan dengan aman.
- 2.1 Setup cloud storage: buat akun Cloudinary / Uploadthing / Supabase Storage — dapatkan API keys
- 2.2 Buat server action upload: src/lib/upload.ts — handle file upload, validasi tipe+ukuran, return URL
- 2.3 Update admin CMS berita: ganti field image_url (text input) menjadi upload widget
- 2.4 Update admin CMS galeri: ganti field image_url menjadi upload widget
- 2.5 Migrasi KTA images: pindahkan penyimpanan ktp_image_base64 dan profile_image_base64 dari database ke cloud storage; simpan URL di DB
- 2.6 Buat komponen <SafeImage>: wrapper <Image> yang handle error → fallback placeholder + skeleton saat loading
- 2.7 Ganti semua <Image> di codebase dengan <SafeImage> — cover berita, galeri, hero slider, related articles
- 2.8 Update remotePatterns di next.config.ts: hapus wildcard '**', ganti dengan domain storage spesifik
- 2.9 Verifikasi: upload gambar dari admin → gambar muncul di halaman publik → fallback jalan jika URL sengaja dihapus
FASE 3: CONTENT MANAGEMENT — CMS & Editor
Tujuan: Admin bisa menulis artikel dengan layak, bukan textarea polos.
- 3.1 Integrasi rich text editor (TipTap / Quill / Editor.js) di admin → halaman create/edit berita
- 3.2 Tambah kolom is_featured di tabel berita — migrasi SQL baru
- 3.3 Featured toggle di admin: checkbox "Tampilkan sebagai berita pilihan"
- 3.4 Auto-generate excerpt: jika kolom excerpt kosong saat publish, potong 150 karakter pertama content
- 3.5 Tambah tabel authors: migrasi SQL + form dropdown di admin (ganti free-text author)
- 3.6 Preview artikel: tombol "Pratinjau" di admin → buka halaman berita detail di tab baru dengan query param ?preview=true
- 3.7 Image management panel: halaman di admin yang menampilkan semua gambar yang sudah diupload
- 3.8 Verifikasi: buat berita via admin → muncul di halaman berita dengan format rapi
FASE 4: KONTEN ISIAN — Seeding Data
Tujuan: Website tidak kosong saat launch — ada konten nyata.
- 4.1 Artikel berita: input minimal 10-15 artikel dari sumber resmi (press release, kegiatan, sambutan)
- 4.2 Agenda: input 5-8 agenda kegiatan (jadwal rutin, acara, musda, sosialisasi)
- 4.3 Galeri foto: upload minimal 20 foto dalam 3-5 kategori (dokumentasi kegiatan, sowan kyai, RKI)
- 4.4 Sowan Kyai: review & update data di src/data/sowan-kyai.ts — pastikan nama kiai, lokasi pesantren, tanggal akurat
- 4.5 RKI: review & update src/data/rki.ts — modul, jadwal konsultasi
- 4.6 Profil partai: review src/data/profil.ts — update struktur kepengurusan, anggota DPRD (isi yang masih "(dalam proses)")
- 4.7 Donasi: setup Midtrans production key — test transaksi end-to-end
- 4.8 Verifikasi: setiap halaman publik memiliki konten yang layak — tidak ada "Belum ada data"
FASE 5: KONTAK & MEDIA SOSIAL — Koneksi Eksternal
Tujuan: Pengunjung bisa menghubungi dan mengikuti media sosial.
- 5.1 Aktifkan semua akun media sosial: isi URL YouTube, Instagram, TikTok, Twitter/X, Facebook, Telegram dengan link resmi DPD PKS Pamekasan
- 5.2 Update Footer.tsx: ganti semua href="#" dengan URL nyata
- 5.3 Halaman Kontak: ganti <span> sosial media dengan <a href="..."> yang bisa diklik
- 5.4 Google Maps embed: tambah <iframe> di halaman Kontak dengan alamat Jl. Patemon, Pamekasan
- 5.5 WhatsApp click-to-chat: verifikasi nomor WA perbaiki dari +62 844-4444-4444 ke nomor aktual Humas
- 5.6 Email: verifikasi humas@pkspamekasan.id bisa menerima email
- 5.7 Verifikasi: klik semua link sosial media di Footer → terbuka di tab baru → mengarah ke halaman yang benar
FASE 6: NAVIGASI & UX — Pengalaman Pengguna
Tujuan: Navigasi intuitif, nyaman di desktop & mobile.
- 6.1 Breadcrumbs: tambah navigasi breadcrumb di halaman berita detail, agenda detail
- 6.2 Scroll to top button: floating button muncul setelah scroll >300px
- 6.3 Search: buat halaman /cari dengan input pencarian — query full-text search ke tabel berita (GIN index)
- 6.4 Search icon di header: link ke halaman pencarian
- 6.5 Estimated reading time: tampilkan "Estimasi baca: X menit" di header artikel (hitung: total kata / 200)
- 6.6 Pagination: ganti LIMIT 50 tanpa offset di halaman berita/agenda/galeri dengan cursor-based pagination
- 6.7 Filter agenda: tab "Akan Datang" vs "Telah Berlalu" — filter via SQL WHERE date >= NOW()
- 6.8 Galeri lightbox: modal untuk lihat foto ukuran penuh dengan navigasi ← → keyboard & tombol
- 6.9 Verifikasi: navigasi dari beranda → berita → artikel → kembali → semua mulus
FASE 7: SEO & STRUCTURED DATA — Supaya Ditemukan Google
Tujuan: Website muncul di pencarian dengan tampilan yang menarik.
- 7.1 JSON-LD Organization: tambah schema.org/Organization di layout — nama, logo, alamat, kontak, sosial media
- 7.2 JSON-LD NewsArticle: tambah schema di halaman berita detail — title, author, datePublished, image, description
- 7.3 JSON-LD Event: tambah schema di halaman agenda detail — name, startDate, location, description
- 7.4 Canonical URLs: pastikan setiap halaman punya <link rel="canonical" href="...">
- 7.5 robots.txt: buat public/robots.txt — allow all, sitemap location
- 7.6 Sitemap XML: review src/app/sitemap.ts — pastikan semua rute penting termasuk
- 7.7 RSS feed: review src/app/feed.xml/route.ts — pastikan valid XML
- 7.8 Image alt text audit: pastikan tidak ada <Image> tanpa proper alt deskriptif
- 7.9 Verifikasi: buka Google Rich Results Test → semua schema valid
FASE 8: ADMIN DASHBOARD ENHANCEMENT — Produktivitas Admin
Tujuan: Admin bisa kerja efisien — bulk actions, filter, log.
- 8.1 Bulk actions: checkbox + action bar → "Hapus terpilih", "Publikasikan terpilih"
- 8.2 Activity log: buat tabel activity_logs — catat setiap create/update/delete oleh admin
- 8.3 Activity log viewer: halaman di admin untuk melihat riwayat aktivitas
- 8.4 Advanced filters: tambah filter date range, status (published/draft), kategori di semua list pages admin
- 8.5 Export filter: filter yang sama bisa dipakai sebelum export CSV
- 8.6 Month-over-month charts: grafik perbandingan jumlah aspirasi, KTA, donasi antar bulan
- 8.7 Verifikasi: login sebagai SUPER_ADMIN → semua fitur admin berfungsi
FASE 9: SECURITY & COMPLIANCE — Keamanan & Kepatuhan
Tujuan: Data aman, website comply dengan regulasi.
- 9.1 Backup database otomatis: setup cron job dump Neon DB setiap 6 jam
- 9.2 Rate limiting review: verifikasi @upstash/ratelimit aktif untuk endpoint publik (aspirasi, KTA, donasi)
- 9.3 Environment variables audit: pastikan tidak ada secret ter-expose di client bundle
- 9.4 HTTPS: paksa redirect HTTP → HTTPS (di deployment platform atau middleware)
- 9.5 Content Security Policy: tambah header CSP di next.config.ts
- 9.6 Privacy policy: update /kebijakan-privasi — sesuaikan dengan pengolahan data yang sesungguhnya (encryption NIK, Midtrans data)
- 9.7 Cookie consent: jika pakai analytics, tambah banner cookie consent
- 9.8 Verifikasi: jalankan security scan (Lighthouse security audit, OWASP ZAP basic scan)
FASE 10: PERFORMANCE & OPTIMIZATION — Siap Traffic
Tujuan: Cepat, ringan, scalable.
- 10.1 Redis caching: cache query publik (daftar berita, agenda) dengan @upstash/redis — TTL 60 detik
- 10.2 ISR tuning: review revalidate value untuk halaman publik — sesuaikan (60s untuk berita, 300s untuk profil)
- 10.3 Bundle analysis: jalankan ANALYZE=true npm run build — audit size bundle, optimasi lazy loading
- 10.4 Font optimization: pastikan Google Fonts diload dengan display=swap + preconnect
- 10.5 ** Image optimization**: verifikasi next/image menghasilkan WebP/AVIF, sizes prop optimal
- 10.6 Lighthouse audit: target — Performance ≥90, Accessibility ≥95, SEO ≥95, Best Practices ≥95
- 10.7 Load testing: jalankan k6/artillery untuk simulasi 100 concurrent users
- 10.8 Verifikasi: npm run build sukses tanpa error; hasil Lighthouse hijau semua
FASE 11: PRODUCTION LAUNCH — Go Live
Tujuan: Situs live, terpantau, dan ada rencana darurat.
- 11.1 Final environment check: verifikasi semua env var terisi di production
- 11.2 Domain setup: A record/CNAME pointing ke deployment server
- 11.3 SSL certificate: pastikan valid (auto dari Vercel/Cloud Run atau LetsEncrypt)
- 11.4 Production deploy: npm run build → deploy ke production environment
- 11.5 Post-deploy smoke test: buka semua halaman — beranda, berita, agenda, gal
