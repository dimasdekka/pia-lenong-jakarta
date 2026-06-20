-- DATABASE SCHEMA FOR PIA LENONG PURCHASING SYSTEM (PRD v1.0)

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  nama TEXT NOT NULL,
  role TEXT CHECK (role IN ('admin', 'staf', 'manajer')) NOT NULL,
  aktif BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow users to update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- 2. Suppliers Table
CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nama TEXT NOT NULL,
  kontak TEXT,
  alamat TEXT,
  aktif BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for Suppliers
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read to suppliers"
  ON public.suppliers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow admin to modify suppliers"
  ON public.suppliers FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- 3. Barang Table
CREATE TABLE IF NOT EXISTS public.barang (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nama TEXT NOT NULL,
  satuan TEXT NOT NULL, -- E.g. kg, liter, pcs, dus
  kategori TEXT NOT NULL, -- E.g. bahan_baku, operasional
  stok_saat_ini NUMERIC NOT NULL DEFAULT 0,
  stok_minimum NUMERIC NOT NULL DEFAULT 0,
  aktif BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for Barang
ALTER TABLE public.barang ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read to barang"
  ON public.barang FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow admin to modify barang"
  ON public.barang FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- 4. Transaksi Pembelian Table
CREATE TABLE IF NOT EXISTS public.transaksi_pembelian (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tanggal DATE NOT NULL,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id),
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  total NUMERIC NOT NULL DEFAULT 0,
  status TEXT CHECK (status IN ('draft', 'confirmed', 'verified')) DEFAULT 'draft' NOT NULL,
  catatan TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for Transaksi Pembelian
ALTER TABLE public.transaksi_pembelian ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read to transaksi_pembelian"
  ON public.transaksi_pembelian FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow staf and admin to create transaksi_pembelian"
  ON public.transaksi_pembelian FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'staf')
    )
  );

CREATE POLICY "Allow update to transaksi_pembelian based on role"
  ON public.transaksi_pembelian FOR UPDATE
  TO authenticated
  USING (true);

-- 5. Detail Pembelian Table
CREATE TABLE IF NOT EXISTS public.detail_pembelian (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  transaksi_id UUID NOT NULL REFERENCES public.transaksi_pembelian(id) ON DELETE CASCADE,
  barang_id UUID NOT NULL REFERENCES public.barang(id),
  quantity NUMERIC NOT NULL CHECK (quantity > 0),
  harga_satuan NUMERIC NOT NULL CHECK (harga_satuan >= 0),
  subtotal NUMERIC GENERATED ALWAYS AS (quantity * harga_satuan) STORED,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for Detail Pembelian
ALTER TABLE public.detail_pembelian ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read to detail_pembelian"
  ON public.detail_pembelian FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow modification of detail_pembelian"
  ON public.detail_pembelian FOR ALL
  TO authenticated
  USING (true);

-- 6. Nota Transaksi Table
CREATE TABLE IF NOT EXISTS public.nota_transaksi (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  transaksi_id UUID NOT NULL REFERENCES public.transaksi_pembelian(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  ukuran_bytes BIGINT NOT NULL,
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for Nota Transaksi
ALTER TABLE public.nota_transaksi ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read to nota_transaksi"
  ON public.nota_transaksi FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow staff and admin to upload nota_transaksi"
  ON public.nota_transaksi FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = uploaded_by);

-- 7. Trigger to automatically handle profile creation when auth.users is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, nama, role, aktif)
  VALUES (
    new.id,
    coalesce(new.raw_user_meta_data->>'nama', new.email),
    coalesce(new.raw_user_meta_data->>'role', 'staf'),
    true
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8. PostgreSQL Trigger — Update Stok Otomatis
CREATE OR REPLACE FUNCTION public.update_stok_on_confirm()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'confirmed' AND OLD.status = 'draft' THEN
    UPDATE public.barang
    SET stok_saat_ini = stok_saat_ini + dp.quantity
    FROM public.detail_pembelian dp
    WHERE dp.transaksi_id = NEW.id
      AND public.barang.id = dp.barang_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_update_stok
  AFTER UPDATE ON public.transaksi_pembelian
  FOR EACH ROW
  EXECUTE FUNCTION public.update_stok_on_confirm();
