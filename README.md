# donatjs-dev: manajer proyek dan jasa kustom aplikasi web (dev.donat.id)

Diadopsi dari `donatjs-shop` dan `donatjs-learn` (Cloudflare Worker + D1 + kit DonatJS). Kit tidak diubah.

## Peran

| Peran | Hak |
| --- | --- |
| `client` | Bawaan saat daftar. Ajukan proyek, setujui atau tolak penawaran, terima hasil atau minta revisi, batalkan sebelum berjalan |
| `developer` | Kelola layanan, kirim penawaran, lepas permintaan, kelola tugas, serahkan hasil |
| `admin` | Semua data, menjadikan akun sebagai developer, menugaskan developer |

Developer tidak bisa mendaftar sendiri: akun daftar sebagai client, lalu admin mengubah perannya di Kelola > Pengguna.

## Alur proyek

`Diajukan` > `Ditawar` > `Berjalan` > `Review` > `Selesai`

- Client menolak penawaran: kembali ke `Diajukan`.
- Client minta revisi: `Review` kembali ke `Berjalan`.
- `Batal`: client sebelum berjalan; admin kapan saja sebelum selesai.

## Profil publik

Profil bawaannya privat. Buka Profil > Atur profil publik > Publik. Tautannya `https://dev.donat.id/?auth/publik/<slug>`.
Layanan developer tampil di `?jasa/daftar/1` hanya bila profilnya Publik.

## Deploy

Database D1 `dev` (`4669c114-d40a-4848-af8e-fdd7a8988a54`) sudah tertulis di `wrangler.toml`.

```
# ganti admin@contoh.id di skema.sql dengan email Anda
npx wrangler d1 execute dev --remote --file=skema.sql
npx wrangler secret put SETUP_KEY
npx wrangler deploy
curl -X POST https://dev.donat.id/api/setup -H 'Content-Type: application/json' -H 'x-setup-key: <SETUP_KEY>' \
  -d '{"email":"email-anda@contoh.id","password":"SandiKuat123"}'
```

Coba lokal: `npx wrangler d1 execute dev --local --file=skema.sql`, buat `.dev.vars` berisi `SETUP_KEY=...`, lalu `npx wrangler dev`.

## Berkas

| Berkas | Isi |
| --- | --- |
| `index.js` | API dan semua pemeriksaan hak akses |
| `skema.sql` | Tabel dan definisi kolom |
| `public/config.js` | Peran, menu, dashboard, profil publik |
| `public/api.js` | Penghubung kit ke API |
| `public/dev.js` | Halaman Jasa dan Proyek |

## Belum ada

- Pembayaran (dilakukan di luar aplikasi), lampiran berkas, notifikasi email, reset sandi mandiri.
- Pembatasan pendaftaran di server (captcha hanya di browser). Aktifkan Rate Limiting atau Turnstile sebelum dibuka umum.
