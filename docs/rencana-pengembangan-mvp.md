# Rencana Pengembangan MVP — Portal Digital DPD PKS Pamekasan

| Field | Isi |
| --- | --- |
| Versi | 2026-11-29 |
| Status dokumen | Draf untuk persetujuan pengambil keputusan |
| Diverifikasi terhadap | Commit `86e2ab7` pada `main` |
| Kedudukan | Sumber tunggal urutan kerja menuju peluncuran. Status centang di `roadmap.md` dan `roadmap&timeline.md` sudah usang dan tidak dipakai lagi |

Dokumen ini hanya memuat rencana tingkat tinggi. Rincian teknis temuan audit disimpan terpisah dan tidak dipublikasikan sebelum seluruh perbaikannya dideploy.

---

## 1. Tujuan & Batas MVP

MVP mengikuti `docs/Draf PRD Website PKS Pamekasan MVP_final.md`, dengan tiga pilar:

1. **Informasi & Kepemimpinan**: profil, Sowan Kyai, berita, agenda, galeri.
2. **Pemberdayaan Sektoral**: portal RKI (BIPEKA) dan pendaftaran KTA online.
3. **e-Aspirasi**: formulir aduan dengan *hot-routing* ke WhatsApp berdasarkan kecamatan/dapil.

Di luar MVP (sesuai PRD): sistem tiket aspirasi, multi-bahasa, dan fitur lanjutan pada bagian 6.

---

## 2. Status Saat Ini

| Area | Status | Catatan |
| --- | --- | --- |
| Pilar 1: halaman publik | Selesai | Data pengurus (Sekretaris, Bendahara, Ketua MPD) masih "(dalam proses)" |
| Pilar 2: RKI | Selesai | |
| Pilar 2: KTA online | Sebagian | Ekspor CSV format Sipol belum sesuai PRD |
| Pilar 3: e-Aspirasi | Selesai | Seluruh tujuan WhatsApp saat ini satu nomor humas |
| Donasi (Midtrans) | Sebagian | Sandbox berjalan; produksi menunggu gerbang G1 dan G3 |
| Admin CMS | Selesai | Berita, agenda, galeri, media, aspirasi, KTA, donasi, admin-users |
| Infrastruktur | Selesai | CI aktif; 101 test; build lolos; migrasi produksi dijalankan manual 2026-11-26 |
| Aksesibilitas | Sebagian | Fitur ada; audit kontras warna brand dan Lighthouse belum dilakukan |

---

## 3. Gerbang Peluncuran Publik

Seluruh gerbang harus terpenuhi sebelum situs diumumkan dan sebelum donasi atau data KTA nyata diterima.

| Gerbang | Kriteria | Status |
| --- | --- | --- |
| **G1 Izin & hukum** | Izin tertulis DPD (data, logo, nomor WhatsApp, domain `.pks.id` melalui DPW Jatim). Data pengurus diverifikasi tertulis. Tinjauan ahli hukum atas UU PDP dan aturan sumbangan partai politik. Kebijakan privasi sesuai data yang benar-benar dikumpulkan | Belum |
| **G2 Pengerasan** | Slice S1 sampai S6 lulus audit dan sudah dideploy | Berjalan |
| **G3 Pembayaran** | Webhook diperkuat (S2); uji end-to-end sandbox; key produksi; URL webhook terdaftar; verifikasi akun Midtrans produksi | Belum |
| **G4 Konten** | Data pengurus lengkap; konten awal berita, agenda, galeri; tautan media sosial resmi | Belum |
| **G5 Operasional** | Rotasi kredensial produksi; backup Neon terverifikasi; pemantauan error (butuh keputusan X4); environment variable produksi lengkap; domain dan SSL | Belum |
| **G6 Kualitas** | Audit aksesibilitas termasuk kontras warna brand; Lighthouse; uji manual di ponsel | Belum |

---

## 4. Urutan Slice

Tiap slice: satu branch, satu commit, lolos audit sebelum slice berikutnya. Awalan branch: `fitur/`, `perbaikan/`, `docs/`.

