'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Receipt,
  Database,
  FileBarChart,
  LogOut,
  Store,
  Sun,
  Moon,
} from 'lucide-react';

const MENU = [
  { href: '/', label: 'Dasbor', icon: LayoutDashboard },
  { href: '/penjualan', label: 'Penjualan', icon: ShoppingCart },
  { href: '/stok', label: 'Stok & Gudang', icon: Package },
  { href: '/biaya', label: 'Biaya Operasional', icon: Receipt },
  { href: '/master', label: 'Data Master', icon: Database },
  { href: '/laporan', label: 'Laporan', icon: FileBarChart },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [isDark, setIsDark] = useState(false);

  const applyTheme = (dark: boolean) => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
    setIsDark(dark);
  };

  useEffect(() => {
    const saved = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved === 'dark' || (!saved && prefersDark));
  }, []);

  const toggleTheme = () => {
    applyTheme(!isDark);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50/80 text-slate-800">
      {/* Sidebar Desktop / Topbar Mobile */}
      <aside className="w-full md:w-64 bg-white border-b md:border-r border-slate-200/80 flex flex-col justify-between print:hidden md:sticky md:top-0 md:h-screen">
        <div>
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                <Store className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-base tracking-tight text-slate-900 block leading-tight">
                  Toko & Gudang
                </span>
                <span className="text-[11px] text-slate-400 font-medium">Panel Admin</span>
              </div>
            </div>

            <div className="flex items-center gap-1 md:hidden">
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
                title={isDark ? 'Mode Terang' : 'Mode Gelap'}
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          <nav className="flex md:flex-col overflow-x-auto p-2.5 gap-1">
            {MENU.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:block p-3.5 border-t border-slate-100 space-y-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center justify-between w-full px-3.5 py-2.5 text-sm text-slate-700 hover:bg-slate-100 rounded-xl font-medium transition"
          >
            <span className="flex items-center gap-2.5">
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
              {isDark ? 'Mode Terang' : 'Mode Gelap'}
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">
              {isDark ? 'Dark' : 'Light'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 w-full px-3.5 py-2.5 text-sm text-rose-600 hover:bg-rose-50 rounded-xl font-medium transition"
          >
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
    </div>
  );
}