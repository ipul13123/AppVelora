// Isi setelah Google Apps Script berhasil di-deploy.
// Contoh:
// https://script.google.com/macros/s/AKfycbxxxx/exec
var VELORA_APPS_SCRIPT_URL_VALUE = "https://script.google.com/macros/s/AKfycbzQ8V-HWGWvbpxeCorVoYJJbWlB6nCSQTQzJw7Z8YUCjKSHdKTM-kG6qzEEOjC-nw1J/exec";

if (typeof window !== "undefined") {
  window.VELORA_APPS_SCRIPT_URL = VELORA_APPS_SCRIPT_URL_VALUE;
}
