'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah } from '@/lib/format';
import { AlertTriangle, TrendingUp, Wallet, PackageCheck } from 'lucide-react';

export default function DasborPage() {
  const supabase = createClient();
  const [penjualanHariIni, setPenjualanHariIni] = useState(0);
  const [biayaBulanIni, setBiayaBulanIni] = useState(0);
  const [nilaiStok, setNilaiStok] = useState(0);
  const [stokMenipis, setStokMenipis] = useState<any[]>([]);

  useEffect(() => {
    async function loadSummary() {
      const now = new Date();
      const awalHari = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const awalBulan = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];

      const [{ data: jual }, { data: biaya }, { data: stok }] = await Promise.all([
        supabase.from('penjualan').select('total').eq('status', 'selesai').gte('tanggal', awalHari),
        supabase.from('biaya_operasional').select('nominal').gte('tanggal', awalBulan),
        supabase.from('v_stok_barang').select('*'),
      ]);

      setPenjualanHariIni((jual || []).reduce((acc, row) => acc + Number(row.total), 0));
      setBiayaBulanIni((biaya || []).reduce((acc, row) => acc + Number(row.nominal), 0));
      setNilaiStok((stok || []).reduce((acc, row) => acc + Number(row.nilai_persediaan), 0));
      setStokMenipis((stok || []).filter((item) => item.stok_tersisa <= item.stok_minimum));
    }
    loadSummary();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Dasbor Ringkas</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Ringkasan penjualan, biaya operasional, dan kondisi stok terkini.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Penjualan Hari Ini
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white num-tabular">
            {formatRupiah(penjualanHariIni)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Biaya Bulan Berjalan
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white num-tabular">
            {formatRupiah(biayaBulanIni)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Nilai Persediaan
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <PackageCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white num-tabular">
            {formatRupiah(nilaiStok)}
          </p>
        </div>
      </div>

      {/* Peringatan Stok Minimum */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-amber-50/50 dark:bg-amber-950/20">
          <div className="flex items-center gap-2.5 font-semibold text-amber-800 dark:text-amber-300 text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            Peringatan Barang di Bawah Stok Minimum
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 num-tabular">
            {stokMenipis.length} item
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 font-semibold">Kode</th>
                <th className="py-3 px-4 font-semibold">Nama Barang</th>
                <th className="py-3 px-4 font-semibold">Stok Tersisa</th>
                <th className="py-3 px-4 font-semibold">Stok Minimum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {stokMenipis.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 px-4 text-center text-slate-400 dark:text-slate-500">
                    Semua stok barang aman.
                  </td>
                </tr>
              ) : (
                stokMenipis.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-400">{item.kode}</td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{item.nama}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                        {item.stok_tersisa} {item.satuan}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                      {item.stok_minimum} {item.satuan}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}