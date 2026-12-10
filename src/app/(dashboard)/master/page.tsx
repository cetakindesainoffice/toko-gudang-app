'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah } from '@/lib/format';

export default function MasterPage() {
  const supabase = createClient();
  const [barang, setBarang] = useState<any[]>([]);
  const [kategori, setKategori] = useState<any[]>([]);
  const [pemasok, setPemasok] = useState<any[]>([]);
  const [pelanggan, setPelanggan] = useState<any[]>([]);

  const [form, setForm] = useState({
    kode: '',
    nama: '',
    kategori_id: '',
    satuan: 'pcs',
    harga_beli: 0,
    harga_jual: 0,
    stok_minimum: 5,
  });
  const [namaKat, setNamaKat] = useState('');
  const [namaPemasok, setNamaPemasok] = useState('');
  const [namaPelanggan, setNamaPelanggan] = useState('');

  const loadAll = async () => {
    const [{ data: b }, { data: k }, { data: pm }, { data: pl }] = await Promise.all([
      supabase.from('barang').select('*, kategori_barang(nama)').eq('aktif', true).order('nama'),
      supabase.from('kategori_barang').select('*').order('nama'),
      supabase.from('pemasok').select('*').order('nama'),
      supabase.from('pelanggan').select('*').order('nama'),
    ]);
    setBarang(b || []);
    setKategori(k || []);
    setPemasok(pm || []);
    setPelanggan(pl || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const simpanBarang = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('barang').insert({
      ...form,
      kategori_id: form.kategori_id || null,
    });
    if (error) alert(error.message);
    else {
      setForm({ kode: '', nama: '', kategori_id: '', satuan: 'pcs', harga_beli: 0, harga_jual: 0, stok_minimum: 5 });
      loadAll();
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Data Master</h1>

      {/* Form Tambah Barang (FR-02) */}
      <form onSubmit={simpanBarang} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <h2 className="font-semibold">Tambah Barang Baru</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input required placeholder="Kode Barang (SKU)" value={form.kode} onChange={(e) => setForm({ ...form, kode: e.target.value })} className="border rounded-lg p-2 text-sm" />
          <input required placeholder="Nama Barang" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} className="border rounded-lg p-2 text-sm" />
          <select value={form.kategori_id} onChange={(e) => setForm({ ...form, kategori_id: e.target.value })} className="border rounded-lg p-2 text-sm">
            <option value="">-- Kategori --</option>
            {kategori.map((k) => (
              <option key={k.id} value={k.id}>{k.nama}</option>
            ))}
          </select>
          <input required placeholder="Satuan (pcs/box/kg)" value={form.satuan} onChange={(e) => setForm({ ...form, satuan: e.target.value })} className="border rounded-lg p-2 text-sm" />
          <div>
            <label className="text-xs text-slate-500">Harga Beli Awal (Rp)</label>
            <input type="number" min={0} required value={form.harga_beli || ''} onChange={(e) => setForm({ ...form, harga_beli: Number(e.target.value) })} className="w-full border rounded-lg p-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500">Harga Jual (Rp)</label>
            <input type="number" min={0} required value={form.harga_jual || ''} onChange={(e) => setForm({ ...form, harga_jual: Number(e.target.value) })} className="w-full border rounded-lg p-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500">Stok Minimum</label>
            <input type="number" min={0} required value={form.stok_minimum} onChange={(e) => setForm({ ...form, stok_minimum: Number(e.target.value) })} className="w-full border rounded-lg p-2 text-sm" />
          </div>
          <div className="flex items-end">
            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-2 text-sm font-medium">Simpan Barang</button>
          </div>
        </div>
      </form>

      {/* Kategori, Pemasok, Pelanggan (FR-03) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
          <h3 className="font-semibold text-sm">Kategori Barang ({kategori.length})</h3>
          <div className="flex gap-2">
            <input value={namaKat} onChange={(e) => setNamaKat(e.target.value)} placeholder="Nama kategori" className="flex-1 border rounded-lg px-2.5 py-1.5 text-sm" />
            <button onClick={async () => { if (!namaKat) return; await supabase.from('kategori_barang').insert({ nama: namaKat }); setNamaKat(''); loadAll(); }} className="bg-slate-800 text-white px-3 rounded-lg text-xs">+</button>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
          <h3 className="font-semibold text-sm">Pemasok ({pemasok.length})</h3>
          <div className="flex gap-2">
            <input value={namaPemasok} onChange={(e) => setNamaPemasok(e.target.value)} placeholder="Nama pemasok" className="flex-1 border rounded-lg px-2.5 py-1.5 text-sm" />
            <button onClick={async () => { if (!namaPemasok) return; await supabase.from('pemasok').insert({ nama: namaPemasok }); setNamaPemasok(''); loadAll(); }} className="bg-slate-800 text-white px-3 rounded-lg text-xs">+</button>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
          <h3 className="font-semibold text-sm">Pelanggan ({pelanggan.length})</h3>
          <div className="flex gap-2">
            <input value={namaPelanggan} onChange={(e) => setNamaPelanggan(e.target.value)} placeholder="Nama pelanggan" className="flex-1 border rounded-lg px-2.5 py-1.5 text-sm" />
            <button onClick={async () => { if (!namaPelanggan) return; await supabase.from('pelanggan').insert({ nama: namaPelanggan }); setNamaPelanggan(''); loadAll(); }} className="bg-slate-800 text-white px-3 rounded-lg text-xs">+</button>
          </div>
        </div>
      </div>

      {/* Daftar Barang */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="p-3">Kode</th>
              <th className="p-3">Nama Barang</th>
              <th className="p-3">Kategori</th>
              <th className="p-3">Harga Beli</th>
              <th className="p-3">Harga Jual</th>
              <th className="p-3">Stok Min</th>
            </tr>
          </thead>
          <tbody>
            {barang.map((b) => (
              <tr key={b.id} className="border-b last:border-0">
                <td className="p-3 font-mono">{b.kode}</td>
                <td className="p-3 font-medium">{b.nama}</td>
                <td className="p-3">{b.kategori_barang?.nama || '-'}</td>
                <td className="p-3">{formatRupiah(b.harga_beli)}</td>
                <td className="p-3 font-semibold">{formatRupiah(b.harga_jual)}</td>
                <td className="p-3">{b.stok_minimum} {b.satuan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}