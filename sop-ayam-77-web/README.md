# SOP AYAM 77 — Web Order & Operations System

Frontend React (Vite) siap deploy ke **Vercel**, terhubung ke **Google Sheets + Google Apps Script (`/exec`)**.

## Cara Menjalankan Lokal
1. `npm install`
2. Salin `.env.example` menjadi `.env`, isi `VITE_API_URL` dengan URL Web App Apps Script (`/exec`).
3. `npm run dev`

## Cara Deploy ke Vercel
1. Upload folder ini ke repository GitHub baru (misal `sop-ayam-77-web`).
2. Buka [vercel.com](https://vercel.com) -> **Add New Project** -> pilih repo `sop-ayam-77-web`.
3. Di bagian **Environment Variables**, tambahkan:
   - Name: `VITE_API_URL`
   - Value: `https://script.google.com/macros/s/.../exec`
4. Klik **Deploy**.

## Rute Halaman
- `/` : Portal Pembeli (Katalog Sayap 11k, Dada 12k, Paha 12k, Kepala 6k, Ceker 8k, Kulit 8k, Nasi 3k, add-on Thinwall/Sendok +Rp1.000, Pickup 06.00-09.30, DO 10.30-12.00, QRIS / BLU BCA, konfirmasi WA `08980345234`, & Lacak Order).
- `/ops` : Workspace Staf & Owner (PIN default `7726` — KDS, Rute DO per Kantor/Pabrik, Stok Kulkas H-1, Log Suhu Kuah, & P&L Pengusaha dengan Shadow Wage).
