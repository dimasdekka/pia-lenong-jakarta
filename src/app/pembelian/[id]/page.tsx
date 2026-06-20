'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ChevronLeft,
  Calendar,
  User,
  Layers,
  FileCheck,
  CheckCircle,
  FileText,
  Printer,
  Download,
  AlertTriangle,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import Link from 'next/link';
import { isSupabaseConfigured, supabase, mockDb } from '@/lib/supabase';

interface DetailItem {
  id: string;
  barang_id: string;
  barang_name: string;
  barang_satuan?: string;
  quantity: number;
  harga_satuan: number;
  subtotal: number;
}

interface Nota {
  id: string;
  file_path: string;
  file_name: string;
  mime_type: string;
  ukuran_bytes: number;
  uploaded_by_name: string;
}

interface Transaksi {
  id: string;
  tanggal: string;
  supplier_id: string;
  supplier_name: string;
  supplier_address?: string;
  supplier_kontak?: string;
  user_id: string;
  user_name: string;
  total: number;
  status: 'draft' | 'confirmed' | 'verified';
  catatan: string;
  created_at: string;
}

export default function DetailPembelianPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [transaction, setTransaction] = useState<Transaksi | null>(null);
  const [items, setItems] = useState<DetailItem[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    loadDetailData();
  }, [id]);

  const loadDetailData = async () => {
    setLoading(true);

    // Get currentUser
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
        const { data: tx } = await supabase
          .from('transaksi_pembelian')
          .select(`
            *,
            supplier_id (nama, alamat, kontak),
            user_id (nama)
          `)
          .eq('id', id)
          .single();

        if (tx) {
          setTransaction({
            id: tx.id,
            tanggal: tx.tanggal,
            supplier_id: tx.supplier_id?.id || '',
            supplier_name: tx.supplier_id?.nama || 'N/A',
            supplier_address: tx.supplier_id?.alamat || '',
            supplier_kontak: tx.supplier_id?.kontak || '',
            user_id: tx.user_id?.id || '',
            user_name: tx.user_id?.nama || 'N/A',
            total: Number(tx.total),
            status: tx.status,
            catatan: tx.catatan || '',
            created_at: tx.created_at
          });

          // Fetch items
          const { data: detail } = await supabase
            .from('detail_pembelian')
            .select(`
              *,
              barang_id (nama, satuan)
            `)
            .eq('transaksi_id', id);

          if (detail) {
            setItems(detail.map((d: any) => ({
              id: d.id,
              barang_id: d.barang_id?.id || '',
              barang_name: d.barang_id?.nama || 'Bahan',
              barang_satuan: d.barang_id?.satuan || 'kg',
              quantity: Number(d.quantity),
              harga_satuan: Number(d.harga_satuan),
              subtotal: Number(d.subtotal)
            })));
          }

          // Fetch notas
          const { data: notasData } = await supabase
            .from('nota_transaksi')
            .select(`
              *,
              uploaded_by (nama)
            `)
            .eq('transaksi_id', id);

          if (notasData) {
            setNotas(notasData.map((n: any) => ({
              id: n.id,
              file_path: n.file_path,
              file_name: n.file_name,
              mime_type: n.mime_type,
              ukuran_bytes: Number(n.ukuran_bytes),
              uploaded_by_name: n.uploaded_by?.nama || 'Staf'
            })));
          }
        }
      } else {
        // Mock LocalStorage load
        const localTxs = mockDb.get('transaksi_pembelian', []);
        const tx = localTxs.find((t: any) => t.id === id);
        if (tx) {
          setTransaction(tx);

          const localDetails = mockDb.get('detail_pembelian', []);
          const matchedDetails = localDetails.filter((d: any) => d.transaksi_id === id);
          setItems(matchedDetails);

          const localNotas = mockDb.get('nota_transaksi', []);
          const matchedNotas = localNotas.filter((n: any) => n.transaksi_id === id);
          setNotas(matchedNotas);
        }
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleConfirmTransaction = async () => {
    if (!transaction) return;
    const confirmed = confirm('Apakah Anda yakin ingin mengonfirmasi transaksi ini? Tindakan ini akan meng-update stok barang otomatis.');
    if (!confirmed) return;

    try {
      if (isSupabaseConfigured()) {
        await supabase
          .from('transaksi_pembelian')
          .update({ status: 'confirmed' })
          .eq('id', id);

        // System trigger is handled on server side.
        await supabase.from('audit_logs').insert([{
          user_name: currentUser?.nama || 'Staf',
          action: 'CONFIRM_PR',
          description: `Mengonfirmasi transaksi ${transaction.request_number || transaction.id} (Draft -> Confirmed)`
        }]);
      } else {
        // Mock stocks update
        const mockStocks = mockDb.get('barang', []);
        items.forEach((item) => {
          const matchIdx = mockStocks.findIndex((b: any) => b.id === item.barang_id);
          if (matchIdx > -1) {
            mockStocks[matchIdx].stok_saat_ini = Number(mockStocks[matchIdx].stok_saat_ini) + item.quantity;
            mockStocks[matchIdx].last_updated = new Date().toISOString();
          }
        });
        mockDb.set('barang', mockStocks);

        // Update status in purchases
        const localTxs = mockDb.get('transaksi_pembelian', []);
        const updated = localTxs.map((t: any) =>
          t.id === id ? { ...t, status: 'confirmed' as const } : t
        );
        mockDb.set('transaksi_pembelian', updated);

        // Audit log
        mockDb.addAuditLog(
          currentUser?.nama || 'Siti Aminah',
          'CONFIRM_PR',
          `Mengonfirmasi transaksi draft ${transaction.id} dan memperbarui stok bahan otomatis`
        );
      }
      alert('Transaksi berhasil dikonfirmasi! Stok gudang telah diperbarui.');
      loadDetailData();
    } catch (e: any) {
      alert(e.message || 'Gagal mengonfirmasi transaksi');
    }
  };

  const handleVerifyTransaction = async () => {
    if (!transaction) return;
    const confirmed = confirm('Verifikasi bukti transaksi ini? Bukti fisik telah sesuai dengan data sistem.');
    if (!confirmed) return;

    try {
      if (isSupabaseConfigured()) {
        await supabase
          .from('transaksi_pembelian')
          .update({ status: 'verified' })
          .eq('id', id);

        await supabase.from('audit_logs').insert([{
          user_name: currentUser?.nama || 'Manajer',
          action: 'VERIFY_PR',
          description: `Memverifikasi transaksi ${transaction.request_number || transaction.id} (Confirmed -> Verified)`
        }]);
      } else {
        const localTxs = mockDb.get('transaksi_pembelian', []);
        const updated = localTxs.map((t: any) =>
          t.id === id ? { ...t, status: 'verified' as const } : t
        );
        mockDb.set('transaksi_pembelian', updated);

        // Audit log
        mockDb.addAuditLog(
          currentUser?.nama || 'Budi Santoso',
          'VERIFY_PR',
          `Memverifikasi transaksi confirmed ${transaction.id} untuk closing audit`
        );
      }
      alert('Transaksi berhasil diverifikasi oleh Manajer!');
      loadDetailData();
    } catch (e: any) {
      alert(e.message || 'Gagal memverifikasi transaksi');
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(value);
  };

  // Dynamic jsPDF Loader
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

  // Generate printable PDF
  const handleDownloadInvoicePDF = async () => {
    if (!transaction) return;
    setDownloadingPdf(true);
    try {
      const jspdfModule = await loadJsPDF();
      if (!jspdfModule) {
        alert('Gagal memuat library PDF. Periksa koneksi internet Anda.');
        setDownloadingPdf(false);
        return;
      }

      const { jsPDF } = jspdfModule;
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Brand Header
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(180, 83, 9); // Amber-800
      doc.text('PIA LENONG JAKARTA', 20, 20);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text('Produsen Kue Lenong Tradisional Premium & Bakery', 20, 25);
      doc.text('Kwitansi & Dokumentasi Internal Pengeluaran', 20, 29);

      // Line
      doc.setDrawColor(200, 200, 200);
      doc.line(20, 34, 190, 34);

      // Meta Invoice
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(50, 50, 50);
      doc.text(`ID TRANS: TX-${transaction.id.substr(0, 8).toUpperCase()}`, 130, 20);
      doc.setFont('helvetica', 'normal');
      doc.text(`Tanggal Bayar: ${new Date(transaction.tanggal).toLocaleDateString('id-ID', { dateStyle: 'long' })}`, 130, 25);
      doc.text(`Status: ${transaction.status.toUpperCase()}`, 130, 29);

      // Supplier / Creator info
      doc.setFont('helvetica', 'bold');
      doc.text('Dibayarkan Kepada (Supplier):', 20, 44);
      doc.setFont('helvetica', 'normal');
      doc.text(transaction.supplier_name, 20, 49);
      if (transaction.supplier_address) {
        doc.setFontSize(8);
        doc.text(transaction.supplier_address, 20, 53, { maxWidth: 70 });
      }

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('Dibuat / Diinput Oleh:', 110, 44);
      doc.setFont('helvetica', 'normal');
      doc.text(transaction.user_name, 110, 49);
      doc.setFontSize(9);
      doc.text('Pia Lenong Finance Team', 110, 53);

      // Items Table
      let currentY = 68;
      doc.setFillColor(245, 245, 244);
      doc.rect(20, currentY, 170, 8, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(50, 50, 50);
      doc.text('Nama Item', 22, currentY + 5);
      doc.text('Jumlah', 100, currentY + 5, { align: 'center' });
      doc.text('Harga Satuan', 140, currentY + 5, { align: 'right' });
      doc.text('Subtotal', 185, currentY + 5, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      currentY += 8;

      items.forEach((item) => {
        doc.line(20, currentY, 190, currentY);
        doc.text(item.barang_name, 22, currentY + 5, { maxWidth: 65 });
        doc.text(`${item.quantity} ${item.barang_satuan || 'kg'}`, 100, currentY + 5, { align: 'center' });
        doc.text(formatCurrency(item.harga_satuan), 140, currentY + 5, { align: 'right' });
        doc.text(formatCurrency(item.subtotal), 185, currentY + 5, { align: 'right' });
        currentY += 8;
      });

      doc.line(20, currentY, 190, currentY);

      // Total Box
      currentY += 5;
      doc.setFillColor(250, 250, 249);
      doc.rect(110, currentY, 80, 15, 'F');
      doc.setDrawColor(220, 220, 219);
      doc.rect(110, currentY, 80, 15, 'D');

      doc.setFont('helvetica', 'bold');
      doc.text('Total Lunas:', 114, currentY + 9);
      doc.setTextColor(180, 83, 9);
      doc.text(formatCurrency(transaction.total), 185, currentY + 9, { align: 'right' });

      // Signatures
      doc.setTextColor(80, 80, 80);
      currentY += 28;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('Yang Menyerahkan (Staf)', 45, currentY, { align: 'center' });
      doc.text('Menyetujui (Manajer/Owner)', 145, currentY, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.text(transaction.user_name, 45, currentY + 20, { align: 'center' });
      doc.text(transaction.status === 'verified' ? 'Budi Santoso' : '(Belum Diverifikasi)', 145, currentY + 20, { align: 'center' });

      doc.save(`invoice-TX-${transaction.id.substr(0, 8).toUpperCase()}.pdf`);
    } catch (e) {
      console.error(e);
      alert('Gagal mendownload PDF');
    }
    setDownloadingPdf(false);
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!transaction) {
    return (
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-8 text-center text-stone-500">
        <p className="font-medium">Transaksi tidak ditemukan.</p>
        <Link href="/pembelian" className="text-amber-700 underline text-xs font-bold mt-2 inline-block"> Kembali ke Daftar</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation and Top Actions */}
      <div className="flex items-center justify-between border-b pb-4 border-stone-200 print:hidden">
        <Link href="/pembelian" className="text-stone-500 hover:text-stone-800 text-xs font-bold uppercase flex items-center">
          <ChevronLeft className="h-4 w-4 mr-1" /> Kembali ke Daftar
        </Link>
        <div className="flex items-center space-x-2">
          {transaction.status !== 'draft' && (
            <button
              disabled={downloadingPdf}
              onClick={handleDownloadInvoicePDF}
              className="inline-flex items-center px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow transition-colors"
            >
              <Download className="h-3.5 w-3.5 mr-1" /> {downloadingPdf ? 'Downloading...' : 'Unduh Nota PDF'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column (Span 2): Invoice and items details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-8 relative">
            {/* Stamp Status Overlay */}
            <div className="absolute right-6 top-6 select-none opacity-20 transform rotate-12 print:opacity-40">
              <span
                className={`border-4 px-4 py-1.5 text-2xl font-extrabold uppercase rounded-lg ${
                  transaction.status === 'verified'
                    ? 'border-green-600 text-green-700'
                    : transaction.status === 'confirmed'
                    ? 'border-blue-600 text-blue-700'
                    : 'border-stone-500 text-stone-600'
                }`}
              >
                {transaction.status}
              </span>
            </div>

            {/* Invoice Header */}
            <div className="flex justify-between items-start border-b pb-6 border-stone-300">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-amber-800">PIA LENONG JAKARTA</h1>
                <p className="text-[10px] text-stone-500">Kwitansi & Dokumentasi Internal Pengeluaran</p>
              </div>
              <div className="text-right text-xs text-stone-600">
                <p className="font-bold text-stone-800">NO. TRANS: TX-{transaction.id.substr(0, 8).toUpperCase()}</p>
                <p className="text-[10px] text-stone-500 mt-1">
                  Tanggal: {new Date(transaction.tanggal).toLocaleDateString('id-ID', { dateStyle: 'long' })}
                </p>
              </div>
            </div>

            {/* Issuer & Receiver Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-sm text-stone-600 mt-6 pb-6 border-b border-stone-150">
              <div>
                <h3 className="text-xs font-bold uppercase text-stone-400 mb-2">Dibayarkan Kepada:</h3>
                <p className="font-bold text-stone-800">{transaction.supplier_name}</p>
                {transaction.supplier_address && (
                  <p className="text-xs mt-1 text-stone-500 leading-relaxed">{transaction.supplier_address}</p>
                )}
                {transaction.supplier_kontak && (
                  <p className="text-xs text-stone-500">Hub: {transaction.supplier_kontak}</p>
                )}
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase text-stone-400 mb-2">Penanggung Jawab (Staf):</h3>
                <p className="font-bold text-stone-850">{transaction.user_name}</p>
                <p className="text-xs text-stone-500">Pia Lenong Finance Team</p>
                {transaction.catatan && (
                  <div className="mt-3 p-2 bg-stone-50 border border-stone-200 rounded text-xs">
                    <span className="font-bold text-stone-700">Catatan:</span> {transaction.catatan}
                  </div>
                )}
              </div>
            </div>

            {/* Items Table */}
            <div className="mt-6">
              <h3 className="text-xs font-bold uppercase text-stone-400 mb-2">Daftar Belanja Bahan Baku</h3>
              <div className="border border-stone-300 rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-stone-200 text-sm">
                  <thead className="bg-stone-50">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-bold text-stone-600">Nama Item</th>
                      <th className="px-4 py-2.5 text-center font-bold text-stone-600">Jumlah</th>
                      <th className="px-4 py-2.5 text-right font-bold text-stone-600">Harga Satuan</th>
                      <th className="px-4 py-2.5 text-right font-bold text-stone-600">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-stone-50/50">
                        <td className="px-4 py-3 font-semibold text-stone-800">{item.barang_name}</td>
                        <td className="px-4 py-3 text-center text-stone-700">{item.quantity} {item.barang_satuan || 'kg'}</td>
                        <td className="px-4 py-3 text-right text-stone-700">{formatCurrency(item.harga_satuan)}</td>
                        <td className="px-4 py-3 text-right font-bold text-stone-850">
                          {formatCurrency(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bill Summary */}
            <div className="flex justify-end mt-6">
              <div className="w-full sm:w-80 bg-stone-50 rounded-xl p-4 border border-stone-200 text-sm flex justify-between font-extrabold text-stone-900">
                <span>Total Lunas:</span>
                <span className="text-amber-800">{formatCurrency(transaction.total)}</span>
              </div>
            </div>

            {/* Signatures */}
            {transaction.status !== 'draft' && (
              <div className="pt-8 mt-8 border-t border-dashed border-stone-300 grid grid-cols-2 gap-8 text-center text-xs text-stone-600">
                <div>
                  <p className="font-semibold mb-12">Staff Purchasing (Yang Menyerahkan)</p>
                  <p className="font-bold underline text-stone-800">{transaction.user_name}</p>
                </div>
                <div>
                  <p className="font-semibold mb-12">Manajer Finance (Menyetujui & Memverifikasi)</p>
                  <p className="font-bold underline text-stone-800">
                    {transaction.status === 'verified' ? 'Budi Santoso (Manajer)' : '(Menunggu Verifikasi)'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: SOP Workflow Status triggers & Uploaded notas */}
        <div className="space-y-6 print:hidden">

          {/* SOP Workflow Box */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-bold text-stone-850 flex items-center">
              <ShieldCheck className="h-4 w-4 text-amber-600 mr-1.5" /> Konfirmasi & Verifikasi SOP
            </h3>

            {/* Workflow Progression indicators */}
            <div className="space-y-3 text-xs text-stone-600">
              <div className="flex items-center space-x-2">
                <span className={`h-4 w-4 rounded-full flex items-center justify-center font-bold text-[10px] ${
                  transaction.status === 'draft' ? 'bg-amber-600 text-white' : 'bg-green-150 text-green-800'
                }`}>
                  {transaction.status === 'draft' ? '1' : '✓'}
                </span>
                <span className="font-semibold">Staf Pembelian membuat Draft</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`h-4 w-4 rounded-full flex items-center justify-center font-bold text-[10px] ${
                  transaction.status === 'confirmed' ? 'bg-amber-600 text-white' : transaction.status === 'verified' ? 'bg-green-150 text-green-800' : 'bg-stone-200 text-stone-500'
                }`}>
                  {transaction.status === 'verified' ? '✓' : '2'}
                </span>
                <span className="font-semibold">Konfirmasi Staf (Update Stok)</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`h-4 w-4 rounded-full flex items-center justify-center font-bold text-[10px] ${
                  transaction.status === 'verified' ? 'bg-amber-600 text-white' : 'bg-stone-200 text-stone-500'
                }`}>
                  3
                </span>
                <span className="font-semibold">Verifikasi Manajer Finance</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="pt-2 border-t border-stone-100 space-y-2">
              {transaction.status === 'draft' && (currentUser?.role === 'staf' || currentUser?.role === 'admin') && (
                <button
                  onClick={handleConfirmTransaction}
                  className="w-full inline-flex items-center justify-center py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow text-xs transition-colors"
                >
                  Konfirmasi Transaksi (Update Stok)
                </button>
              )}

              {transaction.status === 'confirmed' && (currentUser?.role === 'manajer' || currentUser?.role === 'admin') && (
                <button
                  onClick={handleVerifyTransaction}
                  className="w-full inline-flex items-center justify-center py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow text-xs transition-colors"
                >
                  Verifikasi Transaksi (Closing Audit)
                </button>
              )}

              {transaction.status === 'verified' && (
                <div className="bg-green-50 border border-green-200 text-green-850 p-3 rounded-lg text-xs font-semibold text-center">
                  Audit Selesai. Transaksi Telah Diverifikasi.
                </div>
              )}
            </div>
          </div>

          {/* Uploaded Files Gallery */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-bold text-stone-850 flex items-center">
              <FileText className="h-4 w-4 text-stone-500 mr-1.5" /> Nota / Bukti Digital ({notas.length})
            </h3>

            {notas.length === 0 ? (
              <p className="text-stone-400 text-xs text-center py-4 bg-stone-50 rounded-lg">Belum ada nota yang diunggah.</p>
            ) : (
              <div className="space-y-3">
                {notas.map((nota) => (
                  <div key={nota.id} className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs flex justify-between items-center">
                    <div className="overflow-hidden mr-2">
                      <p className="font-bold text-stone-800 truncate" title={nota.file_name}>
                        {nota.file_name}
                      </p>
                      <p className="text-[10px] text-stone-400 mt-0.5">
                        By {nota.uploaded_by_name} • {(nota.ukuran_bytes/1024).toFixed(0)} KB
                      </p>
                    </div>
                    <button
                      onClick={() => alert(`Mengunduh berkas nota: ${nota.file_name}`)}
                      className="p-1 text-amber-700 hover:text-amber-800 hover:bg-amber-50 rounded"
                      title="Download"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
