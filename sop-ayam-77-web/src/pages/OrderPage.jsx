import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import BrandEmblem from '../components/BrandEmblem';
import {
  fetchPublicData,
  formatRp,
  makeIdempotencyKey,
  postAction,
  trackOrder,
} from '../lib/api';

export default function OrderPage() {
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [config, setConfig] = useState({});
  const [catalog, setCatalog] = useState([]);
  const [cart, setCart] = useState({});
  const [kanal, setKanal] = useState('PICKUP');
  const [zona, setZona] = useState('Zona 1 (0-2 km)');
  const [nama, setNama] = useState('');
  const [waPembeli, setWaPembeli] = useState('');
  const [kantor, setKantor] = useState('');
  const [divisi, setDivisi] = useState('');
  const [catatan, setCatatan] = useState('');
  const [metodeBayar, setMetodeBayar] = useState('QRIS');
  const [submitting, setSubmitting] = useState(false);
  const [idempKey, setIdempKey] = useState(() => makeIdempotencyKey());
  const [lastReceipt, setLastReceipt] = useState(null);
  const [toast, setToast] = useState('');

  // Order Tracker
  const [trackId, setTrackId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [tracking, setTracking] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetchPublicData();
      setConfig(res.config || {});
      setCatalog(res.catalog || []);
      setIsDemo(Boolean(res.demo));
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateItem = (item, patch) => {
    setCart((prev) => {
      const cur = prev[item.sku] || {
        sku: item.sku,
        nama_menu: item.nama_menu,
        harga_jual: item.harga_jual,
        addon_thinwall: item.addon_thinwall,
        addon_sendok: item.addon_sendok,
        qty: 0,
        thinwall: false,
        sendok: false,
      };
      const next = { ...cur, ...patch };
      if (next.qty <= 0) {
        const copy = { ...prev };
        delete copy[item.sku];
        return copy;
      }
      return { ...prev, [item.sku]: next };
    });
  };

  const cartItems = useMemo(() => Object.values(cart), [cart]);

  const subtotalMenu = useMemo(() => {
    return cartItems.reduce((acc, it) => {
      const base = it.harga_jual * it.qty;
      const tw = it.thinwall ? it.addon_thinwall * it.qty : 0;
      const sdk = it.sendok ? it.addon_sendok * it.qty : 0;
      return acc + base + tw + sdk;
    }, 0);
  }, [cartItems]);

  const ongkir = useMemo(() => {
    if (kanal !== 'DO') return 0;
    if (zona.includes('Zona 1')) return Number(config.ongkir_zona_1 || 2000);
    return Number(config.ongkir_zona_2 || 4000);
  }, [kanal, zona, config]);

  const totalBayar = subtotalMenu + ongkir;
  const isClosed = String(config.status_toko || '').toUpperCase() === 'TUTUP';

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0) return showToast('Pilih minimal 1 menu dulu');
    if (!nama.trim()) return showToast('Isi nama pemesan dulu');
    if (kanal === 'DO' && !kantor.trim()) {
      return showToast('Isi nama kantor / pabrik untuk DO siang');
    }

    try {
      setSubmitting(true);
      const payload = {
        action: 'create_order',
        idempotency_key: idempKey,
        kanal,
        nama_pembeli: nama.trim(),
        wa_pembeli: waPembeli.trim(),
        kantor_pabrik: kanal === 'DO' ? kantor.trim() : 'Pickup Tempat',
        divisi_pic: kanal === 'DO' ? divisi.trim() : '-',
        catatan_packing: catatan.trim() || '-',
        zona_ongkir: kanal === 'DO' ? zona : 'Pickup',
        metode_bayar: metodeBayar,
        items: cartItems.map((it) => ({
          sku: it.sku,
          qty: it.qty,
          thinwall: it.thinwall,
          sendok: it.sendok,
        })),
      };

      const res = await postAction(payload);
      const rincianText = cartItems
        .map((it) => {
          const mods = [];
          if (it.thinwall) mods.push('Thinwall');
          if (it.sendok) mods.push('Sendok');
          return `${it.qty}x ${it.nama_menu}${mods.length ? ` [${mods.join('+')}]` : ''}`;
        })
        .join(', ');

      const waAdmin = res.wa_admin || config.wa_admin || '628980345234';
      const waMsg = [
        `*ORDER SOP AYAM 77* (${res.order_id})`,
        `Nama: ${nama.trim()}`,
        `Layanan: ${kanal === 'DO' ? `DO Siang (${kantor.trim()} - ${zona})` : 'Pickup Pagi (06.00-09.30)'}`,
        `Pesanan: ${rincianText}`,
        `Kemasan Dasar: Isian Terpisah + Kuah Plastik`,
        catatan.trim() ? `Catatan: ${catatan.trim()}` : null,
        `Total: ${formatRp(res.total_bayar || totalBayar)} (${metodeBayar})`,
      ]
        .filter(Boolean)
        .join('\n');

      const waLink = `https://wa.me/${waAdmin}?text=${encodeURIComponent(waMsg)}`;

      setLastReceipt({
        order_id: res.order_id,
        total_bayar: res.total_bayar || totalBayar,
        rincian: rincianText,
        waLink,
        metodeBayar,
      });

      setCart({});
      setIdempKey(makeIdempotencyKey());
      showToast(`Order ${res.order_id} berhasil tercatat!`);
      loadData();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!trackId.trim()) return;
    try {
      setTracking(true);
      const ord = await trackOrder(trackId.trim());
      setTrackedOrder(ord);
    } catch (err) {
      setTrackedOrder(null);
      showToast(err.message);
    } finally {
      setTracking(false);
    }
  };

  return (
    <div className="container">
      <header className="topbar">
        <Link to="/" className="brand-lockup">
          <BrandEmblem size={42} />
          <div>
            <div className="brand-display brand-title">SOP AYAM 77</div>
            <div className="brand-sub">
              {config.hari_aktif || 'Senin - Jumat'} · Pickup {config.jam_pickup || '06.00 - 09.30'} · DO {config.jam_do || '10.30 - 12.00'}
            </div>
          </div>
        </Link>

        <div className="nav-pills">
          <span className={`pill ${isClosed ? 'danger' : 'ok'}`}>
            ● {isClosed ? 'TUTUP' : 'BUKA'}
          </span>
          {isDemo && <span className="pill warn">Mode Preview</span>}
          <Link to="/ops" className="btn btn-ghost btn-sm">
            Workspace Staf
          </Link>
        </div>
      </header>

      <div className="grid-2">
        {/* KIRI: KATALOG MENU & TRACKER */}
        <div>
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Menu Kuah Hangat Hari Ini</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Standar kemasan: <strong>Isian terpisah &amp; kuah plastik</strong> (anti melar di kantor/pabrik). Tambah wadah thinwall/sendok (+Rp1.000) bila perlu.
            </p>
          </div>

          {loading ? (
            <div className="card">Memuat kuota kulkas &amp; menu...</div>
          ) : (
            <div className="menu-grid">
              {catalog.map((item) => {
                const inCart = cart[item.sku];
                const qty = inCart ? inCart.qty : 0;
                const habis = Number(item.stok_tersedia) <= 0;
                const hasAddon = Number(item.addon_thinwall) > 0;

                return (
                  <div
                    key={item.sku}
                    className={`menu-card ${qty > 0 ? 'selected' : ''} ${habis ? 'soldout' : ''}`}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: '0.96rem' }}>{item.nama_menu}</strong>
                        <span className={`pill ${habis ? 'danger' : 'ok'} tabular`}>
                          {habis ? 'Habis' : `Sisa ${item.stok_tersedia}`}
                        </span>
                      </div>
                      <div className="tabular" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--accent)', marginTop: 4 }}>
                        {formatRp(item.harga_jual)}
                      </div>
                    </div>

                    {qty > 0 && hasAddon && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', background: 'var(--surface-muted)', padding: 8, borderRadius: 8 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={Boolean(inCart?.thinwall)}
                            onChange={(e) => updateItem(item, { thinwall: e.target.checked })}
                          />
                          + Wadah Thinwall (+{formatRp(item.addon_thinwall)}/porsi)
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={Boolean(inCart?.sendok)}
                            onChange={(e) => updateItem(item, { sendok: e.target.checked })}
                          />
                          + Sendok (+{formatRp(item.addon_sendok)}/porsi)
                        </label>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{item.kategori}</span>
                      {qty === 0 ? (
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={habis || isClosed}
                          onClick={() => updateItem(item, { qty: 1 })}
                        >
                          + Tambah
                        </button>
                      ) : (
                        <div className="qty-box tabular">
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() => updateItem(item, { qty: qty - 1 })}
                          >
                            −
                          </button>
                          <strong>{qty}</strong>
                          <button
                            type="button"
                            className="qty-btn"
                            disabled={qty >= Number(item.stok_tersedia)}
                            onClick={() => updateItem(item, { qty: qty + 1 })}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* LACAK PESANAN */}
          <div className="card" style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: '0.95rem', marginBottom: 8 }}>Lacak Status Pesanan</h3>
            <form onSubmit={handleTrack} style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                placeholder="Masukkan kode order (misal: ORD-001)"
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
              />
              <button type="submit" className="btn btn-ghost" disabled={tracking}>
                {tracking ? '...' : 'Cek'}
              </button>
            </form>
            {trackedOrder && (
              <div style={{ marginTop: 12, padding: 12, background: 'var(--surface-muted)', borderRadius: 10, fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{trackedOrder.order_id} — {trackedOrder.nama_pembeli}</strong>
                  <span className="pill ok">{trackedOrder.status_kds}</span>
                </div>
                <div style={{ marginTop: 4 }}>{trackedOrder.rincian_item}</div>
                <div className="tabular" style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
                  {trackedOrder.kanal} ({trackedOrder.kantor_pabrik}) · Total {formatRp(trackedOrder.total_bayar)} · {trackedOrder.status_bayar}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* KANAN: CHECKOUT FORM */}
        <div className="card">
          <h2 style={{ fontSize: '1.08rem', marginBottom: 12 }}>Detail Pemesanan</h2>

          {lastReceipt && (
            <div style={{ padding: 14, background: 'var(--ok-bg)', border: '1px solid #86EFAC', borderRadius: 12, marginBottom: 16 }}>
              <strong style={{ color: 'var(--ok)' }}>Pesanan {lastReceipt.order_id} Tercatat!</strong>
              <p style={{ fontSize: '0.82rem', marginTop: 4 }}>{lastReceipt.rincian}</p>
              <p className="tabular" style={{ fontSize: '0.85rem', fontWeight: 700, marginTop: 4 }}>
                Total: {formatRp(lastReceipt.total_bayar)} ({lastReceipt.metodeBayar})
              </p>
              <a
                href={lastReceipt.waLink}
                target="_blank"
                rel="noreferrer"
                className="btn btn-accent btn-sm"
                style={{ marginTop: 10, width: '100%' }}
              >
                Kirim Konfirmasi ke WhatsApp Admin
              </a>
            </div>
          )}

          <form onSubmit={handleCheckout}>
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${kanal === 'PICKUP' ? 'active' : ''}`}
                onClick={() => setKanal('PICKUP')}
              >
                Ambil di Tempat
                <div style={{ fontSize: '0.72rem', fontWeight: 400 }}>
                  {config.jam_pickup || '06.00 - 09.30'}
                </div>
              </button>
              <button
                type="button"
                className={`seg-btn ${kanal === 'DO' ? 'active' : ''}`}
                onClick={() => setKanal('DO')}
              >
                Delivery Order (DO)
                <div style={{ fontSize: '0.72rem', fontWeight: 400 }}>
                  {config.jam_do || '10.30 - 12.00'}
                </div>
              </button>
            </div>

            <div className="field">
              <label>Nama Pemesan *</label>
              <input
                className="input"
                placeholder="Contoh: Budi"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>No. WhatsApp</label>
              <input
                className="input"
                placeholder="08..."
                value={waPembeli}
                onChange={(e) => setWaPembeli(e.target.value)}
              />
            </div>

            {kanal === 'DO' && (
              <>
                <div className="field">
                  <label>Nama Kantor / Pabrik *</label>
                  <input
                    className="input"
                    placeholder="Contoh: PT Maju Jaya (Pos Satpam)"
                    value={kantor}
                    onChange={(e) => setKantor(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label>Divisi / PIC Penerima</label>
                  <input
                    className="input"
                    placeholder="Contoh: Gudang / PIC Budi"
                    value={divisi}
                    onChange={(e) => setDivisi(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Zona Jarak DO (Maks {config.radius_max_km || 5} km)</label>
                  <select className="select" value={zona} onChange={(e) => setZona(e.target.value)}>
                    <option value="Zona 1 (0-2 km)">
                      Zona 1 (0–2 km) — {formatRp(config.ongkir_zona_1 || 2000)}
                    </option>
                    <option value="Zona 2 (2-5 km)">
                      Zona 2 (2–5 km) — {formatRp(config.ongkir_zona_2 || 4000)}
                    </option>
                  </select>
                </div>
              </>
            )}

            <div className="field">
              <label>Catatan Packing (Opsional)</label>
              <input
                className="input"
                placeholder="Misal: Sambal dipisah, tanpa bawang goreng"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Metode Pembayaran</label>
              <select
                className="select"
                value={metodeBayar}
                onChange={(e) => setMetodeBayar(e.target.value)}
              >
                <option value="QRIS">QRIS / Transfer BLU BCA</option>
                <option value="TUNAI">Tunai (Uang Pas)</option>
              </select>
            </div>

            {metodeBayar === 'QRIS' && (
              <div style={{ padding: 10, background: 'var(--surface-muted)', borderRadius: 9, fontSize: '0.78rem', marginBottom: 12 }}>
                <strong>Transfer BLU BCA:</strong>{' '}
                <span className="tabular">{config.rek_blu_bca || '0028 6275 8967'}</span> (a.n. Nibrasul Adil) — konfirmasi bukti bayar otomatis diarahkan ke WA setelah klik Pesan.
              </div>
            )}

            <div className="divider" />

            <div className="tabular" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal Menu &amp; Add-on</span>
                <span>{formatRp(subtotalMenu)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Ongkir ({kanal === 'DO' ? zona : 'Pickup'})</span>
                <span>{formatRp(ongkir)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>
                <span>Total Bayar</span>
                <span style={{ color: 'var(--accent)' }}>{formatRp(totalBayar)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-accent"
              style={{ width: '100%', marginTop: 14 }}
              disabled={submitting || isClosed || cartItems.length === 0}
            >
              {submitting ? 'Mengunci Stok & Mengirim...' : 'Pesan Sekarang'}
            </button>
          </form>
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
