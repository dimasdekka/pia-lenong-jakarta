'use client';

import React, { useEffect, useState } from 'react';
import {
  FileText,
  Calendar,
  Download,
  Filter,
  TrendingUp,
  Landmark,
  Layers,
  ArrowUpRight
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
}

export default function LaporanPage() {
  const [transactions, setTransactions] = useState<Transaksi[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [month, setMonth] = useState('all');
  const [selectedSupplierId, setSelectedSupplierId] = useState('all');
  const [reportSummary, setReportSummary] = useState({
    grandTotal: 0,
    txCount: 0,
    verifiedTotal: 0,
    confirmedTotal: 0
  });

  useEffect(() => {
    loadLaporanData();
  }, []);

  const loadLaporanData = async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const { data: sups } = await supabase.from('suppliers').select('id, nama');
        if (sups) setSuppliers(sups);

        const { data: txs } = await supabase
          .from('transaksi_pembelian')
          .select(`
            *,
            supplier_id (id, nama),
            user_id (nama),
            detail_pembelian (barang_id (nama))
          `)
          .order('tanggal', { ascending: false });

        if (txs) {
          const formatted = txs.map((t: any) => ({
            id: t.id,
            tanggal: t.tanggal,
            supplier_id: t.supplier_id?.id || '',
            supplier_name: t.supplier_id?.nama || 'N/A',
            user_name: t.user_id?.nama || 'N/A',
            total: Number(t.total),
            status: t.status,
            catatan: t.catatan || '',
            item_names: t.detail_pembelian?.map((d: any) => d.barang_id?.nama).join(', ') || ''
          }));
          setTransactions(formatted);
          calculateSummary(formatted);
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
            item_names: itemNames
          };
        });
        setTransactions(formatted);
        calculateSummary(formatted);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const calculateSummary = (list: Transaksi[]) => {
    // Only count confirmed and verified transactions towards actual financial reports
    const activeTxs = list.filter(t => t.status !== 'draft');
    const grandTotal = activeTxs.reduce((sum, t) => sum + t.total, 0);

    const verified = activeTxs.filter(t => t.status === 'verified').reduce((sum, t) => sum + t.total, 0);
    const confirmed = activeTxs.filter(t => t.status === 'confirmed').reduce((sum, t) => sum + t.total, 0);

    setReportSummary({
      grandTotal,
      txCount: activeTxs.length,
      verifiedTotal: verified,
      confirmedTotal: confirmed
    });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(value);
  };

  // Filter handler
  const filteredTxs = transactions.filter((t) => {
    if (t.status === 'draft') return false; // Ignore drafts in reporting

    if (selectedSupplierId !== 'all' && t.supplier_id !== selectedSupplierId) return false;

    if (month !== 'all') {
      const txMonth = new Date(t.tanggal).getMonth() + 1; // 1-12
      if (txMonth !== Number(month)) return false;
    }

    return true;
  });

  // Excel CSV exporter
  const handleExportCSV = () => {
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
    link.setAttribute('download', `Laporan_Keuangan_Pia_Lenong_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // jsPDF dynamic loader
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

  // PDF report downloader
  const handleExportPDF = async () => {
    try {
      const jspdfModule = await loadJsPDF();
      if (!jspdfModule) {
        alert('Gagal memuat library PDF. Periksa koneksi internet Anda.');
        return;
      }

      const { jsPDF } = jspdfModule;
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(180, 83, 9); // Amber-800
      doc.text('PIA LENONG JAKARTA', 20, 20);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text('Laporan Keuangan Rekapitulasi Pembelian', 20, 26);
      doc.text(`Unduh Laporan Tanggal: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`, 20, 31);

      doc.setDrawColor(200, 200, 200);
      doc.line(20, 35, 190, 35);

      // Total Summaries in PDF
      doc.setFont('helvetica', 'bold');
      doc.text('Ringkasan Keuangan:', 20, 44);
      doc.setFont('helvetica', 'normal');
      doc.text(`Total Pengeluaran Lunas: ${formatCurrency(filteredTxs.reduce((sum, t) => sum + t.total, 0))}`, 20, 50);
      doc.text(`Jumlah Transaksi Sukses: ${filteredTxs.length} Pembelian`, 20, 55);

      // Table Header
      let currentY = 65;
      doc.setFillColor(245, 245, 244);
      doc.rect(20, currentY, 170, 8, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(50, 50, 50);
      doc.text('Tanggal', 22, currentY + 5);
      doc.text('Supplier', 50, currentY + 5);
      doc.text('Status', 105, currentY + 5);
      doc.text('Total Belanja', 185, currentY + 5, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      currentY += 8;

      filteredTxs.forEach((t) => {
        doc.line(20, currentY, 190, currentY);

        const dateStr = new Date(t.tanggal).toLocaleDateString('id-ID', { dateStyle: 'short' });
        doc.text(dateStr, 22, currentY + 5);
        doc.text(t.supplier_name, 50, currentY + 5);
        doc.text(t.status.toUpperCase(), 105, currentY + 5);
        doc.text(formatCurrency(t.total), 185, currentY + 5, { align: 'right' });

        currentY += 8;
      });

      doc.line(20, currentY, 190, currentY);

      doc.save(`Laporan_Keuangan_Pia_Lenong_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (e) {
      console.error(e);
      alert('Gagal mendownload PDF');
    }
  };

  return (
    <div className="space-y-6">
      {/* Stat Summaries Row */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
          <p className="text-xs font-bold text-stone-500 uppercase tracking-wider">Total Laporan Pembelian</p>
          <p className="text-2xl font-extrabold text-stone-850 mt-1">{formatCurrency(reportSummary.grandTotal)}</p>
          <div className="text-[10px] text-stone-400 mt-1.5 flex items-center">
            <ArrowUpRight className="h-3 w-3 text-green-500 mr-1" />
            Dari {reportSummary.txCount} transaksi confirmed & verified.
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
          <p className="text-xs font-bold text-stone-500 uppercase tracking-wider">Total Terverifikasi (Verified)</p>
          <p className="text-2xl font-extrabold text-green-700 mt-1">{formatCurrency(reportSummary.verifiedTotal)}</p>
          <p className="text-[10px] text-stone-400 mt-1.5">• Audit closing selesai.</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
          <p className="text-xs font-bold text-stone-500 uppercase tracking-wider">Menunggu Verifikasi (Confirmed)</p>
          <p className="text-2xl font-extrabold text-blue-700 mt-1">{formatCurrency(reportSummary.confirmedTotal)}</p>
          <p className="text-[10px] text-stone-400 mt-1.5">• Menunggu review Manajer Finance.</p>
        </div>
      </div>

      {/* Filter Options */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-6 space-y-4">
        <h3 className="text-sm font-bold text-stone-800 flex items-center">
          <Filter className="h-4 w-4 text-stone-500 mr-2" /> Filter Laporan
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-500 uppercase mb-1">Bulan Transaksi</label>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-xs text-stone-900 focus:outline-none"
            >
              <option value="all">Semua Bulan</option>
              <option value="1">Januari</option>
              <option value="2">Februari</option>
              <option value="3">Maret</option>
              <option value="4">April</option>
              <option value="5">Mei</option>
              <option value="6">Juni</option>
              <option value="7">Juli</option>
              <option value="8">Agustus</option>
              <option value="9">September</option>
              <option value="10">Oktober</option>
              <option value="11">November</option>
              <option value="12">Desember</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-500 uppercase mb-1">Filter Supplier</label>
            <select
              value={selectedSupplierId}
              onChange={(e) => setSelectedSupplierId(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-xs text-stone-900 focus:outline-none"
            >
              <option value="all">Semua Supplier</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>{s.nama}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end space-x-2">
            <button
              onClick={handleExportCSV}
              className="flex-1 inline-flex items-center justify-center py-2 border border-stone-300 hover:bg-stone-50 rounded-lg font-bold text-xs shadow-sm bg-white"
            >
              <Download className="h-4 w-4 mr-1" /> Excel
            </button>
            <button
              onClick={handleExportPDF}
              className="flex-1 inline-flex items-center justify-center py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg shadow text-xs"
            >
              <Download className="h-4 w-4 mr-1" /> Cetak PDF
            </button>
          </div>
        </div>
      </div>

      {/* Periodic Table List */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
        </div>
      ) : filteredTxs.length === 0 ? (
        <div className="bg-white text-center py-12 px-4 rounded-xl border border-stone-200 shadow-sm">
          <p className="text-stone-500 font-medium">Tidak ada transaksi ditemukan untuk filter ini.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-stone-50 text-xs font-bold text-stone-500 uppercase">
              <tr>
                <th className="px-6 py-3 text-left">Tanggal</th>
                <th className="px-6 py-3 text-left">Supplier</th>
                <th className="px-6 py-3 text-left">Bahan Baku</th>
                <th className="px-6 py-3 text-left">Penginput (User)</th>
                <th className="px-6 py-3 text-center">Status</th>
                <th className="px-6 py-3 text-right">Total Belanja</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 bg-white text-stone-700">
              {filteredTxs.map((t) => (
                <tr key={t.id} className="hover:bg-stone-50">
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-stone-900">
                    {new Date(t.tanggal).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">{t.supplier_name}</td>
                  <td className="px-6 py-4 truncate max-w-[200px]" title={t.item_names}>{t.item_names || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{t.user_name}</td>
                  <td className="px-6 py-4 text-center whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold capitalize ${
                        t.status === 'verified' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-stone-850">
                    {formatCurrency(t.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
