'use client';

import React, { useEffect, useState } from 'react';
import { Package, Search, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react';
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

export default function StokPage() {
  const [barangList, setBarangList] = useState<Barang[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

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
          .eq('aktif', true)
          .order('nama', { ascending: true });
        if (data) setBarangList(data as any);
      } else {
        const local = mockDb.get('barang', []).filter((b: any) => b.aktif);
        setBarangList(local);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const getStockStatus = (barang: Barang) => {
    const current = Number(barang.stok_saat_ini);
    const min = Number(barang.stok_minimum);

    if (current <= min) {
      return {
        label: 'Kritis',
        colorClass: 'bg-red-100 text-red-800 border-red-200',
        barColor: 'bg-red-600',
        icon: AlertCircle
      };
    } else if (current < 20) {
      return {
        label: 'Perlu Beli',
        colorClass: 'bg-yellow-100 text-yellow-800 border-yellow-250',
        barColor: 'bg-yellow-500',
        icon: AlertTriangle
      };
    } else {
      return {
        label: 'Aman',
        colorClass: 'bg-green-100 text-green-800 border-green-200',
        barColor: 'bg-green-650',
        icon: CheckCircle
      };
    }
  };

  const filteredBarang = barangList.filter((b) =>
    b.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.kategori.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header and Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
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
      </div>

      {/* Main Stock Dashboard */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
        </div>
      ) : filteredBarang.length === 0 ? (
        <div className="bg-white text-center py-12 px-4 rounded-xl border border-stone-200 shadow-sm">
          <p className="text-stone-500 font-medium">Tidak ada barang yang ditemukan.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBarang.map((barang) => {
            const status = getStockStatus(barang);
            const StatusIcon = status.icon;
            const percentage = Math.min((Number(barang.stok_saat_ini) / (Number(barang.stok_minimum) * 3 || 100)) * 100, 100);

            return (
              <div
                key={barang.id}
                className={`bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow`}
              >
                <div className="p-5">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h4 className="font-bold text-stone-850 text-sm leading-tight">{barang.nama}</h4>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase tracking-wider block mt-1">
                        Kategori: {barang.kategori.replace('_', ' ')}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold capitalize border ${status.colorClass}`}
                    >
                      <StatusIcon className="h-3 w-3 mr-1" />
                      {status.label}
                    </span>
                  </div>

                  {/* Stock level indicators */}
                  <div className="mt-6 space-y-3">
                    <div className="flex justify-between text-xs font-semibold text-stone-600">
                      <span>Stok Saat Ini:</span>
                      <span className="font-bold text-stone-900">
                        {barang.stok_saat_ini} {barang.satuan}
                      </span>
                    </div>

                    {/* Progress Bar indicator */}
                    <div className="w-full bg-stone-100 border rounded-full h-2">
                      <div
                        className={`h-1.5 rounded-full ${status.barColor}`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>

                    <div className="flex justify-between text-[11px] text-stone-500 border-t pt-2">
                      <span>Batas Minimum:</span>
                      <span>
                        {barang.stok_minimum} {barang.satuan}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom warning badge alerts */}
                {barang.stok_saat_ini <= barang.stok_minimum && (
                  <div className="bg-red-50 text-red-800 text-[10px] font-bold px-5 py-2 border-t border-red-100 flex items-center">
                    <AlertCircle className="h-3.5 w-3.5 mr-1.5 text-red-650 flex-shrink-0" />
                    PERINGATAN: Kuantitas di bawah stok minimum. Butuh belanja bahan segera!
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
