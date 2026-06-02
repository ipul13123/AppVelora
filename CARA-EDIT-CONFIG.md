# Cara Mengisi config.js

Jangan buka `config.js` dengan double click, karena Windows bisa menganggapnya sebagai program kecil dan memunculkan error.

Cara yang benar:

1. Klik kanan file `config.js`.
2. Pilih `Open with`.
3. Pilih `Notepad`.
4. Cari baris ini:

```js
var VELORA_APPS_SCRIPT_URL_VALUE = "";
```

5. Masukkan URL Web App Google Apps Script di dalam tanda petik:

```js
var VELORA_APPS_SCRIPT_URL_VALUE = "https://script.google.com/macros/s/URL_ANDA/exec";
```

6. Simpan file.
7. Buka ulang `index.html`.

Kalau masih bingung, kirim URL Web App Google Apps Script ke Codex, nanti bisa saya isikan langsung ke `config.js`.
