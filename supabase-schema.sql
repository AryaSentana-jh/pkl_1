-- ==============================================================
-- SKEMA DATABASE PORTAL HRIS SEDAP UNTUK SUPABASE POSTGRESQL
-- Jalankan skrip ini di: Supabase Dashboard > SQL Editor > New Query > Run
-- ==============================================================

-- 1. TABEL USERS (Karyawan & HRD)
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('karyawan', 'hrd')),
  jabatan TEXT,
  no_wa TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABEL PRESENSI
CREATE TABLE IF NOT EXISTS public.presensi (
  id TEXT PRIMARY KEY,
  karyawan_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  jam_masuk TIMESTAMPTZ NOT NULL,
  jam_pulang TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABEL PENGAJUAN CUTI
CREATE TABLE IF NOT EXISTS public.pengajuan_cuti (
  id TEXT PRIMARY KEY,
  karyawan_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  tanggal_mulai TIMESTAMPTZ NOT NULL,
  tanggal_selesai TIMESTAMPTZ NOT NULL,
  alasan TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('menunggu', 'disetujui', 'ditolak')) DEFAULT 'menunggu',
  catatan_hrd TEXT DEFAULT '',
  diajukan_pada TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABEL PERMINTAAN TUKAR CUTI
CREATE TABLE IF NOT EXISTS public.permintaan_tukar_cuti (
  id TEXT PRIMARY KEY,
  pemohon_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  rekan_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  pengajuan_pemohon_id TEXT REFERENCES public.pengajuan_cuti(id) ON DELETE SET NULL,
  pengajuan_rekan_id TEXT REFERENCES public.pengajuan_cuti(id) ON DELETE SET NULL,
  alasan TEXT,
  catatan_rekan TEXT DEFAULT '',
  catatan_hrd TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'menunggu_karyawan',
  diajukan_pada TIMESTAMPTZ DEFAULT NOW(),
  direspon_rekan_pada TIMESTAMPTZ,
  diputuskan_hrd_pada TIMESTAMPTZ,
  jadwal_pemohon JSONB,
  jadwal_rekan JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. ROW LEVEL SECURITY (RLS) & HAK AKSES API
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presensi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengajuan_cuti ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permintaan_tukar_cuti ENABLE ROW LEVEL SECURITY;

GRANT ALL ON public.users TO anon, authenticated, service_role;
GRANT ALL ON public.presensi TO anon, authenticated, service_role;
GRANT ALL ON public.pengajuan_cuti TO anon, authenticated, service_role;
GRANT ALL ON public.permintaan_tukar_cuti TO anon, authenticated, service_role;

-- Kebijakan Akses Publik / Anon untuk pengembangan
CREATE POLICY "Akses publik users" ON public.users FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Akses publik presensi" ON public.presensi FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Akses publik pengajuan_cuti" ON public.pengajuan_cuti FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Akses publik permintaan_tukar_cuti" ON public.permintaan_tukar_cuti FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 6. DATA AWAL (SEED DATA)
INSERT INTO public.users (id, nama, email, role, jabatan, no_wa) VALUES
  ('dina',  'Dina',  'dina@sedap.id',  'karyawan', 'Staf Dapur',      '6281246513633'),
  ('nisa',  'Nisa',  'nisa@sedap.id',  'karyawan', 'Staf Pelayanan',   '6281246513633'),
  ('wulan', 'Wulan', 'wulan@sedap.id', 'hrd',      'HRD',              '6281246513633'),
  ('rama',  'Rama',  'rama@sedap.id',  'karyawan', 'Staf Dapur',       '6281246513633'),
  ('sari',  'Sari',  'sari@sedap.id',  'karyawan', 'Staf Administrasi', ''),
  ('budi',  'Budi',  'budi@sedap.id',  'karyawan', 'Staf Gudang',      '6281246513633'),
  ('ayu',   'Ayu',   'ayu@sedap.id',   'karyawan', 'Staf Pelayanan',   '6281246513633'),
  ('joko',  'Joko',  'joko@sedap.id',  'karyawan', 'Staf Dapur',       '')
ON CONFLICT (id) DO UPDATE SET
  nama = EXCLUDED.nama,
  email = EXCLUDED.email,
  role = EXCLUDED.role,
  jabatan = EXCLUDED.jabatan,
  no_wa = EXCLUDED.no_wa;

INSERT INTO public.pengajuan_cuti (id, karyawan_id, tanggal_mulai, tanggal_selesai, alasan, status, catatan_hrd, diajukan_pada) VALUES
  ('C001', 'dina', '2026-09-24T00:00:00Z', '2026-09-25T00:00:00Z', 'Menghadiri pernikahan saudara di Bandung', 'disetujui', 'Disetujui. Selamat untuk keluarga.', '2026-09-10T09:15:00Z'),
  ('C002', 'dina', '2026-10-01T00:00:00Z', '2026-10-02T00:00:00Z', 'Urusan keluarga', 'ditolak', 'Bertepatan dengan pesanan katering besar. Mohon ajukan tanggal lain.', '2026-09-21T13:40:00Z'),
  ('C003', 'dina', '2026-10-19T00:00:00Z', '2026-10-21T00:00:00Z', 'Liburan bersama keluarga', 'menunggu', '', '2026-10-05T08:30:00Z'),
  ('C004', 'nisa', '2026-09-14T00:00:00Z', '2026-09-14T00:00:00Z', 'Kontrol kesehatan ke dokter', 'disetujui', 'Semoga lekas sehat.', '2026-09-08T10:05:00Z'),
  ('C005', 'nisa', '2026-10-12T00:00:00Z', '2026-10-13T00:00:00Z', 'Mengurus pindah rumah', 'menunggu', '', '2026-10-02T16:20:00Z'),
  ('C006', 'nisa', '2026-10-26T00:00:00Z', '2026-10-26T00:00:00Z', 'Menghadiri wisuda adik', 'menunggu', '', '2026-10-07T11:00:00Z'),
  ('C007', 'dina', '2026-11-20T00:00:00Z', '2026-11-21T00:00:00Z', 'Acara keluarga di Solo', 'disetujui', 'Disetujui.', '2026-10-20T10:00:00Z'),
  ('C008', 'nisa', '2026-11-25T00:00:00Z', '2026-11-26T00:00:00Z', 'Keperluan keluarga di Jogja', 'disetujui', 'Disetujui.', '2026-10-22T08:30:00Z')
ON CONFLICT (id) DO NOTHING;
