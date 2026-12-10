'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, formatTanggalWIB } from '@/lib/format';

export default function BiayaPage() {
  const supabase = createClient();
  const [kategori, setKategori] = useState<any[]>([]);
  const [biayaList, setBiayaList] = useState<any[]>([]);
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().split('T')[0]);
  const [kategoriId, setKategoriId] = useState('');
  const [nominal, setNominal] = useState(0);
  const [catatan, setCatatan] = useState('');
  const [kategoriBaru, setKategoriBaru] = useState('');

  const loadData = async () => {
    const [{ data: k }, { data: b }] = await Promise.all([
      supabase.from('kategori_biaya').select('*').order('nama'),
      supabase.from('biaya_operasional').select('*, kategori_biaya(nama)').order('tanggal', { ascending: false }).limit(50),
    ]);
    setKategori(k || []);
    setBiayaList(b || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const simpanBiaya = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('biaya_operasional').insert({
      tanggal,
      kategori_biaya_id: kategoriId,
      nominal,
      catatan,
    });
    if (error) alert(error.message);
    else {
      setNominal(0);
      setCatatan('');
      loadData();
    }
  };

  const tambahKategori = async () => {
    if (!kategoriBaru.trim()) return;
    await supabase.from('kategori_biaya').insert({ nama: kategoriBaru.trim() });
    setKategoriBaru('');
    loadData();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Biaya Operasional</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={simpanBiaya} className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="font-semibold">Catat Biaya Baru (FR-17)</h2>
          <input type="date" required value={tanggal} onChange={(e) => setTanggal(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" />
          <select required value={kategoriId} onChange={(e) => setKategoriId(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm">
            <option value="">-- Pilih Kategori Biaya --</option>
            {kategori.map((k) => (
              <option key={k.id} value={k.id}>{k.nama}</option>
            ))}
          </select>
          <input type="number" min={0} required placeholder="Nominal (Rp)" value={nominal || ''} onChange={(e) => setNominal(Number(e.target.value))} className="w-full border rounded-lg p-2.5 text-sm" />
          <input type="text" placeholder="Catatan pengeluaran" value={catatan} onChange={(e) => setCatatan(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" />
          <button type="submit" className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium">Simpan Biaya</button>
        </form>

        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3 h-fit">
          <h2 className="font-semibold">Kelola Kategori Biaya (FR-18)</h2>
          <div className="flex gap-2">
            <input type="text" placeholder="Nama kategori baru" value={kategoriBaru} onChange={(e) => setKategoriBaru(e.target.value)} className="flex-1 border rounded-lg p-2 text-sm" />
            <button onClick={tambahKategori} className="bg-slate-800 text-white px-4 py-2 rounded-lg text-sm">Tambah</button>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            {kategori.map((k) => (
              <span key={k.id} className="px-3 py-1 bg-slate-100 rounded-full text-xs font-medium">{k.nama}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="p-3">Tanggal</th>
              <th className="p-3">Kategori</th>
              <th className="p-3">Catatan</th>
              <th className="p-3">Nominal</th>
            </tr>
          </thead>
          <tbody>
            {biayaList.map((b) => (
              <tr key={b.id} className="border-b last:border-0">
                <td className="p-3">{formatTanggalWIB(b.tanggal)}</td>
                <td className="p-3 font-medium">{b.kategori_biaya?.nama}</td>
                <td className="p-3 text-slate-600">{b.catatan || '-'}</td>
                <td className="p-3 font-semibold text-rose-600">{formatRupiah(b.nominal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}