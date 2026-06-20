'use client';

import React, { useEffect, useState } from 'react';
import {
  Search,
  ShoppingCart,
  Calendar,
  Download,
  Eye,
  Plus,
  Filter,
  FileCheck
} from 'lucide-react';
import Link from 'next/link';
import { isSupabaseConfigured, supabase, mockDb } from '@/lib/supabase';

interface Transaksi {
  id: string;
  tanggal: string;
  supplier_id: string;
  supplier_name: string;
  user_name: string;
  total: number;
  status: 'draft' | 'confirmed' | 'verified';
  catatan: string;
  item_names?: string;
  item_count?: number;
}

export default function PembelianPage() {
  const [transactions, setTransactions] = useState<Transaksi[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchItemName, setSearchItemName] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);

    // Load active profile role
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
        const { data: sups } = await supabase.from('suppliers').select('id, nama');
        if (sups) setSuppliers(sups);

        // Fetch purchases
        const { data: txs } = await supabase
          .from('transaksi_pembelian')
          .select(`
            *,
            supplier_id (nama),
            user_id (nama),
            detail_pembelian (quantity, barang_id (nama))
          `)
          .order('tanggal', { ascending: false });

        if (txs) {
          const formatted: Transaksi[] = txs.map((t: any) => {
            const itemNames = t.detail_pembelian?.map((d: any) => d.barang_id?.nama).join(', ') || '';
            const itemCount = t.detail_pembelian?.length || 0;
            return {
              id: t.id,
              tanggal: t.tanggal,
              supplier_id: t.supplier_id?.id || '',
              supplier_name: t.supplier_id?.nama || 'N/A',
              user_name: t.user_id?.nama || 'N/A',
              total: Number(t.total),
              status: t.status,
              catatan: t.catatan || '',
              item_names: itemNames,
              item_count: itemCount
            };
          });
          setTransactions(formatted);
        }
      } else {
        const localSups = mockDb.get('suppliers', []);
        setSuppliers(localSups);

        const localTxs = mockDb.get('transaksi_pembelian', []);
        const localDetails = mockDb.get('detail_pembelian', []);

        const formatted = localTxs.map((t: any) => {
          const matchedDetails = localDetails.filter((d: any) => d.transaksi_id === t.id);
          const itemNames = matchedDetails.map((d: any) => d.barang_name).join(', ') || '';
          return {
            ...t,
            item_names: itemNames,
            item_count: matchedDetails.length
          };
        });
        setTransactions(formatted);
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

  // Filtering Logic
  const filteredTxs = transactions.filter((t) => {
    // 1. Date Range
    if (startDate && t.tanggal < startDate) return false;
    if (endDate && t.tanggal > endDate) return false;

    // 2. Supplier
    if (selectedSupplierId !== 'all' && t.supplier_id !== selectedSupplierId) return false;

    // 3. Status
    if (selectedStatus !== 'all' && t.status !== selectedStatus) return false;

    // 4. Search Item Name
    if (searchItemName && !t.item_names?.toLowerCase().includes(searchItemName.toLowerCase())) return false;

    return true;
  });

  // Export to Excel / CSV
  const handleExportExcel = () => {
    let csv = 'data:text/csv;charset=utf-8,';
    csv += 'Tanggal,Supplier,Penginput,Total Pembelian,Status,Daftar Barang,Catatan\r\n';

    filteredTxs.forEach((t) => {
      const date = new Date(t.tanggal).toLocaleDateString('id-ID');
      const supplier = t.supplier_name.replace(/"/g, '""');
      const user = t.user_name.replace(/"/g, '""');
      const items = (t.item_names || '').replace(/"/g, '""');
      const notes = (t.catatan || '').replace(/"/g, '""');
      csv += `"${date}","${supplier}","${user}","${t.total}","${t.status}","${items}","${notes}"\r\n`;
    });

    const encodedUri = encodeURI(csv);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_Pembelian_Pia_Lenong_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper to load jsPDF dynamically from CDN
  const loadJsPDF = () => {
    return new Promise<any>((resolve) => {
      if (typeof window === 'undefined') return resolve(null);
      if ((window as any).jspdf) {
        resolve((window as any).jspdf);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      script.async = true;
      script.onload = () => resolve((window as any).jspdf);
      script.onerror = () => resolve(null);
      document.body.appendChild(script);
    });
  };

  // Export to PDF
  const handleExportPDF = async () => {
    try {
      const jspdfModule = await loadJsPDF();
      if (!jspdfModule) {
        alert('Gagal memuat library PDF. Periksa koneksi internet Anda.');
        return;
      }

      const { jsPDF } = jspdfModule;
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      // Header
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(180, 83, 9); // Amber-800
      doc.text('PIA LENONG JAKARTA', 20, 20);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text('Laporan Rekapitulasi Transaksi Pembelian Bahan Baku & Operasional', 20, 26);
      doc.text(`Periode: ${startDate || 'Awal'} s.d. ${endDate || 'Hari ini'}`, 20, 31);

      // Line
      doc.setDrawColor(200, 200, 200);
      doc.line(20, 36, 277, 36);

      // Table Header
      let currentY = 44;
      doc.setFillColor(245, 245, 244);
      doc.rect(20, currentY, 257, 8, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(50, 50, 50);
      doc.text('Tanggal', 22, currentY + 5);
      doc.text('Supplier', 50, currentY + 5);
      doc.text('Penginput', 100, currentY + 5);
      doc.text('Status', 140, currentY + 5);
      doc.text('Daftar Item', 170, currentY + 5);
      doc.text('Total Belanja', 275, currentY + 5, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      currentY += 8;

      let grandTotal = 0;

      filteredTxs.forEach((t) => {
        doc.line(20, currentY, 277, currentY);

        const dateStr = new Date(t.tanggal).toLocaleDateString('id-ID', { dateStyle: 'short' });
        doc.text(dateStr, 22, currentY + 5);
        doc.text(t.supplier_name, 50, currentY + 5);
        doc.text(t.user_name, 100, currentY + 5);
        doc.text(t.status.toUpperCase(), 140, currentY + 5);
        doc.text(t.item_names || '-', 170, currentY + 5, { maxWidth: 80 });
        doc.text(formatCurrency(t.total), 275, currentY + 5, { align: 'right' });

        grandTotal += t.total;
        currentY += 8;
      });

      doc.line(20, currentY, 277, currentY);

      // Grand Total Row
      currentY += 4;
      doc.setFont('helvetica', 'bold');
      doc.text('GRAND TOTAL:', 220, currentY);
      doc.setTextColor(180, 83, 9);
      doc.text(formatCurrency(grandTotal), 275, currentY, { align: 'right' });

      // Save file
      doc.save(`Laporan_Pembelian_Pia_Lenong_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (e) {
      console.error(e);
      alert('Gagal mendownload PDF');
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters panel */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-6 space-y-4">
        <h3 className="text-sm font-bold text-stone-800 flex items-center">
          <Filter className="h-4 w-4 text-stone-500 mr-2" /> Pencarian & Filter Transaksi
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-500 uppercase mb-1">Tanggal Mulai</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-1.5 text-sm text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-500 uppercase mb-1">Tanggal Selesai</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-1.5 text-sm text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-500 uppercase mb-1">Supplier</label>
            <select
              value={selectedSupplierId}
              onChange={(e) => setSelectedSupplierId(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="all">Semua Supplier</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.nama}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-500 uppercase mb-1">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="all">Semua Status</option>
              <option value="draft">Draft</option>
              <option value="confirmed">Confirmed</option>
              <option value="verified">Verified</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-stone-100">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-stone-500 uppercase mb-1">Cari Nama Barang</label>
            <div className="relative">
              <Search className="absolute left-3 top-2 h-4 w-4 text-stone-400" />
              <input
                type="text"
                placeholder="E.g., Tepung Terigu, Telur..."
                value={searchItemName}
                onChange={(e) => setSearchItemName(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          </div>
          <div className="flex items-end space-x-2">
            {(currentUser?.role === 'admin' || currentUser?.role === 'staf') && (
              <Link
                href="/pembelian/baru"
                className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shadow text-xs transition-colors"
              >
                <Plus className="h-4 w-4 mr-1" /> Catat Baru
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Table view */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
        </div>
      ) : filteredTxs.length === 0 ? (
        <div className="bg-white text-center py-12 px-4 rounded-xl border border-stone-200 shadow-sm">
          <p className="text-stone-500 font-medium">Tidak ada transaksi pembelian yang ditemukan.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Action Export Buttons */}
          <div className="flex justify-end space-x-2">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center justify-center px-3 py-1.5 border border-stone-350 bg-white hover:bg-stone-50 text-stone-800 font-bold rounded-lg shadow-sm text-xs"
            >
              <Download className="h-3.5 w-3.5 mr-1" /> Export CSV / Excel
            </button>
            <button
              onClick={handleExportPDF}
              className="inline-flex items-center justify-center px-3 py-1.5 border border-stone-350 bg-white hover:bg-stone-50 text-stone-800 font-bold rounded-lg shadow-sm text-xs"
            >
              <Download className="h-3.5 w-3.5 mr-1" /> Cetak PDF Rekap
            </button>
          </div>

          <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-stone-200 text-sm">
                <thead className="bg-stone-50">
                  <tr className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                    <th className="px-6 py-3 text-left">Tanggal</th>
                    <th className="px-6 py-3 text-left">Supplier</th>
                    <th className="px-6 py-3 text-left">Penginput (User)</th>
                    <th className="px-6 py-3 text-left">Item Belanja</th>
                    <th className="px-6 py-3 text-left">Total</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-stone-200 text-stone-700">
                  {filteredTxs.map((tx) => (
                    <tr key={tx.id} className="hover:bg-stone-50">
                      <td className="px-6 py-4 whitespace-nowrap font-medium text-stone-900">
                        {new Date(tx.tanggal).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">{tx.supplier_name}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{tx.user_name}</td>
                      <td className="px-6 py-4 max-w-[200px] truncate" title={tx.item_names}>
                        {tx.item_names || '-'} <span className="text-xs text-stone-400">({tx.item_count} item)</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap font-bold text-stone-850">
                        {formatCurrency(tx.total)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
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
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Link
                          href={`/pembelian/${tx.id}`}
                          className="inline-flex items-center text-amber-600 hover:text-amber-700 hover:bg-amber-50 px-2.5 py-1 rounded transition-colors"
                        >
                          <Eye className="h-4 w-4 mr-1" /> Rincian
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
