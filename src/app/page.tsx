'use client';

import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  Users,
  ShoppingCart,
  FileCheck,
  AlertCircle,
  Clock,
  ArrowRight,
  Package,
  Layers,
  Activity,
  CheckCircle,
  FileText
} from 'lucide-react';
import Link from 'next/link';
import { isSupabaseConfigured, supabase, mockDb } from '@/lib/supabase';

interface Transaksi {
  id: string;
  tanggal: string;
  supplier_name: string;
  user_name: string;
  total: number;
  status: 'draft' | 'confirmed' | 'verified';
}

interface Barang {
  id: string;
  nama: string;
  satuan: string;
  kategori: string;
  stok_saat_ini: number;
  stok_minimum: number;
  aktif: boolean;
}

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalBulanIni: 0,
    totalTransaksi: 0,
    draftCount: 0,
    confirmedCount: 0,
    verifiedCount: 0,
    kritisCount: 0
  });
  const [recentTransactions, setRecentTransactions] = useState<Transaksi[]>([]);
  const [criticalBarang, setCriticalBarang] = useState<Barang[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    // Load profile role
    if (isSupabaseConfigured()) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
        setCurrentUser(profile);
      }
    } else {
      const session = localStorage.getItem('pialenong_active_session');
      if (session) setCurrentUser(JSON.parse(session));
    }

    try {
      if (isSupabaseConfigured()) {
        // Query Supabase
        const { data: txs } = await supabase
          .from('transaksi_pembelian')
          .select(`
            id, tanggal, total, status,
            supplier_id (nama),
            user_id (nama)
          `)
          .order('tanggal', { ascending: false });

        const { data: barangs } = await supabase
          .from('barang')
          .select('*')
          .eq('aktif', true);

        if (txs) {
          const formattedTxs: Transaksi[] = txs.map((t: any) => ({
            id: t.id,
            tanggal: t.tanggal,
            supplier_name: t.supplier_id?.nama || 'N/A',
            user_name: t.user_id?.nama || 'N/A',
            total: Number(t.total),
            status: t.status
          }));

          const confirmedAndVerified = formattedTxs.filter(t => t.status !== 'draft');
          const totalSpent = confirmedAndVerified.reduce((sum, t) => sum + t.total, 0);

          const draft = formattedTxs.filter(t => t.status === 'draft').length;
          const confirmed = formattedTxs.filter(t => t.status === 'confirmed').length;
          const verified = formattedTxs.filter(t => t.status === 'verified').length;

          // Critical stocks
          const criticals = barangs ? barangs.filter((b: any) => Number(b.stok_saat_ini) <= Number(b.stok_minimum)) : [];

          setStats({
            totalBulanIni: totalSpent,
            totalTransaksi: formattedTxs.length,
            draftCount: draft,
            confirmedCount: confirmed,
            verifiedCount: verified,
            kritisCount: criticals.length
          });

          setRecentTransactions(formattedTxs.slice(0, 5));
          setCriticalBarang(criticals as any);
        }
      } else {
        // Mock LocalStorage
        const localTxs = mockDb.get('transaksi_pembelian', []);
        const localBarang = mockDb.get('barang', []);

        const confirmedAndVerified = localTxs.filter((t: any) => t.status !== 'draft');
        const totalSpent = confirmedAndVerified.reduce((sum: number, t: any) => sum + Number(t.total), 0);

        const draft = localTxs.filter((t: any) => t.status === 'draft').length;
        const confirmed = localTxs.filter((t: any) => t.status === 'confirmed').length;
        const verified = localTxs.filter((t: any) => t.status === 'verified').length;

        const criticals = localBarang.filter((b: any) => Number(b.stok_saat_ini) <= Number(b.stok_minimum) && b.aktif);

        setStats({
          totalBulanIni: totalSpent,
          totalTransaksi: localTxs.length,
          draftCount: draft,
          confirmedCount: confirmed,
          verifiedCount: verified,
          kritisCount: criticals.length
        });

        setRecentTransactions(localTxs.slice(0, 5));
        setCriticalBarang(criticals);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(value);
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Brand Header */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-600 to-amber-800 p-6 md:p-8 text-white shadow-md">
        <h2 className="text-2xl md:text-3xl font-extrabold">Pia Lenong Jakarta</h2>
        <p className="mt-2 text-amber-100 max-w-xl text-sm leading-relaxed">
          Sistem Informasi Pembelian & Dokumentasi Bukti Transaksi. Dioptimalkan untuk Divisi Finance IT System Pia Lenong Jakarta.
        </p>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {/* Stat 1 */}
        <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm flex items-center">
          <div className="p-3 bg-amber-50 rounded-lg text-amber-600 mr-4">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-stone-500 uppercase tracking-wider">Total Pembelian (Dikonfirmasi)</p>
            <p className="text-2xl font-extrabold text-stone-850 mt-1">{formatCurrency(stats.totalBulanIni)}</p>
          </div>
        </div>

        {/* Stat 2 */}
        <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm flex items-center">
          <div className="p-3 bg-blue-50 rounded-lg text-blue-600 mr-4">
            <ShoppingCart className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-stone-500 uppercase tracking-wider">Total Transaksi</p>
            <div className="flex space-x-2 mt-1 items-baseline">
              <span className="text-2xl font-extrabold text-stone-850">{stats.totalTransaksi}</span>
              <span className="text-xs text-stone-500">
                ({stats.draftCount} Draft / {stats.confirmedCount} Confirm / {stats.verifiedCount} Verify)
              </span>
            </div>
          </div>
        </div>

        {/* Stat 3 */}
        <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm flex items-center">
          <div className="p-3 bg-red-50 rounded-lg text-red-650 mr-4">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-stone-500 uppercase tracking-wider">Stok Kritis / Perlu Beli</p>
            <div className="flex items-center mt-1">
              <p className="text-2xl font-extrabold text-red-700">{stats.kritisCount} Barang</p>
              {stats.kritisCount > 0 && (
                <span className="ml-2.5 inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800 animate-pulse">
                  Alert Stok!
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column (Span 2): Recent Transactions & Critical Stocks */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent Transactions */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-stone-800">Transaksi Terbaru</h3>
              <Link href="/pembelian" className="text-xs font-bold text-amber-700 hover:underline flex items-center">
                Lihat Semua <ArrowRight className="h-3 w-3 ml-1" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-stone-200">
                <thead>
                  <tr className="text-stone-500 text-xs font-bold uppercase border-b">
                    <th className="text-left py-2 pb-3">Tanggal</th>
                    <th className="text-left py-2 pb-3">Supplier</th>
                    <th className="text-left py-2 pb-3">Total Belanja</th>
                    <th className="text-left py-2 pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm text-stone-700">
                  {recentTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-6 text-stone-400">
                        Belum ada transaksi.
                      </td>
                    </tr>
                  ) : (
                    recentTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-stone-50/50">
                        <td className="py-3 font-medium">
                          {new Date(tx.tanggal).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                        </td>
                        <td className="py-3 text-stone-600">{tx.supplier_name}</td>
                        <td className="py-3 font-semibold text-stone-800">{formatCurrency(tx.total)}</td>
                        <td className="py-3">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              tx.status === 'verified'
                                ? 'bg-green-100 text-green-800'
                                : tx.status === 'confirmed'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-stone-150 text-stone-700'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Critical Stocks List */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
            <h3 className="text-base font-bold text-stone-850 mb-4 flex items-center">
              <Package className="h-5 w-5 text-red-650 mr-2" /> Monitor Bahan Baku Kritis
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-stone-200 text-sm">
                <thead className="bg-stone-50 text-xs font-bold text-stone-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Nama Bahan</th>
                    <th className="px-4 py-2.5 text-center">Stok Saat Ini</th>
                    <th className="px-4 py-2.5 text-center">Stok Minimum</th>
                    <th className="px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-150 text-stone-700">
                  {criticalBarang.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-4 text-green-600 font-semibold bg-green-50/30">
                        Semua stok bahan baku aman. Tidak ada bahan baku kritis.
                      </td>
                    </tr>
                  ) : (
                    criticalBarang.map((b) => (
                      <tr key={b.id} className="hover:bg-red-50/10">
                        <td className="px-4 py-3 font-semibold text-stone-800">{b.nama}</td>
                        <td className="px-4 py-3 text-center font-bold text-red-750">{b.stok_saat_ini} {b.satuan}</td>
                        <td className="px-4 py-3 text-center text-stone-500">{b.stok_minimum} {b.satuan}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-extrabold text-red-800 uppercase">
                            Kritis
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Quick Actions & Profile Panel */}
        <div className="space-y-6">
          {/* Quick actions panel */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
            <h3 className="text-base font-bold text-stone-800 mb-4">Aksi Cepat</h3>
            <div className="space-y-3">
              {(currentUser?.role === 'admin' || currentUser?.role === 'staf') && (
                <Link
                  href="/pembelian/baru"
                  className="flex items-center justify-between p-3 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold text-sm transition-all"
                >
                  <span>Catat Transaksi Pembelian</span>
                  <ShoppingCart className="h-4 w-4 text-amber-700" />
                </Link>
              )}
              <Link
                href="/pembelian"
                className="flex items-center justify-between p-3 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-700 font-bold text-sm transition-all"
              >
                <span>Daftar & Nota Transaksi</span>
                <FileCheck className="h-4 w-4 text-stone-500" />
              </Link>
              <Link
                href="/stok"
                className="flex items-center justify-between p-3 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-700 font-bold text-sm transition-all"
              >
                <span>Monitoring Stok Gudang</span>
                <Package className="h-4 w-4 text-stone-500" />
              </Link>
              {(currentUser?.role === 'admin' || currentUser?.role === 'manajer') && (
                <Link
                  href="/laporan"
                  className="flex items-center justify-between p-3 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-700 font-bold text-sm transition-all"
                >
                  <span>Laporan Pembelian & Cetak</span>
                  <FileText className="h-4 w-4 text-stone-500" />
                </Link>
              )}
            </div>
          </div>

          {/* Business Info Box */}
          <div className="bg-stone-900 text-stone-100 rounded-xl p-6 shadow-md border border-stone-850">
            <h4 className="font-extrabold flex items-center text-amber-400 text-sm">
              <CheckCircle className="h-4 w-4 mr-2" /> Ketentuan SOP Keuangan
            </h4>
            <div className="text-xs mt-3 leading-relaxed text-stone-300 space-y-2">
              <p>1. <strong>Staf Pembelian</strong> mencatat transaksi dalam status <code>draft</code> dan wajib mengunggah file nota pembelian asli.</p>
              <p>2. Setelah nota lengkap, ubah status menjadi <code>confirmed</code> untuk mengupdate stok barang otomatis.</p>
              <p>3. <strong>Manajer Finance</strong> memverifikasi data & nota belanja, lalu mengubah status menjadi <code>verified</code> untuk closing audit.</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
