'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, formatTanggalWIB, formatWaktuWIB } from '@/lib/format';
import * as XLSX from 'xlsx';
import { FileSpreadsheet, Printer } from 'lucide-react';

export default function LaporanPage() {
  const supabase = createClient();
  const [tglMulai, setTglMulai] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
  });
  const [tglAkhir, setTglAkhir] = useState(() => new Date().toISOString().split('T')[0]);

  const [penjualan, setPenjualan] = useState<any[]>([]);
  const [biaya, setBiaya] = useState<any[]>([]);
  const [stok, setStok] = useState<any[]>([]);

  const loadLaporan = async () => {
    const startISO = `${tglMulai}T00:00:00+07:00`;
    const endISO = `${tglAkhir}T23:59:59+07:00`;

    const [{ data: p }, { data: b }, { data: s }] = await Promise.all([
      supabase
        .from('penjualan')
        .select('*, pelanggan(nama), item_penjualan(jumlah, harga_satuan, hpp_saat_jual, barang(nama))')
        .eq('status', 'selesai')
        .gte('tanggal', startISO)
        .lte('tanggal', endISO)
        .order('tanggal', { ascending: false }),
      supabase
        .from('biaya_operasional')
        .select('*, kategori_biaya(nama)')
        .gte('tanggal', tglMulai)
        .lte('tanggal', tglAkhir)
        .order('tanggal', { ascending: false }),
      supabase.from('v_stok_barang').select('*').order('nama'),
    ]);

    setPenjualan(p || []);
    setBiaya(b || []);
    setStok(s || []);
  };

  useEffect(() => {
    loadLaporan();
  }, [tglMulai, tglAkhir]);

  // Helper format tanggal filter YYYY-MM-DD menjadi DD/MM/YYYY sesuai standar PRD
  const formatPeriodeID = (yyyyMmDd: string) => {
    if (!yyyyMmDd) return '';
    const [tahun, bulan, hari] = yyyyMmDd.split('-');
    return `${hari}/${bulan}/${tahun}`;
  };

  const totalOmzet = penjualan.reduce((acc, p) => acc + Number(p.total), 0);
  const totalHPP = penjualan.reduce((acc, p) => {
    const hppTrx = (p.item_penjualan || []).reduce((s: number, it: any) => s + Number(it.hpp_saat_jual) * it.jumlah, 0);
    return acc + hppTrx;
  }, 0);
  const totalBiaya = biaya.reduce((acc, b) => acc + Number(b.nominal), 0);
  const labaBersih = totalOmzet - totalHPP - totalBiaya;

  const eksporExcel = () => {
    const wb = XLSX.utils.book_new();

    const sheetRingkasan = XLSX.utils.json_to_sheet([
      { Keterangan: 'Periode Laporan', Nilai: `${formatPeriodeID(tglMulai)} s/d ${formatPeriodeID(tglAkhir)}` },
      { Keterangan: 'Total Penjualan (Omzet)', Nilai: totalOmzet },
      { Keterangan: 'Total Harga Pokok Penjualan (HPP)', Nilai: totalHPP },
      { Keterangan: 'Total Biaya Operasional', Nilai: totalBiaya },
      { Keterangan: 'Laba Bersih Sederhana', Nilai: labaBersih },
    ]);

    const sheetPenjualan = XLSX.utils.json_to_sheet(
      penjualan.map((p) => ({
        Nomor: p.nomor,
        Tanggal: formatTanggalWIB(p.tanggal),
        Pelanggan: p.pelanggan?.nama || 'Umum',
        Metode: p.metode_bayar,
        Total: Number(p.total),
      }))
    );

    const sheetStok = XLSX.utils.json_to_sheet(
      stok.map((s) => ({
        Kode: s.kode,
        Nama_Barang: s.nama,
        Stok_Tersisa: s.stok_tersisa,
        Satuan: s.satuan,
        Harga_Beli_Rata2: Number(s.harga_beli),
        Nilai_Persediaan: Number(s.nilai_persediaan),
      }))
    );

    const sheetBiaya = XLSX.utils.json_to_sheet(
      biaya.map((b) => ({
        Tanggal: formatTanggalWIB(b.tanggal),
        Kategori: b.kategori_biaya?.nama,
        Catatan: b.catatan,
        Nominal: Number(b.nominal),
      }))
    );

    XLSX.utils.book_append_sheet(wb, sheetRingkasan, 'Ringkasan Laba');
    XLSX.utils.book_append_sheet(wb, sheetPenjualan, 'Penjualan');
    XLSX.utils.book_append_sheet(wb, sheetStok, 'Laporan Stok');
    XLSX.utils.book_append_sheet(wb, sheetBiaya, 'Biaya Operasional');

    XLSX.writeFile(wb, `Laporan_Toko_Gudang_${tglMulai}_${tglAkhir}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* HEADER KHUSUS VERSI CETAK / PDF (Hanya muncul saat print) */}
      <div className="hidden print:block border-b-2 border-slate-800 pb-3 mb-4">
        <h1 className="text-xl font-bold text-slate-900">LAPORAN PENJUALAN, STOK & BIAYA OPERASIONAL</h1>
        <p className="text-sm font-semibold text-slate-700 mt-1">
          Periode: {formatPeriodeID(tglMulai)} s/d {formatPeriodeID(tglAkhir)}
        </p>
        <p className="text-xs text-slate-500 mt-0.5">Dicetak pada: {formatWaktuWIB(new Date())}</p>
      </div>

      {/* HEADER TAMPILAN LAYAR (Disembunyikan saat print) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl font-bold">Laporan Toko & Gudang</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Periode aktif: <span className="font-semibold text-slate-700">{formatPeriodeID(tglMulai)} s/d {formatPeriodeID(tglAkhir)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={tglMulai}
            onChange={(e) => setTglMulai(e.target.value)}
            className="border rounded-lg px-3 py-1.5 text-sm bg-white"
          />
          <span className="text-sm">s/d</span>
          <input
            type="date"
            value={tglAkhir}
            onChange={(e) => setTglAkhir(e.target.value)}
            className="border rounded-lg px-3 py-1.5 text-sm bg-white"
          />
          <button
            onClick={eksporExcel}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" /> Ekspor Excel
          </button>
          <button
            onClick={() => window.print()}
            className="bg-slate-800 hover:bg-slate-900 text-white px-3.5 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Cetak / PDF
          </button>
        </div>
      </div>

      {/* Ringkasan Laba Sederhana (FR-24) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500">Total Penjualan</p>
          <p className="text-lg font-bold text-blue-700">{formatRupiah(totalOmzet)}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500">Harga Pokok (HPP)</p>
          <p className="text-lg font-bold text-slate-700">{formatRupiah(totalHPP)}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500">Biaya Operasional</p>
          <p className="text-lg font-bold text-rose-600">{formatRupiah(totalBiaya)}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500">Laba Bersih Sederhana</p>
          <p className={`text-lg font-bold ${labaBersih >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            {formatRupiah(labaBersih)}
          </p>
        </div>
      </div>

      {/* Rincian Penjualan Periode Terpilih (FR-21) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <div className="p-4 border-b font-semibold">
          Rincian Penjualan ({formatPeriodeID(tglMulai)} s/d {formatPeriodeID(tglAkhir)})
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="p-3">No. Nota</th>
              <th className="p-3">Tanggal</th>
              <th className="p-3">Pelanggan</th>
              <th className="p-3">Metode</th>
              <th className="p-3">Total</th>
            </tr>
          </thead>
          <tbody>
            {penjualan.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-4 text-center text-slate-400">Tidak ada transaksi penjualan pada periode ini.</td>
              </tr>
            ) : (
              penjualan.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs">{p.nomor}</td>
                  <td className="p-3">{formatTanggalWIB(p.tanggal)}</td>
                  <td className="p-3">{p.pelanggan?.nama || 'Umum'}</td>
                  <td className="p-3 uppercase text-xs">{p.metode_bayar}</td>
                  <td className="p-3 font-semibold">{formatRupiah(p.total)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Rincian Biaya Operasional Periode Terpilih (FR-23) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <div className="p-4 border-b font-semibold">
          Rincian Biaya Operasional ({formatPeriodeID(tglMulai)} s/d {formatPeriodeID(tglAkhir)})
        </div>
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
            {biaya.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-4 text-center text-slate-400">Tidak ada biaya operasional pada periode ini.</td>
              </tr>
            ) : (
              biaya.map((b) => (
                <tr key={b.id} className="border-b last:border-0">
                  <td className="p-3">{formatTanggalWIB(b.tanggal)}</td>
                  <td className="p-3 font-medium">{b.kategori_biaya?.nama}</td>
                  <td className="p-3 text-slate-600">{b.catatan || '-'}</td>
                  <td className="p-3 font-semibold text-rose-600">{formatRupiah(b.nominal)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Laporan Stok Saat Ini (FR-22) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <div className="p-4 border-b font-semibold">Laporan Persediaan & Nilai Stok Saat Ini</div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="p-3">Kode</th>
              <th className="p-3">Barang</th>
              <th className="p-3">Stok Saat Ini</th>
              <th className="p-3">Nilai Persediaan</th>
            </tr>
          </thead>
          <tbody>
            {stok.map((s) => (
              <tr key={s.id} className="border-b last:border-0">
                <td className="p-3 font-mono">{s.kode}</td>
                <td className="p-3">{s.nama}</td>
                <td className="p-3 font-bold">{s.stok_tersisa} {s.satuan}</td>
                <td className="p-3">{formatRupiah(s.nilai_persediaan)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}