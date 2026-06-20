# PRD — Sistem Informasi Pembelian dan Dokumentasi Bukti Transaksi
**Pia Lenong · Divisi Finance IT System · Jakarta**

| Atribut | Detail |
|---|---|
| Versi | v1.0 |
| Dibuat | Juni 2026 |
| Penulis | Dina Kharisma |
| Tech Stack | Next.js 14 · Supabase |
| Metode Pengembangan | Rapid Application Development (RAD) |
| Status | Draft |

---

## Daftar Isi

1. [Ringkasan Eksekutif](#1-ringkasan-eksekutif)
2. [Latar Belakang dan Masalah](#2-latar-belakang-dan-masalah)
3. [Tujuan Produk](#3-tujuan-produk)
4. [Pengguna dan Peran](#4-pengguna-dan-peran)
5. [Use Case](#5-use-case)
6. [Fitur dan Prioritas](#6-fitur-dan-prioritas)
7. [Arsitektur dan Tech Stack](#7-arsitektur-dan-tech-stack)
8. [Skema Database](#8-skema-database)
9. [Rancangan Antarmuka](#9-rancangan-antarmuka)
10. [Timeline dan Tahapan RAD](#10-timeline-dan-tahapan-rad)
11. [Pengujian — Black Box Testing](#11-pengujian--black-box-testing)
12. [Risiko dan Mitigasi](#12-risiko-dan-mitigasi)

---

## 1. Ringkasan Eksekutif

Sistem ini dibangun untuk menggantikan keterbatasan modul *purchase* pada sistem **SISNPL** yang berjalan saat ini di Pia Lenong — sebuah usaha produksi kue pia tradisional Betawi di Jakarta. Sistem lama hanya mencatat nama barang dan harga; tidak ada pencatatan quantity, tidak ada arsip nota digital.

| Metrik | Nilai |
|---|---|
| Modul utama | 5 (Pembelian, Stok, Nota, Laporan, Auth) |
| Pengguna target | 3 peran (Admin, Staf Pembelian, Manajer) |
| Estimasi durasi pengembangan | 8 minggu (4 fase RAD) |
| Tech stack utama | Next.js 14 + Supabase |

---

## 2. Latar Belakang dan Masalah

### 2.1 Kondisi Sistem Saat Ini (SISNPL)

Divisi Finance IT System Pia Lenong menggunakan sistem informasi bernama **SISNPL** untuk mencatat berbagai transaksi keuangan. Meskipun sudah berjalan, hasil observasi selama periode kerja praktik menemukan beberapa keterbatasan kritis pada modul *purchase*:

**Masalah Kritis:**

- **Tidak ada pencatatan quantity** — Transaksi pembelian hanya mencatat nama barang dan harga. Data stok tidak bisa diperbarui otomatis; wajib stock opname manual yang membutuhkan waktu dan tenaga ekstra.
- **Nota pembelian fisik, terpisah dari sistem** — Bukti transaksi disimpan secara manual. Rawan hilang, rusak, dan sulit ditemukan saat audit berlangsung.

**Masalah Turunan:**

- **Monitoring stok tidak akurat** — Tanpa quantity, tidak ada dasar perhitungan stok otomatis. Keputusan pembelian berikutnya berdasarkan perkiraan manual.
- **Audit dan verifikasi lambat** — Pencocokan data sistem dengan bukti fisik membutuhkan waktu ekstra. Tidak ada arsip digital yang dapat dicari dengan cepat.
- **Laporan pembelian tidak lengkap** — Tidak ada rekap pembelian per periode yang memadai untuk pengambilan keputusan manajemen.

### 2.2 Dampak Bisnis

Kondisi di atas berdampak langsung pada operasional Pia Lenong:

1. Staf harus melakukan pengecekan stok manual secara berkala (stock opname), membuang waktu produktif.
2. Proses verifikasi dan pencocokan transaksi dengan bukti fisik lebih lama dari seharusnya.
3. Manajemen tidak memiliki visibilitas real-time atas kondisi stok dan pengeluaran pembelian.
4. Risiko kehilangan dokumen bukti transaksi yang berimplikasi pada kelemahan pengendalian internal.

---

## 3. Tujuan Produk

Sistem ini dinyatakan berhasil apabila memenuhi tiga *outcome* berikut:

### Outcome 1 — Pencatatan Pembelian Lengkap
Setiap transaksi wajib mencakup: nama barang, quantity, harga satuan, subtotal, total, supplier, tanggal, dan staf yang menginput. Tidak boleh ada field kritis yang kosong saat transaksi dikonfirmasi.

### Outcome 2 — Nota Digital Terhubung ke Transaksi
Setiap transaksi pembelian memiliki satu atau lebih file nota (foto/scan) yang tersimpan di Supabase Storage dan dapat dibuka langsung dari halaman detail transaksi tanpa harus mencari arsip fisik.

### Outcome 3 — Stok Terupdate Otomatis
Setiap transaksi pembelian yang dikonfirmasi secara otomatis menambah jumlah stok barang bersangkutan di modul monitoring stok, tanpa input manual tambahan.

---

## 4. Pengguna dan Peran

| Peran | Deskripsi | Akses Utama |
|---|---|---|
| **Admin** | Staf IT / Finance yang mengelola master data sistem | Full akses: user, barang, supplier, semua modul |
| **Staf Pembelian** | Petugas yang melakukan transaksi pembelian harian | Input transaksi, upload nota, lihat stok |
| **Manajer** | Pimpinan Divisi Finance yang memantau dan audit | Semua laporan, dashboard, export, verifikasi |

---

## 5. Use Case

### 5.1 Staf Pembelian
- Login ke sistem
- Catat transaksi pembelian baru (dengan quantity)
- Upload foto/scan nota pembelian
- Lihat riwayat transaksi pembelian
- Cari transaksi berdasarkan filter
- Lihat kondisi stok barang

### 5.2 Manajer
- Lihat dashboard ringkasan pembelian
- Verifikasi transaksi yang diinput staf
- Buka dan unduh nota digital
- Cetak / export laporan pembelian ke PDF dan Excel
- Monitor stok semua barang secara real-time

### 5.3 Admin
- Kelola data pengguna (tambah, edit, nonaktifkan)
- Kelola master data barang (nama, satuan, kategori, stok minimum)
- Kelola master data supplier (nama, kontak, alamat)
- Atur stok awal barang saat pertama kali sistem digunakan
- Edit dan hapus transaksi (dengan pencatatan di activity log)
- Lihat activity log sistem

---

## 6. Fitur dan Prioritas

Prioritas menggunakan metode **MoSCoW**:
- `Must Have` — wajib ada di rilis pertama
- `Should Have` — penting, dapat menyusul di iterasi berikutnya
- `Nice to Have` — opsional, dikerjakan jika waktu memungkinkan

---

### 6.1 Modul Autentikasi

| Fitur | Deskripsi | Prioritas |
|---|---|---|
| Login email & password | Autentikasi via Supabase Auth. Session berbasis JWT. Redirect otomatis ke dashboard setelah login berhasil. | Must Have |
| Role-based access control (RBAC) | Tiga peran: Admin, Staf Pembelian, Manajer. Setiap halaman dan API route mengecek peran sebelum memberikan akses. | Must Have |
| Logout | Hapus session dan redirect ke halaman login. | Must Have |

---

### 6.2 Modul Pembelian

| Fitur | Deskripsi | Prioritas |
|---|---|---|
| Input transaksi pembelian baru | Form dengan field: tanggal, supplier, daftar item (barang + quantity + harga satuan), total otomatis, catatan. Mendukung multi-item dalam satu transaksi. | Must Have |
| Upload nota pembelian | Upload file gambar (JPG/PNG) atau PDF maksimal 5MB. Disimpan di Supabase Storage bucket privat. Satu transaksi bisa memiliki beberapa file nota. Preview thumbnail di halaman detail. | Must Have |
| Daftar dan riwayat transaksi | Tabel dengan kolom: tanggal, supplier, total, status, jumlah item. Dapat diurutkan dan dipaginasi. | Must Have |
| Pencarian dan filter transaksi | Filter berdasarkan: rentang tanggal, supplier, nama barang, status transaksi. Hasil ditampilkan real-time. | Must Have |
| Detail transaksi | Halaman lengkap satu transaksi: semua item dengan quantity, nota yang diunggah (bisa dibuka/diunduh), status, dan riwayat perubahan. | Must Have |
| Edit dan hapus transaksi | Hanya Admin dan Manajer. Perubahan quantity otomatis mengupdate stok. Riwayat perubahan dicatat di activity log. | Should Have |
| Konfirmasi transaksi | Staf mengubah status dari `draft` ke `confirmed`. Manajer mengubah ke `verified`. Pemicu update stok otomatis. | Must Have |

---

### 6.3 Modul Stok Barang

| Fitur | Deskripsi | Prioritas |
|---|---|---|
| Dashboard stok real-time | Tabel semua barang dengan kolom: stok saat ini, satuan, stok minimum, dan status (Aman / Perlu Beli / Kritis). Diupdate otomatis setiap ada transaksi dikonfirmasi. | Must Have |
| Alert stok minimum | Badge merah pada barang yang stoknya di bawah threshold minimum. Tampil di sidebar navigasi dan halaman stok. | Should Have |
| Riwayat mutasi stok per barang | Lihat seluruh pergerakan stok masuk pada setiap barang, lengkap dengan referensi ke transaksi pembelian yang bersangkutan. | Nice to Have |

---

### 6.4 Modul Laporan

| Fitur | Deskripsi | Prioritas |
|---|---|---|
| Laporan pembelian per periode | Rekap total pembelian per minggu/bulan. Dapat difilter per supplier atau kategori barang. | Must Have |
| Export laporan ke PDF | Generate file PDF laporan pembelian yang siap cetak untuk keperluan audit. | Should Have |
| Export laporan ke Excel | Generate file `.xlsx` laporan pembelian untuk analisis lebih lanjut oleh manajemen. | Should Have |
| Grafik tren pembelian | Visualisasi total pembelian per bulan dalam bentuk grafik garis atau batang di halaman laporan. | Nice to Have |

---

### 6.5 Modul Master Data

| Fitur | Deskripsi | Prioritas |
|---|---|---|
| CRUD data barang | Tambah, edit, nonaktifkan barang. Field: nama, satuan (kg/liter/pcs/dus), kategori (bahan baku/operasional), stok minimum. | Must Have |
| CRUD data supplier | Tambah, edit, nonaktifkan supplier. Field: nama, nomor kontak, alamat. | Must Have |
| Kelola pengguna | Admin dapat menambah pengguna baru, mengubah peran, dan menonaktifkan akun. | Must Have |

---

## 7. Arsitektur dan Tech Stack

### 7.1 Diagram Arsitektur (Ringkasan)

```
Browser (Next.js Client)
    ↕ React Server Components / Client Components
Next.js App Router (Vercel)
    ↕ Supabase JS Client (server-side)
Supabase
    ├── PostgreSQL Database  (data transaksi, barang, supplier)
    ├── Supabase Auth        (JWT session, RBAC)
    ├── Supabase Storage     (file nota pembelian, bucket privat)
    └── Row Level Security   (akses data per peran)
```

### 7.2 Stack Teknologi

| Layer | Teknologi | Keterangan |
|---|---|---|
| Frontend framework | Next.js 14 (App Router) | React Server Components + Client Components |
| Styling | Tailwind CSS + shadcn/ui | Komponen UI siap pakai, dark mode support |
| Database | Supabase (PostgreSQL) | Relasional, mendukung trigger untuk update stok |
| Autentikasi | Supabase Auth | JWT session, RBAC via user metadata |
| File storage | Supabase Storage | Bucket privat, akses via signed URL (1 jam) |
| API | Next.js Route Handlers | `/api/*` untuk operasi yang butuh validasi server-side |
| Validasi form | React Hook Form + Zod | Schema validation client dan server |
| Export PDF | jsPDF | Generate PDF di sisi client |
| Export Excel | xlsx (SheetJS) | Generate `.xlsx` di sisi client |
| Deployment | Vercel | Auto deploy dari GitHub, env vars via Vercel dashboard |

### 7.3 Keamanan

- Semua bucket Supabase Storage diatur **private**. File nota hanya bisa diakses via **signed URL** dengan durasi terbatas (1 jam).
- **Row Level Security (RLS)** aktif di semua tabel Supabase. Setiap query difilter berdasarkan `auth.uid()` dan peran pengguna.
- API route di Next.js memvalidasi session server-side sebelum memproses request apapun.
- Validasi tipe dan ukuran file dilakukan di client (React) dan server (API route) sebelum upload ke Storage.

---

## 8. Skema Database

Enam tabel utama di Supabase (PostgreSQL). Semua tabel menggunakan `uuid` sebagai primary key dan memiliki kolom `created_at` dengan default `now()`.

### 8.1 Tabel `profiles` (extend Supabase Auth)

```sql
CREATE TABLE profiles (
  id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama        text NOT NULL,
  role        text NOT NULL CHECK (role IN ('admin', 'staf', 'manajer')),
  aktif       boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);
```

### 8.2 Tabel `suppliers`

```sql
CREATE TABLE suppliers (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama        text NOT NULL,
  kontak      text,
  alamat      text,
  aktif       boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);
```

### 8.3 Tabel `barang`

```sql
CREATE TABLE barang (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama           text NOT NULL,
  satuan         text NOT NULL,            -- kg, liter, pcs, dus
  kategori       text NOT NULL,            -- bahan_baku, operasional
  stok_saat_ini  numeric NOT NULL DEFAULT 0,  -- diupdate otomatis via trigger
  stok_minimum   numeric NOT NULL DEFAULT 0,
  aktif          boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now()
);
```

### 8.4 Tabel `transaksi_pembelian`

```sql
CREATE TABLE transaksi_pembelian (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tanggal      date NOT NULL,
  supplier_id  uuid NOT NULL REFERENCES suppliers(id),
  user_id      uuid NOT NULL REFERENCES profiles(id),
  total        numeric NOT NULL DEFAULT 0,  -- dihitung otomatis dari detail
  status       text NOT NULL DEFAULT 'draft'
               CHECK (status IN ('draft', 'confirmed', 'verified')),
  catatan      text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
```

### 8.5 Tabel `detail_pembelian`

```sql
CREATE TABLE detail_pembelian (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaksi_id    uuid NOT NULL REFERENCES transaksi_pembelian(id) ON DELETE CASCADE,
  barang_id       uuid NOT NULL REFERENCES barang(id),
  quantity        numeric NOT NULL CHECK (quantity > 0),  -- wajib > 0
  harga_satuan    numeric NOT NULL CHECK (harga_satuan >= 0),
  subtotal        numeric GENERATED ALWAYS AS (quantity * harga_satuan) STORED,
  created_at      timestamptz NOT NULL DEFAULT now()
);
```

### 8.6 Tabel `nota_transaksi`

```sql
CREATE TABLE nota_transaksi (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaksi_id    uuid NOT NULL REFERENCES transaksi_pembelian(id) ON DELETE CASCADE,
  file_path       text NOT NULL,         -- path di Supabase Storage
  file_name       text NOT NULL,         -- nama file asli
  mime_type       text NOT NULL,         -- image/jpeg | image/png | application/pdf
  ukuran_bytes    bigint NOT NULL,
  uploaded_by     uuid NOT NULL REFERENCES profiles(id),
  created_at      timestamptz NOT NULL DEFAULT now()
);
```

### 8.7 PostgreSQL Trigger — Update Stok Otomatis

Trigger ini berjalan setiap kali status transaksi berubah menjadi `confirmed`, dan secara otomatis menambah `stok_saat_ini` pada tabel `barang` sesuai quantity yang dibeli.

```sql
CREATE OR REPLACE FUNCTION update_stok_on_confirm()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'confirmed' AND OLD.status = 'draft' THEN
    UPDATE barang
    SET stok_saat_ini = stok_saat_ini + dp.quantity
    FROM detail_pembelian dp
    WHERE dp.transaksi_id = NEW.id
      AND barang.id = dp.barang_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_stok
  AFTER UPDATE ON transaksi_pembelian
  FOR EACH ROW
  EXECUTE FUNCTION update_stok_on_confirm();
```

### 8.8 Relasi Antar Tabel (ERD Ringkasan)

```
profiles ──< transaksi_pembelian >── suppliers
                    │
                    ├──< detail_pembelian >── barang
                    │
                    └──< nota_transaksi
```

---

## 9. Rancangan Antarmuka

### 9.1 Struktur Halaman (Next.js App Router)

```
app/
├── (auth)/
│   └── login/              → Halaman login [PUBLIC]
├── (dashboard)/
│   ├── layout.tsx           → Shell navigasi + auth guard
│   ├── dashboard/           → Ringkasan & statistik utama [SEMUA PERAN]
│   ├── pembelian/
│   │   ├── page.tsx         → Daftar transaksi pembelian [SEMUA PERAN]
│   │   ├── baru/            → Form transaksi baru [STAF + ADMIN]
│   │   └── [id]/            → Detail transaksi + nota [SEMUA PERAN]
│   ├── stok/                → Monitoring stok barang [SEMUA PERAN]
│   ├── laporan/             → Laporan & export [MANAJER + ADMIN]
│   └── master/
│       ├── barang/          → CRUD data barang [ADMIN]
│       ├── supplier/        → CRUD data supplier [ADMIN]
│       └── pengguna/        → Kelola akun pengguna [ADMIN]
└── api/
    ├── pembelian/           → Route handlers transaksi
    ├── stok/                → Route handlers stok
    └── nota/upload/         → Route handler upload file
```

### 9.2 Komponen Utama per Halaman

**Dashboard** — Stat cards (total pembelian bulan ini, jumlah transaksi, barang stok kritis), tabel transaksi terbaru 5 baris, badge alert stok minimum.

**Pembelian / Daftar** — Tabel dengan kolom tanggal, supplier, total, status, jumlah item. Filter bar di atas tabel (rentang tanggal, supplier, status). Tombol "Transaksi Baru" di kanan atas.

**Pembelian / Form Baru** — Form dua kolom: sisi kiri informasi umum (tanggal, supplier, catatan), sisi kanan daftar item dinamis (tambah/hapus baris barang + quantity + harga). Total dihitung otomatis. Tombol upload nota di bagian bawah form.

**Pembelian / Detail** — Header transaksi (nomor, tanggal, supplier, status). Tabel item pembelian. Galeri thumbnail nota yang diunggah (klik untuk buka full view atau unduh). Tombol konfirmasi / verifikasi sesuai peran.

**Stok** — Tabel barang dengan indikator status berwarna (hijau/kuning/merah). Kolom: nama barang, satuan, stok saat ini, stok minimum, status.

**Laporan** — Filter periode (bulan/custom). Tabel rekap pembelian per periode. Grafik tren (opsional). Tombol export PDF dan Excel.

---

## 10. Timeline dan Tahapan RAD

| Fase | Minggu | Aktivitas |
|---|---|---|
| **1. Requirement Planning** | 1–2 | Wawancara staf Finance Pia Lenong · Analisis sistem SISNPL berjalan · Analisis PIECES · Identifikasi kebutuhan fungsional & non-fungsional · Finalisasi PRD |
| **2. User Design** | 3–4 | Perancangan Use Case Diagram & Activity Diagram · Perancangan ERD & skema database · Wireframe antarmuka utama · Review prototype dengan pengguna · Revisi berdasarkan feedback |
| **3. Construction** | 5–7 | Setup project Next.js 14 + Supabase · Implementasi Auth & RBAC · Implementasi modul Pembelian & upload nota · Implementasi modul Stok (trigger PostgreSQL) · Implementasi modul Laporan & export · Unit test & integrasi tiap modul |
| **4. Cutover** | 8 | Black box testing bersama pengguna · Perbaikan bug hasil testing · Input data awal (master barang, supplier, stok awal) · Pelatihan singkat staf · Serah terima & go-live |

---

## 11. Pengujian — Black Box Testing

Pengujian menggunakan metode **black box testing** dengan pendekatan *equivalence partitioning*. Fokus pada verifikasi input-output tanpa melihat kode internal sistem.

| Kode | Skenario Uji | Input | Output yang Diharapkan | Status |
|---|---|---|---|---|
| TC-01 | Login valid | Email & password benar | Redirect ke `/dashboard` | — |
| TC-02 | Login invalid | Password salah | Pesan error, tetap di `/login` | — |
| TC-03 | Input transaksi lengkap | Semua field diisi, quantity > 0 | Transaksi tersimpan dengan status `draft` | — |
| TC-04 | Input transaksi tanpa quantity | Field quantity kosong / 0 | Validasi error, form tidak submit | — |
| TC-05 | Upload nota valid | File JPG, ukuran < 5MB | File tersimpan di Storage, thumbnail muncul di detail | — |
| TC-06 | Upload nota tipe tidak valid | File `.exe` atau `.docx` | Pesan error, upload ditolak | — |
| TC-07 | Upload nota ukuran melebihi batas | File > 5MB | Pesan error ukuran, upload ditolak | — |
| TC-08 | Konfirmasi transaksi | Klik tombol "Konfirmasi" pada transaksi `draft` | Status berubah ke `confirmed`, stok barang bertambah sesuai quantity | — |
| TC-09 | Filter transaksi berdasarkan tanggal | Rentang tanggal 1–30 Juni 2026 | Hanya transaksi dalam rentang tersebut yang tampil | — |
| TC-10 | Export laporan PDF | Klik tombol "Export PDF" di halaman laporan | File PDF terunduh di browser | — |
| TC-11 | Export laporan Excel | Klik tombol "Export Excel" | File `.xlsx` terunduh di browser | — |
| TC-12 | Akses halaman admin oleh staf | Navigasi ke `/master/pengguna` sebagai Staf | Redirect ke `/dashboard` (akses ditolak) | — |
| TC-13 | Akses halaman admin oleh manajer | Navigasi ke `/master/barang` sebagai Manajer | Redirect ke `/dashboard` (akses ditolak) | — |
| TC-14 | Alert stok minimum | Stok barang turun di bawah `stok_minimum` | Badge alert merah muncul di halaman stok dan sidebar | — |

---

## 12. Risiko dan Mitigasi

| Risiko | Tingkat | Mitigasi |
|---|---|---|
| Ukuran file nota terlalu besar | Sedang | Batasi upload maksimal 5MB per file. Kompresi gambar di client-side sebelum dikirim ke Storage. Tampilkan pesan error yang jelas. |
| Koneksi internet tidak stabil saat upload | Sedang | Gunakan optimistic UI untuk feedback segera. Tampilkan indikator loading yang jelas. Retry logic untuk operasi upload. |
| Inkonsistensi stok akibat kegagalan trigger | Rendah | Trigger PostgreSQL berjalan dalam transaksi atomik. Jika trigger gagal, seluruh operasi dibatalkan (rollback). Log error dicatat di tabel activity log. |
| Resistensi adopsi dari staf | Sedang | Libatkan staf sejak fase User Design. UI dibuat sesederhana mungkin. Sediakan sesi pelatihan singkat sebelum go-live. |
| Data master barang atau supplier tidak lengkap | Tinggi | Sediakan panduan pengisian data awal. Admin wajib mengisi semua data barang dan supplier sebelum sistem digunakan pertama kali. |
| Signed URL Supabase Storage kedaluwarsa | Rendah | Generate ulang signed URL setiap kali halaman detail dibuka. Durasi URL diatur 1 jam (lebih dari cukup untuk sesi normal). |

---

## Lampiran

### A. Referensi Penelitian Terdahulu

| No | Peneliti | Tahun | Relevansi |
|---|---|---|---|
| 1 | Haloho et al. | 2025 | Penerapan RAD pada sistem informasi berbasis web |
| 2 | Santoso et al. | 2526 | RAD untuk manajemen persediaan perusahaan makanan |
| 3 | Ikhsanto & Dewi | 2023 | Kombinasi PIECES + RAD untuk sistem inventori |
| 4 | Atika et al. | 2022 | Rancang bangun aplikasi purchasing berbasis web |
| 5 | Arinal et al. | 2026 | Sistem informasi UMKM kuliner berbasis web |
| 6 | Wijaya & Astuti | 2021 | Black box testing pada sistem informasi |

### B. Glosarium

| Istilah | Definisi |
|---|---|
| RAD | Rapid Application Development — metode pengembangan perangkat lunak iteratif dengan keterlimatan aktif pengguna |
| RBAC | Role-Based Access Control — mekanisme hak akses berdasarkan peran pengguna |
| RLS | Row Level Security — fitur PostgreSQL/Supabase untuk membatasi akses data per baris berdasarkan identitas pengguna |
| Signed URL | URL temporer bertanda waktu untuk mengakses file privat di Supabase Storage |
| Trigger | Fungsi database yang berjalan otomatis ketika terjadi perubahan data tertentu |
| SISNPL | Nama sistem informasi yang sedang berjalan di Pia Lenong |
| Stock Opname | Kegiatan penghitungan stok fisik secara manual untuk menyesuaikan dengan catatan |
| Draft | Status transaksi yang belum dikonfirmasi (belum mempengaruhi stok) |
| Confirmed | Status transaksi yang telah dikonfirmasi staf (mempengaruhi stok secara otomatis) |
| Verified | Status transaksi yang telah diverifikasi manajer (audit selesai) |

---

*Dokumen ini dibuat sebagai bagian dari penelitian Kerja Praktik pada Program Studi Sistem Informasi.*
*Revisi dokumen mengikuti perkembangan di fase User Design dan Construction.*
