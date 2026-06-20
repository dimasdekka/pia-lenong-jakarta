'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Package, Layers } from 'lucide-react';
import { isSupabaseConfigured, supabase, mockDb } from '@/lib/supabase';

interface Barang {
  id: string;
  nama: string;
  satuan: string;
  kategori: string;
  stok_saat_ini: number;
  stok_minimum: number;
  aktif: boolean;
  created_at: string;
}

export default function BarangPage() {
  const [barangList, setBarangList] = useState<Barang[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Form Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nama: '',
    satuan: 'kg',
    kategori: 'bahan_baku',
    stok_saat_ini: 0,
    stok_minimum: 0,
    aktif: true
  });
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    loadBarang();
  }, []);

  const loadBarang = async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const { data } = await supabase
          .from('barang')
          .select('*')
          .order('nama', { ascending: true });
        if (data) setBarangList(data as any);
      } else {
        const local = mockDb.get('barang', []);
        setBarangList(local);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleOpenAddModal = () => {
    setEditingId(null);
    setFormData({
      nama: '',
      satuan: 'kg',
      kategori: 'bahan_baku',
      stok_saat_ini: 0,
      stok_minimum: 0,
      aktif: true
    });
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (barang: Barang) => {
    setEditingId(barang.id);
    setFormData({
      nama: barang.nama,
      satuan: barang.satuan,
      kategori: barang.kategori,
      stok_saat_ini: Number(barang.stok_saat_ini),
      stok_minimum: Number(barang.stok_minimum),
      aktif: barang.aktif
    });
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.nama) {
      setErrorMessage('Nama barang wajib diisi');
      return;
    }

    try {
      if (isSupabaseConfigured()) {
        if (editingId) {
          await supabase
            .from('barang')
            .update(formData)
            .eq('id', editingId);
        } else {
          await supabase
            .from('barang')
            .insert([formData]);
        }
      } else {
        let updatedList = [...barangList];
        if (editingId) {
          updatedList = updatedList.map(b =>
            b.id === editingId ? { ...b, ...formData } : b
          );
          mockDb.addAuditLog('Admin', 'EDIT_BARANG', `Mengubah data barang: ${formData.nama}`);
        } else {
          const newBarang: Barang = {
            id: Math.random().toString(36).substr(2, 9),
            ...formData,
            created_at: new Date().toISOString()
          };
          updatedList.push(newBarang);
          mockDb.addAuditLog('Admin', 'CREATE_BARANG', `Mendaftarkan barang baru: ${formData.nama}`);
        }
        mockDb.set('barang', updatedList);
        setBarangList(updatedList);
      }

      setIsModalOpen(false);
      loadBarang();
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menyimpan data');
    }
  };

  const filteredBarang = barangList.filter(b =>
    b.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.kategori.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header and Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-5 w-5 text-stone-400" />
          <input
            type="text"
            placeholder="Cari nama barang, kategori..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-stone-300 rounded-lg text-stone-900 bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-sm"
          />
        </div>
        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shadow transition-colors text-sm"
        >
          <Plus className="h-5 w-5 mr-1" /> Tambah Barang
        </button>
      </div>

      {/* Main Table List */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
        </div>
      ) : filteredBarang.length === 0 ? (
        <div className="bg-white text-center py-12 px-4 rounded-xl border border-stone-200 shadow-sm">
          <p className="text-stone-500 font-medium">Tidak ada barang yang ditemukan.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-stone-50 text-xs font-bold text-stone-500 uppercase">
              <tr>
                <th className="px-6 py-3 text-left">Nama Barang</th>
                <th className="px-6 py-3 text-left">Kategori</th>
                <th className="px-6 py-3 text-center">Stok Sekarang</th>
                <th className="px-6 py-3 text-center">Stok Min</th>
                <th className="px-6 py-3 text-center">Status</th>
                <th className="px-6 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 bg-white text-stone-700">
              {filteredBarang.map((barang) => {
                const isLow = barang.stok_saat_ini <= barang.stok_minimum;
                return (
                  <tr key={barang.id} className="hover:bg-stone-50">
                    <td className="px-6 py-4 font-semibold text-stone-900">{barang.nama}</td>
                    <td className="px-6 py-4 capitalize">{barang.kategori.replace('_', ' ')}</td>
                    <td className="px-6 py-4 text-center font-bold">
                      {barang.stok_saat_ini} {barang.satuan}
                    </td>
                    <td className="px-6 py-4 text-center text-stone-500">
                      {barang.stok_minimum} {barang.satuan}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold uppercase ${
                          !barang.aktif
                            ? 'bg-stone-100 text-stone-600'
                            : isLow
                            ? 'bg-red-100 text-red-800 animate-pulse'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {!barang.aktif ? 'Nonaktif' : isLow ? 'Kritis' : 'Aman'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleOpenEditModal(barang)}
                        className="p-1.5 text-stone-500 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                        title="Edit"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900 bg-opacity-50">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-xl border border-stone-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-800">
                {editingId ? 'Edit Barang' : 'Tambah Barang Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-stone-400 hover:text-stone-600">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMessage && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                  {errorMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-stone-600 uppercase mb-1">Nama Barang *</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Tepung Terigu Kunci Biru"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-stone-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-600 uppercase mb-1">Satuan</label>
                  <select
                    value={formData.satuan}
                    onChange={(e) => setFormData({ ...formData, satuan: e.target.value })}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 text-stone-900 focus:outline-none"
                  >
                    <option value="kg">kg (Kilogram)</option>
                    <option value="liter">liter</option>
                    <option value="pcs">pcs (Biji)</option>
                    <option value="dus">dus (Box)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 uppercase mb-1">Kategori</label>
                  <select
                    value={formData.kategori}
                    onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 text-stone-900 focus:outline-none"
                  >
                    <option value="bahan_baku">Bahan Baku</option>
                    <option value="operasional">Operasional</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-600 uppercase mb-1">Stok Awal</label>
                  <input
                    type="number"
                    step="0.01"
                    disabled={editingId !== null} // Only set initial stock on creation
                    value={formData.stok_saat_ini}
                    onChange={(e) => setFormData({ ...formData, stok_saat_ini: Number(e.target.value) })}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 text-stone-900 focus:outline-none disabled:bg-stone-50 disabled:text-stone-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 uppercase mb-1">Stok Minimum</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.stok_minimum}
                    onChange={(e) => setFormData({ ...formData, stok_minimum: Number(e.target.value) })}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 text-stone-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="aktif"
                  checked={formData.aktif}
                  onChange={(e) => setFormData({ ...formData, aktif: e.target.checked })}
                  className="h-4 w-4 rounded border-stone-350 text-amber-600 focus:ring-amber-500"
                />
                <label htmlFor="aktif" className="text-xs font-bold text-stone-600 uppercase cursor-pointer">
                  Barang Aktif
                </label>
              </div>

              <div className="border-t border-stone-200 pt-4 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-stone-300 hover:bg-stone-50 rounded-lg font-semibold text-stone-700 text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shadow text-xs"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
