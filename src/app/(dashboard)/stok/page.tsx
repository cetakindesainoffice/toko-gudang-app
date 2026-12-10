'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, formatWaktuWIB } from '@/lib/format';

export default function StokPage() {
  const supabase = createClient();
  const [tab, setTab] = useState<'sisa' | 'masuk' | 'keluar' | 'opname' | 'kartu'>('sisa');
  const [stokList, setStokList] = useState<any[]>([]);
  const [pemasokList, setPemasokList] = useState<any[]>([]);
  const [kartuStok, setKartuStok] = useState<any[]>([]);

  const [pemasokId, setPemasokId] = useState('');
  const [barangId, setBarangId] = useState('');
  const [jumlah, setJumlah] = useState(1);
  const [hargaBeli, setHargaBeli] = useState(0);
  const [alasan, setAlasan] = useState('');
  const [stokFisik, setStokFisik] = useState(0);

  const loadData = async () => {
    const [{ data: s }, { data: pm }, { data: ks }] = await Promise.all([
      supabase.from('v_stok_barang').select('*').order('nama'),
      supabase.from('pemasok').select('*').order('nama'),
      supabase.from('pergerakan_stok').select('*, barang(kode, nama, satuan)').order('tanggal', { ascending: false }).limit(50),
    ]);
    setStokList(s || []);
    setPemasokList(pm || []);
    setKartuStok(ks || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const simpanBarangMasuk = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.rpc('proses_barang_masuk', {
      p_pemasok_id: pemasokId || null,
      p_catatan: alasan || 'Barang masuk',
      p_items: [{ barang_id: barangId, jumlah, harga_beli: hargaBeli }],
    });
    if (error) alert(error.message);
    else {
      alert('Barang masuk tercatat & HPP rata-rata diperbarui.');
      setJumlah(1);
      setAlasan('');
      loadData();
    }
  };

  const simpanBarangKeluar = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = stokList.find((s) => s.id === barangId);
    if (!item || jumlah > item.stok_tersisa) return alert('Jumlah melebihi stok tersisa!');
    const { error } = await supabase.from('pergerakan_stok').insert({
      barang_id: barangId,
      jenis: 'keluar',
      jumlah: -Math.abs(jumlah),
      alasan: alasan || 'Rusak / Hilang / Retur',
    });
    if (error) alert(error.message);
    else {
      alert('Barang keluar tercatat.');
      setJumlah(1);
      setAlasan('');
      loadData();
    }
  };

  const simpanOpname = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = stokList.find((s) => s.id === barangId);
    if (!item) return;
    const selisih = stokFisik - item.stok_tersisa;
    if (selisih === 0) return alert('Stok fisik sudah sama dengan sistem.');
    const { error } = await supabase.from('pergerakan_stok').insert({
      barang_id: barangId,
      jenis: 'opname',
      jumlah: selisih,
      alasan: `Stok Opname (Sistem: ${item.stok_tersisa}, Fisik: ${stokFisik}) - ${alasan}`,
    });
    if (error) alert(error.message);
    else {
      alert(`Penyesuaian stok (${selisih > 0 ? '+' : ''}${selisih}) tersimpan.`);
      setAlasan('');
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Stok & Gudang</h1>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'sisa', label: 'Stok Tersisa' },
          { id: 'masuk', label: '+ Barang Masuk' },
          { id: 'keluar', label: '- Barang Keluar Non-Jual' },
          { id: 'opname', label: 'Stok Opname' },
          { id: 'kartu', label: 'Kartu Stok (Riwayat)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium ${tab === t.id ? 'bg-blue-600 text-white' : 'bg-white border text-slate-600'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'sisa' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-3">Kode</th>
                <th className="p-3">Nama Barang</th>
                <th className="p-3">Kategori</th>
                <th className="p-3">Stok Tersisa</th>
                <th className="p-3">HPP Rata-Rata</th>
                <th className="p-3">Nilai Persediaan</th>
              </tr>
            </thead>
            <tbody>
              {stokList.map((s) => (
                <tr key={s.id} className="border-b last:border-0">
                  <td className="p-3 font-mono">{s.kode}</td>
                  <td className="p-3 font-medium">{s.nama}</td>
                  <td className="p-3">{s.nama_kategori || '-'}</td>
                  <td className={`p-3 font-bold ${s.stok_tersisa <= s.stok_minimum ? 'text-red-600' : 'text-emerald-700'}`}>
                    {s.stok_tersisa} {s.satuan}
                  </td>
                  <td className="p-3">{formatRupiah(s.harga_beli)}</td>
                  <td className="p-3 font-semibold">{formatRupiah(s.nilai_persediaan)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'masuk' && (
        <form onSubmit={simpanBarangMasuk} className="bg-white p-5 rounded-xl border border-slate-200 max-w-lg space-y-4">
          <h2 className="font-semibold">Catat Barang Masuk (FR-11)</h2>
          <select value={pemasokId} onChange={(e) => setPemasokId(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm">
            <option value="">-- Pilih Pemasok (Opsional) --</option>
            {pemasokList.map((p) => (
              <option key={p.id} value={p.id}>{p.nama}</option>
            ))}
          </select>
          <select
            required
            value={barangId}
            onChange={(e) => {
              setBarangId(e.target.value);
              const found = stokList.find((x) => x.id === e.target.value);
              if (found) setHargaBeli(found.harga_beli);
            }}
            className="w-full border rounded-lg p-2.5 text-sm"
          >
            <option value="">-- Pilih Barang --</option>
            {stokList.map((b) => (
              <option key={b.id} value={b.id}>{b.kode} - {b.nama}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-500">Jumlah Masuk</label>
              <input type="number" min={1} required value={jumlah} onChange={(e) => setJumlah(Number(e.target.value))} className="w-full border rounded-lg p-2 text-sm" />
            </div>
            <div>
              <label className="text-xs text-slate-500">Harga Beli Satuan (Rp)</label>
              <input type="number" min={0} required value={hargaBeli} onChange={(e) => setHargaBeli(Number(e.target.value))} className="w-full border rounded-lg p-2 text-sm" />
            </div>
          </div>
          <input type="text" placeholder="Catatan / No. Surat Jalan" value={alasan} onChange={(e) => setAlasan(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" />
          <button type="submit" className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium">Simpan Barang Masuk</button>
        </form>
      )}

      {tab === 'keluar' && (
        <form onSubmit={simpanBarangKeluar} className="bg-white p-5 rounded-xl border border-slate-200 max-w-lg space-y-4">
          <h2 className="font-semibold">Catat Barang Keluar Non-Penjualan (FR-13)</h2>
          <select required value={barangId} onChange={(e) => setBarangId(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm">
            <option value="">-- Pilih Barang --</option>
            {stokList.map((b) => (
              <option key={b.id} value={b.id}>{b.nama} (Stok: {b.stok_tersisa})</option>
            ))}
          </select>
          <input type="number" min={1} required value={jumlah} onChange={(e) => setJumlah(Number(e.target.value))} className="w-full border rounded-lg p-2.5 text-sm" placeholder="Jumlah Keluar" />
          <input type="text" required placeholder="Alasan (Rusak, Hilang, Retur Pemasok, dll.)" value={alasan} onChange={(e) => setAlasan(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" />
          <button type="submit" className="w-full bg-rose-600 text-white py-2.5 rounded-lg text-sm font-medium">Simpan Barang Keluar</button>
        </form>
      )}

      {tab === 'opname' && (
        <form onSubmit={simpanOpname} className="bg-white p-5 rounded-xl border border-slate-200 max-w-lg space-y-4">
          <h2 className="font-semibold">Stok Opname (FR-16)</h2>
          <select
            required
            value={barangId}
            onChange={(e) => {
              setBarangId(e.target.value);
              const found = stokList.find((x) => x.id === e.target.value);
              if (found) setStokFisik(found.stok_tersisa);
            }}
            className="w-full border rounded-lg p-2.5 text-sm"
          >
            <option value="">-- Pilih Barang --</option>
            {stokList.map((b) => (
              <option key={b.id} value={b.id}>{b.nama} (Stok Sistem: {b.stok_tersisa})</option>
            ))}
          </select>
          <div>
            <label className="text-xs text-slate-500">Jumlah Stok Fisik Hasil Hitung</label>
            <input type="number" min={0} required value={stokFisik} onChange={(e) => setStokFisik(Number(e.target.value))} className="w-full border rounded-lg p-2.5 text-sm" />
          </div>
          <input type="text" placeholder="Keterangan selisih" value={alasan} onChange={(e) => setAlasan(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" />
          <button type="submit" className="w-full bg-amber-600 text-white py-2.5 rounded-lg text-sm font-medium">Simpan Penyesuaian Opname</button>
        </form>
      )}

      {tab === 'kartu' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-3">Waktu (WIB)</th>
                <th className="p-3">Barang</th>
                <th className="p-3">Jenis</th>
                <th className="p-3">Perubahan</th>
                <th className="p-3">Rujukan / Alasan</th>
              </tr>
            </thead>
            <tbody>
              {kartuStok.map((k) => (
                <tr key={k.id} className="border-b last:border-0">
                  <td className="p-3 text-xs">{formatWaktuWIB(k.tanggal)}</td>
                  <td className="p-3 font-medium">{k.barang?.nama}</td>
                  <td className="p-3 uppercase text-xs">{k.jenis}</td>
                  <td className={`p-3 font-bold ${k.jumlah > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {k.jumlah > 0 ? `+${k.jumlah}` : k.jumlah} {k.barang?.satuan}
                  </td>
                  <td className="p-3 text-slate-600">{k.rujukan_nomor ? `[${k.rujukan_nomor}] ` : ''}{k.alasan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}