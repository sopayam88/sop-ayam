import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import BrandEmblem from '../components/BrandEmblem';
import {
  fetchOpsData,
  formatRp,
  getApiUrl,
  postAction,
  setApiUrl,
} from '../lib/api';

export default function OpsPage() {
  const [pin, setPin] = useState(() => sessionStorage.getItem('sop77_pin') || '');
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('KDS');
  const [opsData, setOpsData] = useState(null);
  const [apiInput, setApiInput] = useState(() => getApiUrl());
  const [toast, setToast] = useState('');

  // Form Safety Log
  const [suhu, setSuhu] = useState('85');
  const [batchLot, setBatchLot] = useState('LOT-HARIAN');
  const [kondisiKuah, setKondisiKuah] = useState('Jernih, gurih, panas stabil');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadOps = async (activePin = pin) => {
    try {
      setLoading(true);
      const data = await fetchOpsData(activePin);
      setOpsData(data);
      setAuthed(true);
      sessionStorage.setItem('sop77_pin', activePin);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (apiInput.trim()) setApiUrl(apiInput.trim());
    loadOps(pin);
  };

  const handleKdsUpdate = async (orderId, patch) => {
    try {
      await postAction({
        action: 'update_kds',
        pin,
        order_id: orderId,
        ...patch,
      });
      showToast(`${orderId} diperbarui`);
      loadOps(pin);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleToggleToko = async (nextStatus) => {
    try {
      await postAction({
        action: 'toggle_toko',
        pin,
        status_toko: nextStatus,
      });
      showToast(`Status toko diubah ke ${nextStatus}`);
      loadOps(pin);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleStokSave = async (row) => {
    const val = prompt(`Set kuota H-1 untuk ${row.nama_menu}:`, row.kuota_h1);
    if (val === null) return;
    try {
      await postAction({
        action: 'update_stok',
        pin,
        sku: row.sku,
        nama_menu: row.nama_menu,
        kuota_h1: Number(val),
      });
      showToast(`Kuota ${row.nama_menu} disimpan`);
      loadOps(pin);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSafetySubmit = async (e) => {
    e.preventDefault();
    try {
      await postAction({
        action: 'log_safety',
        pin,
        batch_lot: batchLot,
        suhu_kuah_c: Number(suhu),
        kondisi_kuah: kondisiKuah,
        fifo_status: 'AMAN_FRESH',
        petugas_cek: 'Adil',
      });
      showToast('Log suhu & keamanan kuah tersimpan');
      loadOps(pin);
    } catch (err) {
      showToast(err.message);
    }
  };

  // Ringkasan Pengusaha & Dispatch Grouping
  const summary = useMemo(() => {
    if (!opsData) return null;
    const orders = opsData.orders || [];
    const cfg = opsData.config || {};
    const shadowWage = Number(cfg.shadow_wage_harian || 35000);
    const batasSolo = Number(cfg.batas_kapasitas_solo || 20);

    const omzetMenu = orders.reduce((s, o) => s + (Number(o.subtotal_menu) || 0), 0);
    const ongkirMasuk = orders.reduce((s, o) => s + (Number(o.ongkir) || 0), 0);
    const totalPorsi = orders.reduce((s, o) => s + (Number(o.qty_total) || 0), 0);
    const totalThinwall = orders.reduce((s, o) => s + (Number(o.qty_thinwall) || 0), 0);

    // Estimasi HPP konservatif ~Rp5.600/porsi + Rp1.000/thinwall
    const estHpp = totalPorsi * 5600 + totalThinwall * 1000;
    const labaPengusaha = omzetMenu + ongkirMasuk - estHpp - shadowWage;

    // Group DO berdasarkan Kantor/Pabrik
    const doGroups = {};
    orders
      .filter((o) => String(o.kanal).toUpperCase() === 'DO')
      .forEach((o) => {
        const key = o.kantor_pabrik || 'Lainnya';
        if (!doGroups[key]) doGroups[key] = [];
        doGroups[key].push(o);
      });

    return {
      omzetMenu,
      ongkirMasuk,
      totalPorsi,
      totalThinwall,
      shadowWage,
      batasSolo,
      estHpp,
      labaPengusaha,
      doGroups,
    };
  }, [opsData]);

  if (!authed) {
    return (
      <div className="container" style={{ maxWidth: 440, paddingTop: 48 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <BrandEmblem size={40} />
            <div>
              <div className="brand-display" style={{ fontSize: '1.35rem' }}>
                OPS WORKSPACE 77
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                KDS · Dispatch · Stok · P&amp;L Pengusaha
              </div>
            </div>
          </div>

          <form onSubmit={handleLogin}>
            <div className="field">
              <label>URL Apps Script (/exec)</label>
              <input
                className="input"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={apiInput}
                onChange={(e) => setApiInput(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>PIN Staf / Owner</label>
              <input
                type="password"
                className="input"
                placeholder="Default: 7726"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-accent" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Memverifikasi...' : 'Masuk Workspace'}
            </button>
          </form>

          <div style={{ marginTop: 14, textAlign: 'center' }}>
            <Link to="/" style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
              ← Kembali ke Halaman Pembeli
            </Link>
          </div>
        </div>
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  const statusToko = opsData?.config?.status_toko || 'BUKA';

  return (
    <div className="container">
      <header className="topbar">
        <div className="brand-lockup">
          <BrandEmblem size={40} />
          <div>
            <div className="brand-display brand-title">OPS WORKSPACE 77</div>
            <div className="brand-sub">Kontrol Dapur, Rute DO, &amp; Laba Pengusaha</div>
          </div>
        </div>

        <div className="nav-pills">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => handleToggleToko(statusToko === 'BUKA' ? 'TUTUP' : 'BUKA')}
          >
            Toko: <strong>{statusToko}</strong> (Klik Ubah)
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => loadOps(pin)}>
            Refresh
          </button>
          <Link to="/" className="btn btn-sm">
            Portal Pembeli
          </Link>
        </div>
      </header>

      {/* KPI RINGKAS */}
      {summary && (
        <div className="kpi-grid tabular">
          <div className="kpi-card">
            <div className="kpi-label">Total Porsi Masuk</div>
            <div className="kpi-val">
              {summary.totalPorsi} / {summary.batasSolo}
            </div>
            <div style={{ fontSize: '0.74rem', color: summary.totalPorsi >= summary.batasSolo ? 'var(--danger)' : 'var(--ok)' }}>
              {summary.totalPorsi >= summary.batasSolo ? 'Trigger Kurir Lepas!' : 'Aman Kapasitas Solo'}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Omzet Menu + Ongkir</div>
            <div className="kpi-val">{formatRp(summary.omzetMenu + summary.ongkirMasuk)}</div>
            <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
              Thinwall: {summary.totalThinwall} wadah
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Alokasi Tenaga (Shadow Wage)</div>
            <div className="kpi-val">{formatRp(summary.shadowWage)}</div>
            <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Terpisah dari laba owner</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Est. Laba Bersih Pengusaha</div>
            <div
              className="kpi-val"
              style={{ color: summary.labaPengusaha >= 0 ? 'var(--ok)' : 'var(--danger)' }}
            >
              {formatRp(summary.labaPengusaha)}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Setelah HPP &amp; Tenaga</div>
          </div>
        </div>
      )}

      {/* TAB NAVIGASI */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {['KDS', 'DISPATCH', 'STOK', 'SAFETY'].map((t) => (
          <button
            key={t}
            type="button"
            className={`btn btn-sm ${tab === t ? 'btn-accent' : 'btn-ghost'}`}
            onClick={() => setTab(t)}
          >
            {t === 'KDS' && 'Antrean Dapur (KDS)'}
            {t === 'DISPATCH' && 'Rute DO Kantor/Pabrik'}
            {t === 'STOK' && 'Stok Kulkas H-1'}
            {t === 'SAFETY' && 'Log Suhu & FIFO'}
          </button>
        ))}
      </div>

      {/* TAB 1: KDS */}
      {tab === 'KDS' && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Kanal &amp; Lokasi</th>
                <th>Rincian &amp; Kemasan</th>
                <th>Total &amp; Bayar</th>
                <th>Status KDS</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {(opsData.orders || []).map((o) => (
                <tr key={o.order_id}>
                  <td>
                    <strong>{o.order_id}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{o.nama_pembeli}</div>
                  </td>
                  <td>
                    <span className={`pill ${o.kanal === 'DO' ? 'warn' : 'ok'}`}>{o.kanal}</span>
                    <div style={{ fontSize: '0.78rem', marginTop: 4 }}>{o.kantor_pabrik}</div>
                  </td>
                  <td>
                    <div>{o.rincian_item}</div>
                    {Number(o.qty_thinwall) > 0 && (
                      <span className="pill warn" style={{ marginTop: 4 }}>
                        THINWALL ({o.qty_thinwall})
                      </span>
                    )}
                    {o.catatan_packing && o.catatan_packing !== '-' && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--danger)' }}>Note: {o.catatan_packing}</div>
                    )}
                  </td>
                  <td className="tabular">
                    <strong>{formatRp(o.total_bayar)}</strong>
                    <div style={{ fontSize: '0.75rem' }}>
                      {o.metode_bayar} · {o.status_bayar}
                    </div>
                  </td>
                  <td>
                    <span className="pill">{o.status_kds}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {o.status_bayar !== 'LUNAS' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleKdsUpdate(o.order_id, { status_bayar: 'LUNAS' })}
                        >
                          Lunas
                        </button>
                      )}
                      {o.status_kds === 'BARU' && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handleKdsUpdate(o.order_id, { status_kds: 'DIKEMAS' })}
                        >
                          Kemas
                        </button>
                      )}
                      {o.status_kds !== 'SELESAI' && (
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => handleKdsUpdate(o.order_id, { status_kds: 'SELESAI' })}
                        >
                          Selesai
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: DISPATCH */}
      {tab === 'DISPATCH' && summary && (
        <div style={{ display: 'grid', gap: 12 }}>
          {Object.keys(summary.doGroups).length === 0 ? (
            <div className="card">Belum ada pesanan DO siang hari ini.</div>
          ) : (
            Object.entries(summary.doGroups).map(([kantorName, list]) => (
              <div key={kantorName} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong>Drop Point: {kantorName}</strong>
                  <span className="pill warn">{list.length} Paket</span>
                </div>
                {list.map((o) => (
                  <div
                    key={o.order_id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 0',
                      borderTop: '1px solid var(--border)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <div>
                      <strong>{o.order_id}</strong> · {o.nama_pembeli} ({o.divisi_pic}) — {o.rincian_item}
                    </div>
                    <span className="pill">{o.status_kds}</span>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: STOK */}
      {tab === 'STOK' && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Menu</th>
                <th>Kuota H-1</th>
                <th>Terjual</th>
                <th>Sisa</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {(opsData.stok || []).map((s, idx) => (
                <tr key={idx}>
                  <td>{s.sku}</td>
                  <td>{s.nama_menu}</td>
                  <td>{s.kuota_h1}</td>
                  <td>{s.terjual}</td>
                  <td>
                    <strong>{s.stok_tersedia}</strong>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleStokSave(s)}
                    >
                      Ubah Kuota
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: SAFETY */}
      {tab === 'SAFETY' && (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ fontSize: '0.96rem', marginBottom: 10 }}>Catat Suhu Kuah &amp; FIFO</h3>
            <form onSubmit={handleSafetySubmit}>
              <div className="field">
                <label>Batch / Lot Kulkas</label>
                <input className="input" value={batchLot} onChange={(e) => setBatchLot(e.target.value)} />
              </div>
              <div className="field">
                <label>Suhu Kuah (°C)</label>
                <input type="number" className="input" value={suhu} onChange={(e) => setSuhu(e.target.value)} />
              </div>
              <div className="field">
                <label>Kondisi Kuah</label>
                <input className="input" value={kondisiKuah} onChange={(e) => setKondisiKuah(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-accent">
                Simpan Log Suhu
              </button>
            </form>
          </div>
          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Jam</th>
                  <th>Batch</th>
                  <th>Suhu</th>
                  <th>Kondisi</th>
                </tr>
              </thead>
              <tbody>
                {(opsData.safety || []).map((sf, i) => (
                  <tr key={i}>
                    <td>{sf.jam_cek}</td>
                    <td>{sf.batch_lot}</td>
                    <td className="tabular">{sf.suhu_kuah_c}°C</td>
                    <td>{sf.kondisi_kuah}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
