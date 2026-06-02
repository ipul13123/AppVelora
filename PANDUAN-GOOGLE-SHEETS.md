# Panduan Operasional Velora.id Dengan Google Sheets

## 1. Buat Google Sheet

1. Buka Google Sheets.
2. Buat spreadsheet baru, misalnya: `Rekap Pesanan Velora.id`.
3. Buka menu `Extensions` > `Apps Script`.
4. Hapus isi file `Code.gs`.
5. Salin seluruh kode dari:
   `outputs/google-apps-script/Code.gs`
6. Tempel ke Apps Script.

## 2. Ganti Token Admin

Di bagian atas kode Apps Script, cari:

```js
const ADMIN_TOKEN = "GANTI_TOKEN_ADMIN_VELORA";
```

Ganti dengan kode rahasia milik admin, misalnya:

```js
const ADMIN_TOKEN = "velora-admin-2026";
```

Simpan token ini. Token dipakai untuk membuka rekap dan edit status dari panel admin website.

## 3. Deploy Apps Script

1. Klik `Deploy`.
2. Pilih `New deployment`.
3. Klik ikon gear, pilih `Web app`.
4. Isi:
   - Description: `Velora Booking API`
   - Execute as: `Me`
   - Who has access: `Anyone`
5. Klik `Deploy`.
6. Izinkan akses jika Google meminta permission.
7. Salin `Web app URL`.

## 4. Hubungkan Website

1. Buka file:
   `outputs/config.js`
2. Isi URL Apps Script:

```js
window.VELORA_APPS_SCRIPT_URL = "https://script.google.com/macros/s/URL_ANDA/exec";
```

3. Simpan file.
4. Upload ulang folder `outputs` ke Netlify/Vercel.

## 5. Cara Pakai Harian

Customer:
- Cek tanggal dan jenis papan.
- Isi form pesanan.
- Klik `Simpan Pesanan`.
- Pesanan otomatis masuk ke Google Sheets.

Admin:
- Buka bagian `Admin`.
- Isi token admin.
- Klik `Muat dari Sheet`.
- Edit status pesanan jika DP masuk, lunas, selesai, atau batal.

## Catatan Penting

- Jangan bagikan token admin ke customer.
- Kalau jumlah stok papan berubah, edit nilai `INVENTORY` di Apps Script dan di `outputs/script.js`.
- Untuk keamanan lebih tinggi, panel admin sebaiknya dipisah ke halaman khusus yang tidak dibagikan ke customer.
