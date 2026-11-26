# Checklist Produksi — Portal DPD PKS Pamekasan

## 1. Status gate otomatis

- [x] `npx tsc --noEmit` — 0 error
- [x] `npm run lint` — 0 error (17 warning existing)
- [x] `npm test` — 101/101 passed
- [x] `npm run build` — berhasil
- [x] CI GitHub Actions menjalankan keempatnya

## 2. Data produksi (sudah disepakati)

- Ketua DPD: Mohammad Alim, S.Ag.
- 4 kursi DPRD 2024–2029: Suryono (Dapil 1), H. Imam Ghozali (Dapil 2), Juma'ah (Dapil 3), Ita Kusmita (Dapil 5).
- Semua routing WhatsApp diarahkan ke **satu nomor humas**: `6287750606576` (`NEXT_PUBLIC_HUMAS_WHATSAPP`). Label legislatif tetap ditampilkan sebagai informasi penerima aspirasi.

## 3. Environment Vercel

Set di **Project Settings → Environment Variables** (Production):

| Variabel | Catatan |
| --- | --- |
| `DATABASE_URL` | Neon pooler, `sslmode=require` |
| `DATABASE_CRYPTO_KEY` | 64 karakter hex; jangan sama dengan placeholder |
| `UPSTASH_REDIS_REST_URL` | Rate limit 3 submit/IP/24 jam |
| `UPSTASH_REDIS_REST_TOKEN` | Server-only |
| `NEXTAUTH_SECRET` | 64 karakter hex random |
| `NEXTAUTH_URL` | `https://<project>.vercel.app` (domain final menyusul) |
| `APP_URL` | `https://<project>.vercel.app` (domain final menyusul) |
| `NEXT_PUBLIC_HUMAS_WHATSAPP` | `6287750606576` |
| `UPLOADTHING_TOKEN` | Upload gambar CMS |
| `MIDTRANS_SERVER_KEY` | Gunakan key produksi, bukan sandbox |
| `MIDTRANS_CLIENT_KEY` | Client key produksi |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | Client key produksi (browser) |
| `MIDTRANS_IS_PRODUCTION` | `true` |
| `NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION` | `true` |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` / `NEXT_PUBLIC_UMAMI_*` | Opsional |

`ADMIN_SEED_PASSWORD` **hanya dipakai lokal** saat `npm run seed:admin`; tidak perlu di Vercel.

## 4. Migrasi database (jalankan sebelum deploy, dengan izin)

```bash
npm run migrate
npm run seed:admin
```

Status: **sudah dijalankan** ke Neon production pada 2026-11-26 (migrasi di-`force` setelah perbaikan runner); `seed:admin` skip karena admin sudah ada.

`npm run migrate` menerapkan semua file di `src/db/migrations/` secara idempoten dan mencatatnya di tabel `schema_migrations`:

- `002_kta_extended.sql`
- `003_berita_is_featured.sql`
- `004_dapil_routing.sql` — membuat/ memperbarui 13 kecamatan ke nomor humas tunggal

Jangan jalankan migration runner otomatis saat build; Vercel hanya melakukan build.

Jika sebuah migrasi pernah tercatat di `schema_migrations` tetapi DDL-nya belum benar-benar terpasang, jalankan ulang dengan `npm run migrate -- --force` (semua DDL dirancang idempoten).

## 5. Deploy & smoke test

1. Deploy branch `main` ke Vercel.
2. Deploy pertama pakai domain default Vercel (`https://<project>.vercel.app`); `NEXTAUTH_URL` dan `APP_URL` disesuaikan dengan URL tersebut. Domain `.pks.id` perlu koordinasi Humas DPW PKS Jawa Timur, lalu canonical URL di-update.
3. Smoke test publik: beranda, berita, agenda, galeri, profil, sowan kyai, RKI, kontak, donasi + halaman `/donasi/selesai`.
4. Smoke test form: aspirasi (link WA ke `6287750606576`), KTA (NIK terenkripsi), donasi sandbox → produksi.
5. Smoke test admin: login, berita featured, media upload, SSE notifikasi, export CSV.
6. Verifikasi webhook Midtrans: signature, idempotensi, status settlement.
7. Monitoring: log Vercel, Upstash rate limit, Midtrans dashboard.

## 6. Risiko & utang teknis yang belum dikerjakan

- `npm audit --omit=dev`: **0 critical** setelah `next` → 15.5.29 dan `next-auth` → 4.24.15. Masih ada 15 high, sebagian besar dependensi transitif (`uploadthing`, `tiptap`, `zod`, `sharp`, dll.). Perlu evaluasi terpisah; tidak di-force agar stack tetap Next.js 15 sesuai `rulesteering.md`.
- Upgrade Next.js 16 sempat dipertimbangkan tetapi dibatalkan: patch 15.5.29 menutup semua advisory Next.js yang dilaporkan audit.
- Validasi NIK belum checksum (WP 1.2).
- Pagination daftar publik belum diimplementasikan (WP 5.3).
- Beberapa `<img>` mentah di form/detail admin KTA (WP 5.6).
- Pencarian nama belum tersedia di berita/galeri/media/admin-users (WP 7.5).
- `DaftarForm.tsx` masih ~779 baris (WP 7.7).
- i18n multi-bahasa sengaja ditunda (WP 8.3, Fase 8 opsional).
- `src/lib/__tests__/crypto.test.ts` duplikat dengan `src/__tests__/crypto.test.ts`.
