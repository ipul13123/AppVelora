const prices = {
  Sidang: {
    Convex: 85000,
    "Papan Bulat": 60000,
    "Papan Kubah": 55000
  },
  Wedding: {
    Convex: 100000,
    "Papan Bulat": 65000,
    "Papan Kubah": 60000
  },
  Lamaran: {
    Convex: 100000,
    "Papan Bulat": 65000,
    "Papan Kubah": 60000
  },
  Event: {
    Convex: 100000,
    "Papan Bulat": 65000,
    "Papan Kubah": 60000
  }
};

const inventory = {
  Convex: 2,
  "Papan Bulat": 2,
  "Papan Kubah": 2
};

const adminNumber = "6285747480993";
const storageKey = "velora-orders-v1";
const tokenKey = "velora-admin-token";
const sheetUrl = (window.VELORA_APPS_SCRIPT_URL || "").trim();
const isSheetMode = sheetUrl.length > 0;
let sheetOrders = [];
let formAvailabilityState = null;

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});

const form = document.querySelector("#form-pesan");
const priceBadge = document.querySelector("#priceBadge");
const totalHarga = document.querySelector("#totalHarga");
const dpHarga = document.querySelector("#dpHarga");
const stockResult = document.querySelector("#stockResult");
const formAvailability = document.querySelector("#formAvailability");
const table = document.querySelector("#ordersTable");
const toast = document.querySelector("#toast");
const waLink = document.querySelector("#waLink");
const editDialog = document.querySelector("#editDialog");
const adminToken = document.querySelector("#adminToken");
const sheetStatus = document.querySelector("#sheetStatus");

function getOrders() {
  if (isSheetMode) return sheetOrders;
  return JSON.parse(localStorage.getItem(storageKey) || "[]");
}