| ID | Slice | Jenis | Status | Persetujuan |
| --- | --- | --- | --- | --- |
| S1 | Pengerasan otorisasi Server Action KTA | perbaikan | Dikerjakan; menunggu audit penutup dan merge | Dalam scope |
| S2 | Pengerasan webhook pembayaran | perbaikan | Direncanakan | Dalam scope (WP 1.4) |
| S3 | Pengerasan unggahan gambar; batas ukuran sesuai PRD (2 MB) | perbaikan | Direncanakan | Dalam scope |
| S4 | Pengerasan service worker | perbaikan | Direncanakan | Dalam scope |
| S5 | Penanganan pesan error tanpa detail internal; halaman 404 kustom | perbaikan | Direncanakan | Dalam scope |
| S6 | Pembersihan sisa kode, env tak terpakai, dan dokumen | perbaikan | Direncanakan | Dalam scope |
| S7 | Penyegaran status sesi admin | perbaikan | Menunggu keputusan desain | Perlu persetujuan |
| D1 | Dokumentasi: rencana MVP ini dan konvensi awalan branch di `rulesteering.md` §9 | docs | Disetujui | Disetujui |
| D2 | Perbaikan templat task/laporan: tabel persetujuan perubahan, bagian di luar scope, diff wajib; isi bertanggal dipindah ke `docs/laporan/` | docs | Disetujui, dijadwalkan | Disetujui |
| D3 | Arsipkan `roadmap.md` dan `roadmap&timeline.md` agar tidak membingungkan | docs | Usulan | Perlu persetujuan |
| X1 | Hentikan pengumpulan NIK pada formulir aspirasi (PRD tidak memintanya) | scope | Menunggu keputusan | Perlu persetujuan |
| X2 | Pembatasan laju tambahan dan security headers (CSP harus disusun agar tidak memblokir Midtrans Snap, UploadThing, dan Next.js) | scope | Menunggu keputusan | Perlu persetujuan |
| X3 | Ekspor Sipol dengan dekripsi NIK, hanya Super Admin | scope | Menunggu keputusan | Perlu persetujuan |
| X4 | Pemantauan error (dependency baru) | dependency | Menunggu keputusan | Perlu persetujuan |

---

## 5. Keputusan Terbuka

| # | Keputusan | Rekomendasi |
| --- | --- | --- |
| 1 | Izin tertulis dan verifikasi data DPD (G1) | Wajib sebelum peluncuran |
| 2 | X1: aspirasi tanpa NIK | Ya, sesuai prinsip minimisasi data |
| 3 | X2: rate limit dan security headers | Ya, setelah S2 sampai S5 |
| 4 | X3: ekspor Sipol | Tunda ke pasca-MVP kecuali DPD memerlukannya saat peluncuran |
| 5 | Buat branch `develop` untuk staging | Ya, agar uji sebelum produksi punya tempat |
| 6 | Warna brand: kode memakai `#F05A24`, `rulesteering.md` menyebut `#F26522` | Tetapkan satu, lalu uji kontras |
| 7 | Data pengurus: dokumen riset dan dokumen PRD memuat data berbeda | DPD memverifikasi tertulis |

---

## 6. Backlog Pasca-MVP

Diverifikasi belum ada di kode pada commit `86e2ab7`. Sumber: `roadmaplanjutan.md` (berkas lokal).

| Item | Catatan |
| --- | --- |
| Halaman pencarian `/cari` | Perlu indeks pencarian teks |
| Pagination berbasis kursor | Tercatat di utang teknis |
| JSON-LD (Organization, NewsArticle, Event) | SEO |
| Canonical URL dan `robots.txt` | Murah dikerjakan; boleh diajukan lebih awal |
| Lightbox galeri | UX |
| Embed Google Maps di halaman Kontak | |
| Tabel penulis (authors) | |
| Activity log admin dan penampil | |
| Aksi massal di admin | |
| Cache Redis untuk query publik dan load test | Hanya bila trafik menuntut |

Item `roadmaplanjutan.md` yang sudah terpenuhi dan tidak perlu dikerjakan lagi: logo dan favicon, infrastruktur unggah gambar (UploadThing), `SafeImage`, editor Tiptap, berita pilihan, pratinjau artikel, tautan sosial di footer, dan nomor WhatsApp dari env.

---

## 7. Proses Kerja

- Siklus kerja 7 langkah dan Definition of Done: lihat `README.md`.
- Aturan proyek dan konvensi Git: `docs/rulesteering.md`.
- Templat task dan laporan: `docs/task-template.md`, `docs/report-template.md`.
- Gerbang audit: tidak ada slice berikutnya sebelum slice sebelumnya lulus audit.
- Perubahan scope, dependency, dan biaya menunggu persetujuan pengambil keputusan.
