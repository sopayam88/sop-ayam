const FALLBACK_DATA = {
  config: {
    status_toko: 'BUKA',
    hari_aktif: 'Senin - Jumat',
    jam_pickup: '06.00 - 09.30',
    jam_do: '10.30 - 12.00',
    cutoff_do: '11.15',
    radius_max_km: 5,
    ongkir_zona_1: 2000,
    ongkir_zona_2: 4000,
    wa_admin: '628980345234',
    rek_blu_bca: '0028 6275 8967',
  },
  catalog: [
    {
      sku: 'SAYAP-3K',
      nama_menu: 'Sop Ayam Sayap',
      kategori: 'Utama',
      harga_jual: 11000,
      addon_thinwall: 1000,
      addon_sendok: 1000,
      stok_tersedia: 5,
      status_stok: 'TERSEDIA',
    },
    {
      sku: 'DADA-3K',
      nama_menu: 'Sop Ayam Dada',
      kategori: 'Utama',
      harga_jual: 12000,
      addon_thinwall: 1000,
      addon_sendok: 1000,
      stok_tersedia: 5,
      status_stok: 'TERSEDIA',
    },
    {
      sku: 'PAHA-4K',
      nama_menu: 'Sop Ayam Paha',
      kategori: 'Utama',
      harga_jual: 12000,
      addon_thinwall: 1000,
      addon_sendok: 1000,
      stok_tersedia: 5,
      status_stok: 'TERSEDIA',
    },
    {
      sku: 'KEPALA',
      nama_menu: 'Sop Ayam Kepala',
      kategori: 'Utama',
      harga_jual: 6000,
      addon_thinwall: 1000,
      addon_sendok: 1000,
      stok_tersedia: 5,
      status_stok: 'TERSEDIA',
    },
    {
      sku: 'CEKER',
      nama_menu: 'Sop Ayam Ceker',
      kategori: 'Utama',
      harga_jual: 8000,
      addon_thinwall: 1000,
      addon_sendok: 1000,
      stok_tersedia: 5,
      status_stok: 'TERSEDIA',
    },
    {
      sku: 'KULIT',
      nama_menu: 'Sop Ayam Kulit',
      kategori: 'Utama',
      harga_jual: 8000,
      addon_thinwall: 1000,
      addon_sendok: 1000,
      stok_tersedia: 5,
      status_stok: 'TERSEDIA',
    },
    {
      sku: 'NASI-PUTIH',
      nama_menu: 'Nasi Putih Pulen',
      kategori: 'Pelengkap',
      harga_jual: 3000,
      addon_thinwall: 0,
      addon_sendok: 0,
      stok_tersedia: 15,
      status_stok: 'TERSEDIA',
    },
  ],
};

export function getApiUrl() {
  return (
    localStorage.getItem('sop77_api_url') ||
    import.meta.env.VITE_API_URL ||
    ''
  ).trim();
}

export function setApiUrl(url) {
  localStorage.setItem('sop77_api_url', url.trim());
}

export function formatRp(num) {
  return 'Rp' + (Number(num) || 0).toLocaleString('id-ID');
}

export function makeIdempotencyKey() {
  return 'IDEMP-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
}

export async function fetchPublicData() {
  const url = getApiUrl();
  if (!url || url.includes('GANTI_DENGAN')) {
    return { ...FALLBACK_DATA, demo: true };
  }
  const res = await fetch(`${url}?action=public`, { method: 'GET' });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Gagal memuat katalog');
  return { ...data, demo: false };
}

export async function trackOrder(orderId) {
  const url = getApiUrl();
  if (!url || url.includes('GANTI_DENGAN')) {
    throw new Error('URL Apps Script belum dipasang di .env atau Pengaturan');
  }
  const res = await fetch(
    `${url}?action=track&id=${encodeURIComponent(orderId)}`,
    { method: 'GET' }
  );
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Order tidak ditemukan');
  return data.order;
}

export async function fetchOpsData(pin) {
  const url = getApiUrl();
  if (!url || url.includes('GANTI_DENGAN')) {
    throw new Error('Pasang URL Apps Script (/exec) terlebih dahulu di Pengaturan');
  }
  const res = await fetch(
    `${url}?action=ops&pin=${encodeURIComponent(pin)}`,
    { method: 'GET' }
  );
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Gagal memuat workspace');
  return data;
}

export async function postAction(payload) {
  const url = getApiUrl();
  if (!url || url.includes('GANTI_DENGAN')) {
    // Mode simulasi lokal jika belum konek ke Apps Script
    return {
      ok: true,
      demo: true,
      order_id: 'ORD-DEMO-' + String(Math.floor(Math.random() * 90 + 10)),
      wa_admin: '628980345234',
    };
  }
  // Tanpa Content-Type application/json agar bebas CORS preflight di Apps Script
  const res = await fetch(url, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Permintaan ditolak server');
  return data;
}
