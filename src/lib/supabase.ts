import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mock-project.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'mock-key';

// Real Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Check if Supabase is properly configured
export const isSupabaseConfigured = () => {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_URL !== undefined &&
    process.env.NEXT_PUBLIC_SUPABASE_URL !== 'https://mock-project.supabase.co' &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== undefined
  );
};

// Local storage mock DB helper for offline/non-configured states
export const mockDb = {
  get: (key: string, defaultVal: any) => {
    if (typeof window === 'undefined') return defaultVal;
    const data = localStorage.getItem(`pialenong_${key}`);
    return data ? JSON.parse(data) : defaultVal;
  },
  set: (key: string, val: any) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(`pialenong_${key}`, JSON.stringify(val));
  },
  addAuditLog: (userName: string, action: string, description: string) => {
    if (typeof window === 'undefined') return;
    const logs = mockDb.get('audit_logs', []);
    const newLog = {
      id: Math.random().toString(36).substr(2, 9),
      user_name: userName,
      action,
      description,
      created_at: new Date().toISOString()
    };
    mockDb.set('audit_logs', [newLog, ...logs]);
  }
};

// Initialize Mock Databases (Only in client environment)
if (typeof window !== 'undefined') {
  // 1. Initial Users / Profiles
  if (!localStorage.getItem('pialenong_profiles')) {
    mockDb.set('profiles', [
      { id: 'u-admin', email: 'admin@mail.com', nama: 'Dina Kharisma', role: 'admin', aktif: true, created_at: new Date().toISOString() },
      { id: 'u-staf', email: 'staf@mail.com', nama: 'Siti Aminah', role: 'staf', aktif: true, created_at: new Date().toISOString() },
      { id: 'u-manajer', email: 'manajer@mail.com', nama: 'Budi Santoso', role: 'manajer', aktif: true, created_at: new Date().toISOString() }
    ]);
  }

  // 2. Initial Suppliers
  if (!localStorage.getItem('pialenong_suppliers')) {
    mockDb.set('suppliers', [
      { id: 's1', nama: 'Sembako Jaya', kontak: '081234567890', alamat: 'Jl. Raya Bogor No. 12', aktif: true, created_at: new Date().toISOString() },
      { id: 's2', nama: 'Toko Terigu Mandiri', kontak: '08234567890', alamat: 'Kawasan Industri Pulogadung Blok C', aktif: true, created_at: new Date().toISOString() },
      { id: 's3', nama: 'Distributor Mentega Premium', kontak: '081987654321', alamat: 'Jl. Merdeka No. 17, Bandung', aktif: true, created_at: new Date().toISOString() }
    ]);
  }

  // 3. Initial Barang
  if (!localStorage.getItem('pialenong_barang')) {
    mockDb.set('barang', [
      { id: 'b1', nama: 'Tepung Terigu Segitiga Biru', satuan: 'kg', kategori: 'bahan_baku', stok_saat_ini: 120.0, stok_minimum: 20.0, aktif: true, created_at: new Date().toISOString() },
      { id: 'b2', nama: 'Telur Ayam Negeri', satuan: 'kg', kategori: 'bahan_baku', stok_saat_ini: 15.0, stok_minimum: 25.0, aktif: true, created_at: new Date().toISOString() }, // Critical!
      { id: 'b3', nama: 'Gula Pasir Putih', satuan: 'kg', kategori: 'bahan_baku', stok_saat_ini: 80.0, stok_minimum: 15.0, aktif: true, created_at: new Date().toISOString() },
      { id: 'b4', nama: 'Mentega Premium Butter', satuan: 'kg', kategori: 'bahan_baku', stok_saat_ini: 35.0, stok_minimum: 10.0, aktif: true, created_at: new Date().toISOString() },
      { id: 'b5', nama: 'Kertas Kemasan Box Pia', satuan: 'dus', kategori: 'operasional', stok_saat_ini: 5.0, stok_minimum: 10.0, aktif: true, created_at: new Date().toISOString() } // Critical!
    ]);
  }

  // 4. Initial Transactions & details
  if (!localStorage.getItem('pialenong_transaksi_pembelian')) {
    const transactions = [
      {
        id: 't1',
        tanggal: '2026-06-15',
        supplier_id: 's1',
        supplier_name: 'Sembako Jaya',
        user_id: 'u-staf',
        user_name: 'Siti Aminah',
        total: 1150000,
        status: 'verified', // draft, confirmed, verified
        catatan: 'Belanja telur ayam negeri untuk stok dapur utama.',
        created_at: new Date(Date.now() - 3600000 * 48).toISOString()
      },
      {
        id: 't2',
        tanggal: '2026-06-19',
        supplier_id: 's2',
        supplier_name: 'Toko Terigu Mandiri',
        user_id: 'u-staf',
        user_name: 'Siti Aminah',
        total: 1400000,
        status: 'confirmed',
        catatan: 'Restok tepung terigu persiapan produksi akhir pekan.',
        created_at: new Date(Date.now() - 3600000 * 5).toISOString()
      },
      {
        id: 't3',
        tanggal: '2026-06-20',
        supplier_id: 's3',
        supplier_name: 'Distributor Mentega Premium',
        user_id: 'u-staf',
        user_name: 'Siti Aminah',
        total: 750000,
        status: 'draft',
        catatan: 'Draft belanja mentega premium butter.',
        created_at: new Date().toISOString()
      }
    ];
    mockDb.set('transaksi_pembelian', transactions);

    // Initial Details
    mockDb.set('detail_pembelian', [
      // For t1
      { id: 'd1', transaksi_id: 't1', barang_id: 'b2', barang_name: 'Telur Ayam Negeri', quantity: 50, harga_satuan: 23000, subtotal: 1150000 },
      // For t2
      { id: 'd2', transaksi_id: 't2', barang_id: 'b1', barang_name: 'Tepung Terigu Segitiga Biru', quantity: 100, harga_satuan: 14000, subtotal: 1400000 },
      // For t3
      { id: 'd3', transaksi_id: 't3', barang_id: 'b4', barang_name: 'Mentega Premium Butter', quantity: 10, harga_satuan: 75000, subtotal: 750000 }
    ]);

    // Initial Notas
    mockDb.set('nota_transaksi', [
      {
        id: 'n1',
        transaksi_id: 't1',
        file_path: 'nota_t1.jpg',
        file_name: 'nota_pembelian_telur_juni.jpg',
        mime_type: 'image/jpeg',
        ukuran_bytes: 1200500,
        uploaded_by: 'u-staf',
        created_at: new Date(Date.now() - 3600000 * 48).toISOString()
      },
      {
        id: 'n2',
        transaksi_id: 't2',
        file_path: 'nota_t2.jpg',
        file_name: 'nota_terigu_mandiri_juni.jpg',
        mime_type: 'image/jpeg',
        ukuran_bytes: 2300400,
        uploaded_by: 'u-staf',
        created_at: new Date(Date.now() - 3600000 * 5).toISOString()
      }
    ]);
  }

  // 5. Initial Audit Logs
  if (!localStorage.getItem('pialenong_audit_logs')) {
    mockDb.set('audit_logs', [
      { id: 'l1', user_name: 'System', action: 'INITIALIZE', description: 'Sistem Pembelian Pia Lenong v1.0 berhasil diaktifkan.', created_at: new Date(Date.now() - 3600000 * 96).toISOString() },
      { id: 'l2', user_name: 'Siti Aminah', action: 'CREATE_PR', description: 'Membuat transaksi pembelian t1 status draft.', created_at: new Date(Date.now() - 3600000 * 49).toISOString() },
      { id: 'l3', user_name: 'Siti Aminah', action: 'CONFIRM_PR', description: 'Mengonfirmasi transaksi t1 (draft -> confirmed). Stok bahan terupdate otomatis.', created_at: new Date(Date.now() - 3600000 * 48).toISOString() },
      { id: 'l4', user_name: 'Budi Santoso', action: 'VERIFY_PR', description: 'Memverifikasi transaksi t1 (confirmed -> verified) hasil belanja telur.', created_at: new Date(Date.now() - 3600000 * 47).toISOString() }
    ]);
  }
}
