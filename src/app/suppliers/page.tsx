'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Search, Edit2, CheckCircle, XCircle } from 'lucide-react';
import { isSupabaseConfigured, supabase, mockDb } from '@/lib/supabase';

interface Supplier {
  id: string;
  nama: string;
  kontak: string;
  alamat: string;
  aktif: boolean;
  created_at: string;
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Form Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nama: '',
    kontak: '',
    alamat: '',
    aktif: true
  });
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const { data } = await supabase
          .from('suppliers')
          .select('*')
          .order('nama', { ascending: true });
        if (data) setSuppliers(data as any);
      } else {
        const local = mockDb.get('suppliers', []);
        setSuppliers(local);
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
      kontak: '',
      alamat: '',
      aktif: true
    });
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (supplier: Supplier) => {
    setEditingId(supplier.id);
    setFormData({
      nama: supplier.nama,
      kontak: supplier.kontak || '',
      alamat: supplier.alamat || '',
      aktif: supplier.aktif
    });
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.nama) {
      setErrorMessage('Nama supplier wajib diisi');
      return;
    }

    try {
      if (isSupabaseConfigured()) {
        if (editingId) {
          await supabase
            .from('suppliers')
            .update(formData)
            .eq('id', editingId);
        } else {
          await supabase
            .from('suppliers')
            .insert([formData]);
        }
      } else {
        let updatedList = [...suppliers];
        if (editingId) {
          updatedList = updatedList.map(s =>
            s.id === editingId ? { ...s, ...formData } : s
          );
        } else {
          const newSupplier: Supplier = {
            id: Math.random().toString(36).substr(2, 9),
            ...formData,
            created_at: new Date().toISOString()
          };
          updatedList.push(newSupplier);
        }
        mockDb.set('suppliers', updatedList);
        setSuppliers(updatedList);
      }

      setIsModalOpen(false);
      loadSuppliers();
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menyimpan data');
    }
  };

  const filteredSuppliers = suppliers.filter(s =>
    s.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.alamat && s.alamat.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header and Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-5 w-5 text-stone-400" />
          <input
            type="text"
            placeholder="Cari nama supplier, alamat..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-stone-300 rounded-lg text-stone-900 bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-sm"
          />
        </div>
        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shadow transition-colors text-sm"
        >
          <Plus className="h-5 w-5 mr-1" /> Tambah Supplier
        </button>
      </div>

      {/* Main Table List */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="bg-white text-center py-12 px-4 rounded-xl border border-stone-200 shadow-sm">
          <p className="text-stone-500 font-medium">Tidak ada supplier yang ditemukan.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-stone-50 text-xs font-bold text-stone-500 uppercase">
              <tr>
                <th className="px-6 py-3 text-left">Nama Supplier</th>
                <th className="px-6 py-3 text-left">Kontak</th>
                <th className="px-6 py-3 text-left">Alamat</th>
                <th className="px-6 py-3 text-center">Status</th>
                <th className="px-6 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 bg-white text-stone-700">
              {filteredSuppliers.map((supplier) => (
                <tr key={supplier.id} className="hover:bg-stone-50">
                  <td className="px-6 py-4 font-semibold text-stone-900">{supplier.nama}</td>
                  <td className="px-6 py-4">{supplier.kontak || '-'}</td>
                  <td className="px-6 py-4">{supplier.alamat || '-'}</td>
                  <td className="px-6 py-4 text-center">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                        supplier.aktif ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {supplier.aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleOpenEditModal(supplier)}
                      className="p-1.5 text-stone-500 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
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
                {editingId ? 'Edit Supplier' : 'Tambah Supplier Baru'}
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
                <label className="block text-xs font-bold text-stone-600 uppercase mb-1">Nama Supplier *</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Toko Tepung Berkah"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 uppercase mb-1">Kontak (Nomor/Email)</label>
                <input
                  type="text"
                  placeholder="E.g., 0812xxxxxxxx atau sales@mail.com"
                  value={formData.kontak}
                  onChange={(e) => setFormData({ ...formData, kontak: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 uppercase mb-1">Alamat Lengkap</label>
                <textarea
                  placeholder="E.g., Jl. Raya Sudirman No. 5"
                  value={formData.alamat}
                  onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                  rows={2}
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="aktif"
                  checked={formData.aktif}
                  onChange={(e) => setFormData({ ...formData, aktif: e.target.checked })}
                  className="h-4 w-4 rounded border-stone-350 text-amber-600 focus:ring-amber-500"
                />
                <label htmlFor="aktif" className="text-xs font-bold text-stone-600 uppercase cursor-pointer">
                  Supplier Aktif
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
