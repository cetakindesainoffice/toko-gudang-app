'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, formatWaktuWIB } from '@/lib/format';
import { Plus, Trash2, Printer, XCircle } from 'lucide-react';

export default function PenjualanPage() {
  const supabase = createClient();
  const [barangList, setBarangList] = useState<any[]>([]);
  const [pelangganList, setPelangganList] = useState<any[]>([]);
  const [riwayat, setRiwayat] = useState<any[]>([]);

  const [pelangganId, setPelangganId] = useState('');
  const [metodeBayar, setMetodeBayar] = useState<'tunai' | 'transfer'>('tunai');
  const [diskonTotal, setDiskonTotal] = useState(0);
  const [keranjang, setKeranjang] = useState<any[]>([]);
  const [selectedBarang, setSelectedBarang] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [notaAktif, setNotaAktif] = useState<any>(null);

  const loadData = async () => {
    const [{ data: b }, { data: p }, { data: r }] = await Promise.all([
      supabase.from('v_stok_barang').select('*').order('nama'),
      supabase.from('pelanggan').select('*').order('nama'),
      supabase
        .from('penjualan')
        .select('*, pelanggan(nama), item_penjualan(*, barang(nama, satuan))')
        .order('tanggal', { ascending: false })
        .limit(30),
    ]);
    setBarangList(b || []);
    setPelangganList(p || []);
    setRiwayat(r || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const tambahItem = () => {
    const item = barangList.find((b) => b.id === selectedBarang);
    if (!item || qty <= 0) return;
    if (qty > item.stok_tersisa) {
      alert(`Stok tidak cukup! Tersisa ${item.stok_tersisa} ${item.satuan}`);
      return;
    }
    const existing = keranjang.find((k) => k.barang_id === item.id);
    if (existing) {
      if (existing.jumlah + qty > item.stok_tersisa) {
        alert('Total jumlah melebihi stok tersedia!');
        return;
      }
      setKeranjang(keranjang.map((k) => (k.barang_id === item.id ? { ...k, jumlah: k.jumlah + qty } : k)));
    } else {
      setKeranjang([
        ...keranjang,
        {
          barang_id: item.id,
          nama: item.nama,
          satuan: item.satuan,
          harga_satuan: Number(item.harga_jual),
          jumlah: qty,
          diskon_item: 0,
        },
      ]);
    }
    setSelectedBarang('');
    setQty(1);
  };

  const subtotal = keranjang.reduce((sum, i) => sum + (i.harga_satuan * i.jumlah - i.diskon_item), 0);
  const totalAkhir = Math.max(subtotal - diskonTotal, 0);

  const simpanPenjualan = async () => {
    if (keranjang.length === 0) return;
    setLoading(true);
    const { error } = await supabase.rpc('proses_penjualan', {
      p_pelanggan_id: pelangganId || null,
      p_diskon_total: diskonTotal,
      p_metode_bayar: metodeBayar,
      p_items: keranjang.map(({ barang_id, jumlah, harga_satuan, diskon_item }) => ({
        barang_id,
        jumlah,
        harga_satuan,
        diskon_item,
      })),
    });

    setLoading(false);
    if (error) {
      alert('Gagal menyimpan transaksi: ' + error.message);
    } else {
      setKeranjang([]);
      setDiskonTotal(0);
      loadData();
    }
  };

  const batalkanTransaksi = async (id: string) => {
    if (!confirm('Batalkan transaksi ini? Stok barang akan dikembalikan otomatis.')) return;
    const { error } = await supabase.rpc('batalkan_penjualan', { p_penjualan_id: id });
    if (error) alert(error.message);
    else loadData();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold print:hidden">Transaksi Penjualan</h1>

      {/* Form Input Penjualan */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select value={selectedBarang} onChange={(e) => setSelectedBarang(e.target.value)} className="md:col-span-2 border rounded-lg px-3 py-2 text-sm">
            <option value="">-- Pilih Barang --</option>
            {barangList.map((b) => (
              <option key={b.id} value={b.id} disabled={b.stok_tersisa <= 0}>
                {b.kode} - {b.nama} (Stok: {b.stok_tersisa} {b.satuan}) - {formatRupiah(b.harga_jual)}
              </option>
            ))}
          </select>
          <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="border rounded-lg px-3 py-2 text-sm" placeholder="Jumlah" />
          <button onClick={tambahItem} className="bg-slate-800 hover:bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium flex items-center justify-center gap-1">
            <Plus className="w-4 h-4" /> Tambah Barang
          </button>
        </div>

        {keranjang.length > 0 && (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="p-2.5">Barang</th>
                  <th className="p-2.5">Harga</th>
                  <th className="p-2.5">Qty</th>
                  <th className="p-2.5">Subtotal</th>
                  <th className="p-2.5"></th>
                </tr>
              </thead>
              <tbody>
                {keranjang.map((item, idx) => (
                  <tr key={item.barang_id} className="border-b">
                    <td className="p-2.5 font-medium">{item.nama}</td>
                    <td className="p-2.5">{formatRupiah(item.harga_satuan)}</td>
                    <td className="p-2.5">{item.jumlah} {item.satuan}</td>
                    <td className="p-2.5 font-semibold">{formatRupiah(item.harga_satuan * item.jumlah)}</td>
                    <td className="p-2.5 text-right">
                      <button onClick={() => setKeranjang(keranjang.filter((_, i) => i !== idx))} className="text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Pelanggan (Opsional)</label>
            <select value={pelangganId} onChange={(e) => setPelangganId(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="">Umum</option>
              {pelangganList.map((p) => (
                <option key={p.id} value={p.id}>{p.nama}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Metode Pembayaran</label>
            <select value={metodeBayar} onChange={(e) => setMetodeBayar(e.target.value as any)} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="tunai">Tunai</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Diskon Total (Rp)</label>
            <input type="number" min={0} value={diskonTotal} onChange={(e) => setDiskonTotal(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Total Bayar</p>
            <p className="text-xl font-bold text-blue-700 mb-2">{formatRupiah(totalAkhir)}</p>
            <button onClick={simpanPenjualan} disabled={loading || keranjang.length === 0} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
              {loading ? 'Menyimpan...' : 'Simpan Transaksi'}
            </button>
          </div>
        </div>
      </div>

      {/* Nota Penjualan (FR-10) */}
      {notaAktif && (
        <div className="bg-white p-6 rounded-xl border-2 border-blue-600 max-w-md mx-auto">
          <div className="text-center border-b pb-3 mb-3">
            <h2 className="font-bold text-lg">NOTA PENJUALAN</h2>
            <p className="text-xs text-slate-500">{notaAktif.nomor} | {formatWaktuWIB(notaAktif.tanggal)}</p>
            <p className="text-xs">Pelanggan: {notaAktif.pelanggan?.nama || 'Umum'} ({notaAktif.metode_bayar.toUpperCase()})</p>
          </div>
          <div className="space-y-1 text-sm border-b pb-3 mb-3">
            {notaAktif.item_penjualan?.map((it: any) => (
              <div key={it.id} className="flex justify-between">
                <span>{it.barang?.nama} x{it.jumlah}</span>
                <span>{formatRupiah(it.harga_satuan * it.jumlah)}</span>
              </div>
            ))}
          </div>
          <div className="text-sm space-y-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatRupiah(notaAktif.subtotal)}</span></div>
            <div className="flex justify-between"><span>Diskon</span><span>-{formatRupiah(notaAktif.diskon)}</span></div>
            <div className="flex justify-between font-bold text-base pt-1"><span>TOTAL</span><span>{formatRupiah(notaAktif.total)}</span></div>
          </div>
          <div className="flex gap-2 mt-4 print:hidden">
            <button onClick={() => window.print()} className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm">Cetak / Simpan PDF</button>
            <button onClick={() => setNotaAktif(null)} className="px-4 py-2 border rounded-lg text-sm">Tutup</button>
          </div>
        </div>
      )}

      {/* Riwayat Penjualan (FR-09) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden print:hidden">
        <div className="p-4 border-b font-semibold">Riwayat Penjualan Terakhir</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-3">No. Nota</th>
                <th className="p-3">Waktu (WIB)</th>
                <th className="p-3">Pelanggan</th>
                <th className="p-3">Total</th>
                <th className="p-3">Bayar</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {riwayat.map((trx) => (
                <tr key={trx.id} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs">{trx.nomor}</td>
                  <td className="p-3 text-xs">{formatWaktuWIB(trx.tanggal)}</td>
                  <td className="p-3">{trx.pelanggan?.nama || 'Umum'}</td>
                  <td className="p-3 font-semibold">{formatRupiah(trx.total)}</td>
                  <td className="p-3 uppercase text-xs">{trx.metode_bayar}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${trx.status === 'selesai' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                      {trx.status}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    <button onClick={() => setNotaAktif(trx)} className="text-blue-600 hover:underline inline-flex items-center gap-1">
                      <Printer className="w-4 h-4" /> Nota
                    </button>
                    {trx.status === 'selesai' && (
                      <button onClick={() => batalkanTransaksi(trx.id)} className="text-red-600 hover:underline inline-flex items-center gap-1">
                        <XCircle className="w-4 h-4" /> Batal
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}