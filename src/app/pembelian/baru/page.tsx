'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  PlusCircle,
  MinusCircle,
  ShoppingCart,
  FileCheck,
  ChevronLeft,
  UploadCloud,
  FileText
} from 'lucide-react';
import Link from 'next/link';
import { isSupabaseConfigured, supabase, mockDb } from '@/lib/supabase';

interface ItemRow {
  barang_id: string;
  quantity: number;
  harga_satuan: number;
}

export default function BaruPembelianPage() {
  const router = useRouter();
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [barangList, setBarangList] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Form inputs state
  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [catatan, setCatatan] = useState('');
  const [itemRows, setItemRows] = useState<ItemRow[]>([
    { barang_id: '', quantity: 1, harga_satuan: 0 }
  ]);

  // File Upload states
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [mockFiles, setMockFiles] = useState<{ name: string; size: number; mime: string }[]>([]);
  const [fileError, setFileError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);

    // Get current user profile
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
        const { data: sups } = await supabase.from('suppliers').select('id, nama').eq('aktif', true);
        if (sups) setSuppliers(sups);

        const { data: items } = await supabase.from('barang').select('id, nama, satuan').eq('aktif', true);
        if (items) setBarangList(items);
      } else {
        const localSups = mockDb.get('suppliers', []).filter((s: any) => s.aktif);
        setSuppliers(localSups);

        const localBarang = mockDb.get('barang', []).filter((b: any) => b.aktif);
        setBarangList(localBarang);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleAddItemRow = () => {
    setItemRows([...itemRows, { barang_id: '', quantity: 1, harga_satuan: 0 }]);
  };

  const handleRemoveItemRow = (index: number) => {
    if (itemRows.length === 1) return;
    setItemRows(itemRows.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof ItemRow, value: any) => {
    const updated = itemRows.map((row, i) => {
      if (i === index) {
        return { ...row, [field]: value };
      }
      return row;
    });
    setItemRows(updated);
  };

  // Upload validation client-side
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    if (!e.target.files) return;
    const files = Array.from(e.target.files);

    const maxBytes = 5 * 1024 * 1024; // 5MB limit
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];

    for (const f of files) {
      if (f.size > maxBytes) {
        setFileError(`File ${f.name} melebihi batas ukuran 5MB.`);
        return;
      }
      if (!validTypes.includes(f.type)) {
        setFileError(`File ${f.name} bukan format yang diizinkan (Hanya JPG, PNG, PDF).`);
        return;
      }
    }

    if (isSupabaseConfigured()) {
      setUploadedFiles([...uploadedFiles, ...files]);
    } else {
      // Mock files tracking
      const newMockFiles = files.map(f => ({
        name: f.name,
        size: f.size,
        mime: f.type
      }));
      setMockFiles([...mockFiles, ...newMockFiles]);
    }
  };

  const calculateTotal = () => {
    return itemRows.reduce((sum, row) => sum + (row.quantity * row.harga_satuan), 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedSupplierId) {
      alert('Silakan pilih supplier.');
      return;
    }

    for (const r of itemRows) {
      if (!r.barang_id) {
        alert('Silakan pilih barang untuk semua baris item.');
        return;
      }
      if (r.quantity <= 0) {
        alert('Kuantitas barang harus lebih besar dari 0.');
        return;
      }
    }

    const totalBill = calculateTotal();

    try {
      if (isSupabaseConfigured()) {
        const { data: newTx, error: txErr } = await supabase
          .from('transaksi_pembelian')
          .insert([{
            tanggal,
            supplier_id: selectedSupplierId,
            user_id: currentUser?.id,
            total: totalBill,
            status: 'draft',
            catatan
          }])
          .select()
          .single();

        if (txErr) throw txErr;

        // Insert purchase details
        const detailsToInsert = itemRows.map(row => ({
          transaksi_id: newTx.id,
          barang_id: row.barang_id,
          quantity: row.quantity,
          harga_satuan: row.harga_satuan
        }));

        await supabase.from('detail_pembelian').insert(detailsToInsert);

        // Upload files to Storage if any
        for (const file of uploadedFiles) {
          const fileExt = file.name.split('.').pop();
          const filePath = `${newTx.id}/${Math.random()}.${fileExt}`;
          const { data: uploadData, error: uploadErr } = await supabase.storage
            .from('transaction-proofs')
            .upload(filePath, file);

          if (uploadErr) throw uploadErr;

          // Save link record
          await supabase.from('nota_transaksi').insert([{
            transaksi_id: newTx.id,
            file_path: uploadData.path,
            file_name: file.name,
            mime_type: file.type,
            ukuran_bytes: file.size,
            uploaded_by: currentUser?.id
          }]);
        }

        // Save system audit log
        await supabase.from('audit_logs').insert([{
          user_name: currentUser?.nama || 'Staf',
          action: 'CREATE_PR',
          description: `Mencatat transaksi pembelian baru senilai Rp ${totalBill.toLocaleString()} (Status: Draft)`
        }]);

      } else {
        // Mock save
        const selectedSupObj = suppliers.find(s => s.id === selectedSupplierId);
        const newTxId = 't-' + Math.random().toString(36).substr(2, 9);
        const newTx = {
          id: newTxId,
          tanggal,
          supplier_id: selectedSupplierId,
          supplier_name: selectedSupObj?.nama || 'Supplier',
          user_id: currentUser?.id || 'u-staf',
          user_name: currentUser?.nama || 'Siti Aminah',
          total: totalBill,
          status: 'draft' as 'draft',
          catatan,
          created_at: new Date().toISOString()
        };

        // Save details
        const mockDetails = mockDb.get('detail_pembelian', []);
        itemRows.forEach((row) => {
          const matchingBarang = barangList.find(b => b.id === row.barang_id);
          mockDetails.push({
            id: 'd-' + Math.random().toString(36).substr(2, 9),
            transaksi_id: newTxId,
            barang_id: row.barang_id,
            barang_name: matchingBarang?.nama || 'Bahan',
            quantity: row.quantity,
            harga_satuan: row.harga_satuan,
            subtotal: row.quantity * row.harga_satuan
          });
        });
        mockDb.set('detail_pembelian', mockDetails);

        // Save files
        const mockNotas = mockDb.get('nota_transaksi', []);
        mockFiles.forEach((file) => {
          mockNotas.push({
            id: 'n-' + Math.random().toString(36).substr(2, 9),
            transaksi_id: newTxId,
            file_path: `nota_${newTxId}.jpg`,
            file_name: file.name,
            mime_type: file.mime,
            ukuran_bytes: file.size,
            uploaded_by: currentUser?.id || 'u-staf',
            created_at: new Date().toISOString()
          });
        });
        mockDb.set('nota_transaksi', mockNotas);

        // Save transaction
        const localTxs = mockDb.get('transaksi_pembelian', []);
        mockDb.set('transaksi_pembelian', [newTx, ...localTxs]);

        // Audit Log
        mockDb.addAuditLog(
          currentUser?.nama || 'Siti Aminah',
          'CREATE_PR',
          `Mencatat transaksi draft pembelian baru senilai Rp ${totalBill.toLocaleString()}`
        );
      }

      alert('Transaksi pembelian berhasil disimpan sebagai DRAFT!');
      router.push('/pembelian');
    } catch (e: any) {
      alert(e.message || 'Gagal menyimpan transaksi');
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(value);
  };

  return (
    <div className="space-y-6">
      {/* Navigation Header */}
      <div className="flex items-center space-x-2 text-stone-500 text-xs font-bold uppercase print:hidden">
        <Link href="/pembelian" className="hover:text-stone-800 flex items-center">
          <ChevronLeft className="h-4 w-4 mr-1" /> Kembali ke Daftar
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column (Span 1): General Info & Upload */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-6 space-y-4 h-fit">
          <h3 className="text-base font-bold text-stone-850">Informasi Umum</h3>

          <div>
            <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Tanggal Transaksi *</label>
            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Pilih Supplier *</label>
            <select
              required
              value={selectedSupplierId}
              onChange={(e) => setSelectedSupplierId(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 focus:outline-none"
            >
              <option value="">-- Pilih Supplier --</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>{s.nama}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Catatan / Keterangan</label>
            <textarea
              placeholder="E.g., Belanja telur ayam bulanan untuk pia..."
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              rows={3}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 focus:outline-none"
            />
          </div>

          {/* Upload Section */}
          <div className="border-t border-stone-100 pt-4">
            <label className="block text-xs font-bold text-stone-600 uppercase mb-1">
              Upload Nota Pembelian (Maks 5MB)
            </label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed border-stone-300 bg-stone-50 rounded-xl relative hover:bg-stone-100 transition-colors">
              <div className="space-y-1 text-center">
                <UploadCloud className="mx-auto h-10 w-10 text-stone-400" />
                <div className="flex text-xs text-stone-600">
                  <span className="relative cursor-pointer bg-white rounded-md font-bold text-amber-700 hover:text-amber-800 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-amber-500">
                    Pilih File Nota
                    <input
                      type="file"
                      multiple
                      accept="image/*,application/pdf"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </span>
                </div>
                <p className="text-[10px] text-stone-400">JPG, PNG, PDF hingga 5MB</p>
              </div>
            </div>

            {fileError && (
              <p className="text-[11px] text-red-600 font-bold mt-2">{fileError}</p>
            )}

            {/* List of uploaded files */}
            {isSupabaseConfigured() ? (
              uploadedFiles.length > 0 && (
                <div className="mt-3 space-y-1 text-xs text-stone-500 bg-stone-50 p-2 rounded">
                  <p className="font-bold">File yang akan diunggah:</p>
                  {uploadedFiles.map((f, idx) => (
                    <p key={idx} className="truncate">• {f.name} ({(f.size/1024).toFixed(0)} KB)</p>
                  ))}
                </div>
              )
            ) : (
              mockFiles.length > 0 && (
                <div className="mt-3 space-y-1 text-xs text-stone-500 bg-stone-50 p-2 rounded">
                  <p className="font-bold">File yang akan diunggah (Mock):</p>
                  {mockFiles.map((f, idx) => (
                    <p key={idx} className="truncate">• {f.name} ({(f.size/1024).toFixed(0)} KB)</p>
                  ))}
                </div>
              )
            )}
          </div>
        </div>

        {/* Right Column (Span 2): Dynamic Items list */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-stone-200 shadow-sm p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-stone-850">Daftar Item Belanja</h3>
              <button
                type="button"
                onClick={handleAddItemRow}
                className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center"
              >
                <PlusCircle className="h-4 w-4 mr-1" /> Tambah Baris
              </button>
            </div>

            <div className="space-y-3">
              {itemRows.map((item, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row gap-3 items-end bg-stone-50 p-3 rounded-lg border border-stone-200">
                  <div className="flex-1 w-full">
                    <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Nama Barang</label>
                    <select
                      required
                      value={item.barang_id}
                      onChange={(e) => handleItemChange(idx, 'barang_id', e.target.value)}
                      className="w-full border border-stone-300 rounded-lg px-3 py-1.5 text-xs text-stone-900 focus:outline-none"
                    >
                      <option value="">-- Pilih Barang --</option>
                      {barangList.map(b => (
                        <option key={b.id} value={b.id}>{b.nama} ({b.satuan})</option>
                      ))}
                    </select>
                  </div>
                  <div className="w-24 w-full sm:w-24">
                    <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Jumlah</label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="0.01"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
                      className="w-full border border-stone-300 rounded-lg px-3 py-1 text-xs text-stone-900 focus:outline-none"
                    />
                  </div>
                  <div className="flex-1 w-full">
                    <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Harga Satuan (Rp)</label>
                    <input
                      type="number"
                      required
                      min="0"
                      placeholder="E.g. 15000"
                      value={item.harga_satuan || ''}
                      onChange={(e) => handleItemChange(idx, 'harga_satuan', Number(e.target.value))}
                      className="w-full border border-stone-300 rounded-lg px-3 py-1 text-xs text-stone-900 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveItemRow(idx)}
                    disabled={itemRows.length === 1}
                    className="text-stone-400 hover:text-red-600 disabled:opacity-50 p-1.5"
                  >
                    <MinusCircle className="h-5 w-5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-stone-100 pt-6 mt-6 space-y-4">
            {/* Bill Summary */}
            <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl flex justify-between items-center">
              <span className="font-bold text-stone-850 text-sm">Total Nilai Transaksi:</span>
              <span className="text-xl font-extrabold text-amber-700">
                {formatCurrency(calculateTotal())}
              </span>
            </div>

            <div className="flex justify-end space-x-3">
              <Link
                href="/pembelian"
                className="px-4 py-2 border border-stone-300 hover:bg-stone-50 rounded-lg font-semibold text-stone-700 text-xs flex items-center"
              >
                Batal
              </Link>
              <button
                type="submit"
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shadow text-xs"
              >
                Simpan Draft
              </button>
            </div>
          </div>
        </div>

      </form>
    </div>
  );
}