function saveOrders(orders) {
  if (isSheetMode) {
    sheetOrders = orders;
    return;
  }
  localStorage.setItem(storageKey, JSON.stringify(orders));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function getPrice(acara, papan) {
  return prices[acara]?.[papan] || 0;
}

function activeOrders() {
  return getOrders().filter(order => !["Batal", "Selesai"].includes(order.status));
}

function bookedCount(tanggal, papan) {
  return activeOrders().filter(order => String(order.tanggal) === String(tanggal) && order.papan === papan).length;
}

function localAvailability(tanggal, papan) {
  if (!tanggal) return { available: true, text: "Pilih tanggal untuk melihat slot yang tersedia." };
  const remaining = Math.max(inventory[papan] - bookedCount(tanggal, papan), 0);
  if (remaining === 0) {
    return { available: false, text: `${papan} penuh untuk tanggal ${tanggal}. Silakan pilih jenis papan atau tanggal lain.` };
  }
  return { available: true, text: `${remaining} slot ${papan} tersedia untuk tanggal ${tanggal}.` };
}

function jsonp(params) {
  return new Promise((resolve, reject) => {
    const callbackName = `veloraCallback_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const url = new URL(sheetUrl);
    Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    url.searchParams.set("callback", callbackName);

    const script = document.createElement("script");
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error("Koneksi Google Sheets terlalu lama."));
    }, 12000);

    function cleanup() {
      window.clearTimeout(timer);
      delete window[callbackName];
      script.remove();
    }

    window[callbackName] = data => {
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      cleanup();
      reject(new Error("Tidak bisa menghubungi Google Sheets."));
    };

    script.src = url.toString();
    document.body.appendChild(script);
  });
}

function postToSheet(payload) {
  const body = new URLSearchParams();
  body.set("payload", JSON.stringify(payload));
  return fetch(sheetUrl, {
    method: "POST",
    mode: "no-cors",
    body
  });
}

async function remoteAvailability(tanggal, papan) {
  if (!isSheetMode || !tanggal) return localAvailability(tanggal, papan);
  try {
    const data = await jsonp({ action: "availability", tanggal, papan });
    if (!data.ok) throw new Error(data.message || "Gagal cek ketersediaan.");
    return {
      available: data.available,
      text: data.message,
      remaining: data.remaining
    };
  } catch (error) {
    return {
      available: true,
      text: "Koneksi Sheet belum terbaca. Tetap bisa kirim pesanan, admin perlu cek rekap.",
      warning: true
    };
  }
}

async function loadOrdersFromSheet() {
  if (!isSheetMode) {
    renderOrders();
    return;
  }

  const token = adminToken.value.trim();
  if (!token) {
    showToast("Isi token admin dulu.");
    return;
  }

  localStorage.setItem(tokenKey, token);
  sheetStatus.textContent = "Mengambil rekap dari Google Sheets...";

  try {
    const data = await jsonp({ action: "list", token });
    if (!data.ok) throw new Error(data.message || "Gagal memuat rekap.");
    sheetOrders = data.orders || [];
    renderOrders();
    await syncStockBox();
    await syncFormAvailability();
    sheetStatus.textContent = `Terhubung ke Google Sheets. ${sheetOrders.length} pesanan termuat.`;
    showToast("Rekap Google Sheets termuat.");
  } catch (error) {
    sheetStatus.textContent = error.message;
    showToast(error.message);
  }
}

function currentFormData() {
  const data = Object.fromEntries(new FormData(form).entries());
  data.harga = getPrice(data.acara, data.papan);
  data.dp = Math.ceil(data.harga / 2);
  data.formatPesanan = orderFormat(data);
  return data;
}

function orderFormat(data) {
  return `FORMAT PESANAN VELORA.ID

Nama penyewa: ${data.nama || "-"}
No.Hp: ${data.hp || "-"}
Identitas: ${data.identitas || "-"}
Tanggal Sewa: ${data.tanggal || "-"}
Jam: ${data.jam || "-"}
Durasi sewa: ${data.durasi || "-"}
Lokasi: ${data.lokasi || "-"}
Warna bunga: ${data.bunga || "-"}
Kebutuhan acara: ${data.acara || "-"}
Jenis papan: ${data.papan || "-"}
UCAPAN: ${data.ucapan || "-"}

Harga sewa: ${rupiah.format(data.harga || 0)}
DP minimal 50%: ${rupiah.format(data.dp || 0)}

PEMBAYARAN
SeaBank: 901335307677 (A.n Saifullah)
DANA: 085747480993 (A.n Saifullah)

NB:
Order minimal harus DP 50% atau bisa lunas 100% dari harga sewa. Jika pesan tapi tidak melakukan minimal DP dianggap tidak pesan.
Kirim bukti DP/Pelunasan ke admin Velora.id.
Banyak model di IG @velora.id, silakan bisa ss req ke admin. Free request.`;
}

function syncPrice() {
  const data = currentFormData();
  totalHarga.textContent = rupiah.format(data.harga);
  dpHarga.textContent = rupiah.format(data.dp);
  priceBadge.textContent = `${data.acara} - ${data.papan}`;
  const status = formAvailabilityState || localAvailability(data.tanggal, data.papan);
  formAvailability.textContent = status.available ? "Tersedia" : "Penuh";
  waLink.href = `https://wa.me/${adminNumber}?text=${encodeURIComponent(orderFormat(data))}`;
}

async function syncStockBox() {
  const tanggal = document.querySelector("#cekTanggal").value;
  const papan = document.querySelector("#cekPapan").value;
  const status = await remoteAvailability(tanggal, papan);
  stockResult.textContent = status.text;
  stockResult.classList.toggle("full", !status.available);
}

async function syncFormAvailability() {
  const data = currentFormData();
  formAvailabilityState = await remoteAvailability(data.tanggal, data.papan);
  syncPrice();
}

function renderOrders() {
  const query = document.querySelector("#adminSearch").value.toLowerCase().trim();
  const orders = getOrders().filter(order => JSON.stringify(order).toLowerCase().includes(query));

  if (!orders.length) {
    table.innerHTML = `<tr><td colspan="7">Belum ada pesanan yang cocok.</td></tr>`;
    return;
  }

  table.innerHTML = orders.map(order => `
    <tr>
      <td>
        <strong>${order.nama}</strong>
        <small>${order.hp}</small>
        <small>${order.identitas}</small>
      </td>
      <td>
        <strong>${order.tanggal}</strong>
        <small>${order.jam} - ${order.durasi}</small>
        <small>${order.lokasi}</small>
      </td>
      <td>
        <strong>${order.acara}</strong>
        <small>Bunga ${order.bunga}</small>
      </td>
      <td>
        <strong>${order.papan}</strong>
        <small>${order.ucapan}</small>
      </td>
      <td>${rupiah.format(Number(order.harga) || 0)}</td>
      <td>
        <span class="status">${order.status}</span>
        <small>${order.note || ""}</small>
      </td>
      <td>
        <button type="button" data-edit="${order.id}">Edit</button>
        <button type="button" data-copy-order="${order.id}">Salin</button>
      </td>
    </tr>
  `).join("");
}

function addDemoOrders() {
  if (isSheetMode || getOrders().length) return;
  saveOrders([
    {
      id: crypto.randomUUID(),
      nama: "Dela Munika Sari",
      hp: "085700000001",
      identitas: "KTP",
      tanggal: "2026-06-10",
      jam: "09:00",
      durasi: "6 jam",
      lokasi: "Kampus",
      bunga: "Pink",
      acara: "Sidang",
      papan: "Convex",
      ucapan: "Congratulations Unofficially Dela Munika Sari, S.Farm",
      harga: 85000,
      dp: 42500,
      status: "DP Masuk",
      note: "Contoh data demo"
    }
  ]);
}

form.addEventListener("input", () => {
  formAvailabilityState = null;
  syncPrice();
});
form.addEventListener("change", async () => {
  formAvailabilityState = null;
  await syncFormAvailability();
});
document.querySelector("#cekTanggal").addEventListener("change", syncStockBox);
document.querySelector("#cekPapan").addEventListener("change", syncStockBox);
document.querySelector("#adminSearch").addEventListener("input", renderOrders);
document.querySelector("#loadSheetOrders").addEventListener("click", loadOrdersFromSheet);

form.addEventListener("submit", async event => {
  event.preventDefault();
  const data = currentFormData();
  const status = await remoteAvailability(data.tanggal, data.papan);

  if (!status.available) {
    showToast("Tanggal untuk jenis papan ini sudah penuh.");
    return;
  }

  const order = {
    id: crypto.randomUUID(),
    ...data,
    status: "Menunggu DP",
    note: ""
  };

  if (isSheetMode) {
    try {
      await postToSheet({ action: "create", order });
      sheetOrders = [order, ...sheetOrders];
      sheetStatus.textContent = "Pesanan baru dikirim ke Google Sheets.";
      showToast("Pesanan dikirim ke Google Sheets.");
    } catch (error) {
      showToast("Gagal mengirim pesanan ke Google Sheets.");
      return;
    }
  } else {
    saveOrders([order, ...getOrders()]);
    showToast("Pesanan tersimpan di rekap demo lokal.");
  }

  renderOrders();
  await syncStockBox();
  await syncFormAvailability();
});

document.querySelector("#copyOrder").addEventListener("click", async () => {
  await navigator.clipboard.writeText(orderFormat(currentFormData()));
  showToast("Format pesanan sudah disalin.");
});

document.querySelectorAll("[data-copy]").forEach(button => {
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(button.dataset.copy);
    showToast("Nomor pembayaran disalin.");
  });
});

table.addEventListener("click", async event => {
  const editId = event.target.dataset.edit;
  const copyId = event.target.dataset.copyOrder;
  const orders = getOrders();

  if (editId) {
    const order = orders.find(item => item.id === editId);
    document.querySelector("#editId").value = editId;
    document.querySelector("#editStatus").value = order.status;
    document.querySelector("#editNote").value = order.note || "";
    editDialog.showModal();
  }

  if (copyId) {
    const order = orders.find(item => item.id === copyId);
    await navigator.clipboard.writeText(orderFormat(order));
    showToast("Format pesanan rekap disalin.");
  }
});

document.querySelector("#saveEdit").addEventListener("click", async () => {
  const id = document.querySelector("#editId").value;
  const status = document.querySelector("#editStatus").value;
  const note = document.querySelector("#editNote").value;

  if (isSheetMode) {
    const token = adminToken.value.trim();
    if (!token) {
      showToast("Isi token admin dulu.");
      return;
    }

    await postToSheet({ action: "update", id, status, note, token });
  }

  const orders = getOrders().map(order => {
    if (order.id !== id) return order;
    return { ...order, status, note };
  });
  saveOrders(orders);
  editDialog.close();
  renderOrders();
  await syncStockBox();
  await syncFormAvailability();
  showToast("Rekap pesanan diperbarui.");
});

document.querySelector("#exportCsv").addEventListener("click", () => {
  const rows = getOrders();
  const headers = ["nama", "hp", "identitas", "tanggal", "jam", "durasi", "lokasi", "bunga", "acara", "papan", "ucapan", "harga", "dp", "status", "note"];
  const csv = [
    headers.join(","),
    ...rows.map(row => headers.map(header => `"${String(row[header] || "").replaceAll('"', '""')}"`).join(","))
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "rekap-pesanan-velora.csv";
  link.click();
  URL.revokeObjectURL(url);
});

document.querySelector("#seedReset").addEventListener("click", () => {
  if (isSheetMode) {
    sheetOrders = [];
    renderOrders();
    showToast("Data lokal panel dikosongkan. Data Google Sheets tidak dihapus.");
    return;
  }

  localStorage.removeItem(storageKey);
  addDemoOrders();
  renderOrders();
  syncStockBox();
  syncPrice();
  showToast("Data demo dikembalikan.");
});

adminToken.value = localStorage.getItem(tokenKey) || "";
sheetStatus.textContent = isSheetMode
  ? "Mode Google Sheets aktif. Isi token admin lalu klik Muat dari Sheet."
  : "Mode demo lokal. Isi URL Apps Script di config.js agar terhubung ke Google Sheets.";

addDemoOrders();
renderOrders();
syncStockBox();
syncPrice();
