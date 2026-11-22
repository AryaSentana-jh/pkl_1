/**
 * lib/data.js: Lapisan akses data aplikasi Portal HRIS Sedap.
 * Terhubung langsung ke Supabase PostgreSQL (dengan fallback lokal otomatis).
 * Tabel: 'users', 'presensi', 'pengajuan_cuti', 'permintaan_tukar_cuti'.
 */

import { supabase } from "./supabase";
import { users as usersContoh, presensi as presensiContoh, pengajuan_cuti as pengajuanCutiContoh, permintaan_tukar_cuti as tukarCutiContoh } from "./dataContoh";
import { keTanggal, terlambat, lamaHari, formatTanggal } from "./waktu";

// Helper konversi nilai tanggal/timestamp ke JS Date
export function keJsDate(val) {
  if (!val) return val;
  if (val instanceof Date) return val;
  if (typeof val.toDate === "function") return val.toDate();
  if (typeof val === "object" && typeof val.seconds === "number") {
    return new Date(val.seconds * 1000 + (val.nanoseconds || 0) / 1000000);
  }
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  return val;
}

// Penyimpanan lokal peramban sebagai cache / fallback
const KUNCI_CUTI = "portal_hris_cuti_v1";
const KUNCI_TUKAR = "portal_hris_tukar_cuti_v1";
const KUNCI_PRESENSI = "portal_hris_presensi_v1";
const KUNCI_USERS = "portal_hris_users_v1";

let memoriCuti = null;
let memoriTukar = null;
let memoriPresensi = null;
let memoriUsers = null;

function pulihkanDate(obj) {
  if (!obj) return obj;
  const salin = { ...obj };
  if (salin.tanggalMulai) salin.tanggalMulai = keJsDate(salin.tanggalMulai);
  if (salin.tanggalSelesai) salin.tanggalSelesai = keJsDate(salin.tanggalSelesai);
  if (salin.diajukanPada) salin.diajukanPada = keJsDate(salin.diajukanPada);
  if (salin.jamMasuk) salin.jamMasuk = keJsDate(salin.jamMasuk);
  if (salin.jamPulang) salin.jamPulang = keJsDate(salin.jamPulang);
  if (salin.diresponRekanPada) salin.diresponRekanPada = keJsDate(salin.diresponRekanPada);
  if (salin.diputuskanHrdPada) salin.diputuskanHrdPada = keJsDate(salin.diputuskanHrdPada);
  return salin;
}

function dapatkanLokalUsers() {
  if (typeof window !== "undefined") {
    try {
      const s = localStorage.getItem(KUNCI_USERS);
      if (s) return JSON.parse(s);
    } catch {}
  }
  if (!memoriUsers) memoriUsers = usersContoh.map((u) => ({ ...u }));
  return memoriUsers;
}

function simpanLokalUsers(daftar) {
  memoriUsers = daftar;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KUNCI_USERS, JSON.stringify(daftar));
    } catch {}
  }
}

function dapatkanLokalCuti() {
  if (typeof window !== "undefined") {
    try {
      const s = localStorage.getItem(KUNCI_CUTI);
      if (s) return JSON.parse(s).map(pulihkanDate);
    } catch {}
  }
  if (!memoriCuti) memoriCuti = pengajuanCutiContoh.map((c) => ({ ...c }));
  return memoriCuti;
}

function simpanLokalCuti(daftar) {
  memoriCuti = daftar;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KUNCI_CUTI, JSON.stringify(daftar));
    } catch {}
  }
}

function dapatkanLokalPresensi() {
  if (typeof window !== "undefined") {
    try {
      const s = localStorage.getItem(KUNCI_PRESENSI);
      if (s) return JSON.parse(s).map(pulihkanDate);
    } catch {}
  }
  if (!memoriPresensi) memoriPresensi = presensiContoh.map((p) => ({ ...p }));
  return memoriPresensi;
}

function simpanLokalPresensi(daftar) {
  memoriPresensi = daftar;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KUNCI_PRESENSI, JSON.stringify(daftar));
    } catch {}
  }
}

function dapatkanLokalTukarCuti() {
  if (typeof window !== "undefined") {
    try {
      const s = localStorage.getItem(KUNCI_TUKAR);
      if (s) return JSON.parse(s).map(pulihkanDate);
    } catch {}
  }
  if (!memoriTukar) memoriTukar = tukarCutiContoh.map((t) => ({ ...t }));
  return memoriTukar;
}

function simpanLokalTukarCuti(daftar) {
  memoriTukar = daftar;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KUNCI_TUKAR, JSON.stringify(daftar));
    } catch {}
  }
}

const terbaruDulu = (a, b) => new Date(b.diajukanPada) - new Date(a.diajukanPada);

async function dapatkanNamaKaryawan(id) {
  const k = await ambilKaryawan(id);
  return k?.nama ?? "(tidak dikenal)";
}

// Normalisasi baris users dari Supabase
function normalisasiUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    nama: row.nama,
    email: row.email,
    role: row.role,
    jabatan: row.jabatan || "",
    noWa: row.no_wa || row.noWa || "",
  };
}

// Normalisasi baris pengajuan cuti dari Supabase
function normalisasiCuti(row) {
  if (!row) return null;
  return {
    id: row.id,
    karyawanId: row.karyawan_id || row.karyawanId,
    tanggalMulai: keJsDate(row.tanggal_mulai || row.tanggalMulai),
    tanggalSelesai: keJsDate(row.tanggal_selesai || row.tanggalSelesai),
    alasan: row.alasan,
    status: row.status,
    catatanHrd: row.catatan_hrd || row.catatanHrd || "",
    diajukanPada: keJsDate(row.diajukan_pada || row.diajukanPada),
  };
}

// Normalisasi baris presensi dari Supabase
function normalisasiPresensi(row) {
  if (!row) return null;
  return {
    id: row.id,
    karyawanId: row.karyawan_id || row.karyawanId,
    tanggal: row.tanggal,
    jamMasuk: keJsDate(row.jam_masuk || row.jamMasuk),
    jamPulang: keJsDate(row.jam_pulang || row.jamPulang),
  };
}

// ==========================================
// 1. PRESENSI (Supabase: tabel 'presensi')
// ==========================================

export async function ambilPresensi(karyawanId, bulan) {
  try {
    const { data, error } = await supabase
      .from("presensi")
      .select("*")
      .eq("karyawan_id", karyawanId);

    if (!error && data && data.length > 0) {
      const hasil = data.map(normalisasiPresensi);
      return hasil
        .filter((p) => p.tanggal && p.tanggal.startsWith(bulan))
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    }
  } catch (err) {
    console.warn("Gagal membaca presensi dari Supabase:", err.message);
  }

  return dapatkanLokalPresensi()
    .filter((p) => p.karyawanId === karyawanId && p.tanggal.startsWith(bulan))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

export async function ambilPresensiTanggal(karyawanId, tanggal) {
  try {
    const { data, error } = await supabase
      .from("presensi")
      .select("*")
      .eq("karyawan_id", karyawanId)
      .eq("tanggal", tanggal)
      .maybeSingle();

    if (!error && data) {
      return normalisasiPresensi(data);
    }
  } catch (err) {
    console.warn("Gagal membaca presensi tanggal dari Supabase:", err.message);
  }

  return dapatkanLokalPresensi().find((p) => p.karyawanId === karyawanId && p.tanggal === tanggal) ?? null;
}

export async function simpanPresensiMasuk({ karyawanId, tanggal, jamMasuk }) {
  const waktuMasuk = jamMasuk instanceof Date ? jamMasuk : new Date();
  const tgl = tanggal || keTanggal(waktuMasuk);
  const docId = `${karyawanId}-${tgl}`;
  const baru = {
    id: docId,
    karyawanId,
    tanggal: tgl,
    jamMasuk: waktuMasuk,
    jamPulang: null,
  };

  try {
    await supabase.from("presensi").upsert({
      id: docId,
      karyawan_id: karyawanId,
      tanggal: tgl,
      jam_masuk: waktuMasuk.toISOString(),
      jam_pulang: null,
    });
  } catch (err) {
    console.warn("Gagal menyimpan jam masuk ke Supabase:", err.message);
  }

  const daftar = dapatkanLokalPresensi().filter((p) => p.id !== docId);
  simpanLokalPresensi([baru, ...daftar]);
  return baru;
}

export async function simpanPresensiPulang({ karyawanId, tanggal, jamPulang }) {
  const waktuPulang = jamPulang instanceof Date ? jamPulang : new Date();
  const tgl = tanggal || keTanggal(waktuPulang);
  const docId = `${karyawanId}-${tgl}`;

  try {
    await supabase.from("presensi").update({
      jam_pulang: waktuPulang.toISOString(),
    }).eq("id", docId);
  } catch (err) {
    console.warn("Gagal menyimpan jam pulang ke Supabase:", err.message);
  }

  const daftar = dapatkanLokalPresensi();
  const idx = daftar.findIndex((p) => p.id === docId);
  if (idx !== -1) {
    daftar[idx].jamPulang = waktuPulang;
    simpanLokalPresensi([...daftar]);
  }
  return { id: docId, karyawanId, tanggal: tgl, jamPulang: waktuPulang };
}

// ==========================================
// 2. PENGAJUAN CUTI (Supabase: tabel 'pengajuan_cuti')
// ==========================================

export async function ambilPengajuanCuti(karyawanId) {
  try {
    const { data, error } = await supabase
      .from("pengajuan_cuti")
      .select("*")
      .eq("karyawan_id", karyawanId);

    if (!error && data && data.length > 0) {
      return data.map(normalisasiCuti).sort(terbaruDulu);
    }
  } catch (err) {
    console.warn("Gagal membaca pengajuan_cuti dari Supabase:", err.message);
  }

  return dapatkanLokalCuti()
    .filter((c) => c.karyawanId === karyawanId)
    .sort(terbaruDulu);
}

export async function ambilSatuPengajuan(id) {
  try {
    const { data, error } = await supabase
      .from("pengajuan_cuti")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!error && data) {
      const c = normalisasiCuti(data);
      const nama = await dapatkanNamaKaryawan(c.karyawanId);
      return { ...c, nama };
    }
  } catch (err) {
    console.warn("Gagal membaca pengajuan cuti tunggal dari Supabase:", err.message);
  }

  const c = dapatkanLokalCuti().find((item) => item.id === id);
  if (!c) return null;
  const nama = await dapatkanNamaKaryawan(c.karyawanId);
  return { ...c, nama };
}

export async function ambilSemuaPengajuan(status) {
  try {
    let query = supabase.from("pengajuan_cuti").select("*");
    if (status && status !== "semua") {
      query = query.eq("status", status);
    }
    const { data, error } = await query;
    if (!error && data && data.length > 0) {
      const semuaKaryawan = await ambilSemuaKaryawan();
      const petaNama = Object.fromEntries(semuaKaryawan.map((k) => [k.id, k.nama]));
      return data.map(normalisasiCuti).map((c) => ({
        ...c,
        nama: petaNama[c.karyawanId] ?? c.karyawanId,
      })).sort(terbaruDulu);
    }
  } catch (err) {
    console.warn("Gagal membaca semua pengajuan cuti dari Supabase:", err.message);
  }

  const daftar = dapatkanLokalCuti();
  const semuaKaryawan = await ambilSemuaKaryawan();
  const petaNama = Object.fromEntries(semuaKaryawan.map((k) => [k.id, k.nama]));
  return daftar
    .filter((c) => !status || status === "semua" || c.status === status)
    .sort(terbaruDulu)
    .map((c) => ({ ...c, nama: petaNama[c.karyawanId] ?? c.karyawanId }));
}

export async function simpanPengajuanCuti({ karyawanId, tanggalMulai, tanggalSelesai, alasan }) {
  const tglMulai = new Date(tanggalMulai + "T00:00:00");
  const tglSelesai = new Date(tanggalSelesai + "T00:00:00");
  const diajukan = new Date();

  const daftarLokal = dapatkanLokalCuti();
  const idBaru = `C0${String(daftarLokal.length + 1).padStart(2, "0")}`;

  const dataBaru = {
    karyawanId,
    tanggalMulai: tglMulai,
    tanggalSelesai: tglSelesai,
    alasan,
    status: "menunggu",
    catatanHrd: "",
    diajukanPada: diajukan,
  };

  try {
    await supabase.from("pengajuan_cuti").insert({
      id: idBaru,
      karyawan_id: karyawanId,
      tanggal_mulai: tglMulai.toISOString(),
      tanggal_selesai: tglSelesai.toISOString(),
      alasan,
      status: "menunggu",
      catatan_hrd: "",
      diajukan_pada: diajukan.toISOString(),
    });
  } catch (err) {
    console.warn("Gagal menyimpan pengajuan cuti ke Supabase:", err.message);
  }

  const hasil = { id: idBaru, ...dataBaru };
  simpanLokalCuti([hasil, ...daftarLokal]);
  return hasil;
}

export async function putuskanCuti({ id, status, catatanHrd }) {
  try {
    await supabase.from("pengajuan_cuti").update({
      status,
      catatan_hrd: catatanHrd || "",
    }).eq("id", id);
  } catch (err) {
    console.warn("Gagal update keputusan cuti di Supabase:", err.message);
  }

  const daftar = dapatkanLokalCuti();
  const idx = daftar.findIndex((c) => c.id === id);
  if (idx !== -1) {
    daftar[idx].status = status;
    daftar[idx].catatanHrd = catatanHrd || "";
    simpanLokalCuti([...daftar]);
  }
}

// ==========================================
// 3. KUOTA CUTI KARYAWAN
// ==========================================

export async function ambilKuotaCuti(karyawanId) {
  const semuaCuti = await ambilPengajuanCuti(karyawanId);
  const totalKuota = 12; // 12 hari per tahun
  let cutiDigunakan = 0;
  let cutiMenunggu = 0;

  const riwayat = semuaCuti.map((c) => {
    const lama = lamaHari(c.tanggalMulai, c.tanggalSelesai);
    let penguranganKuota = 0;
    if (c.status === "disetujui") {
      cutiDigunakan += lama;
      penguranganKuota = lama;
    } else if (c.status === "menunggu") {
      cutiMenunggu += lama;
    }
    return { ...c, lama, penguranganKuota };
  });

  const sisaKuota = Math.max(0, totalKuota - cutiDigunakan);
  const persentase = totalKuota > 0 ? Math.min(100, Math.round((cutiDigunakan / totalKuota) * 100)) : 0;
  const nama = await dapatkanNamaKaryawan(karyawanId);

  return {
    karyawanId,
    nama,
    totalKuota,
    cutiDigunakan,
    cutiMenunggu,
    sisaKuota,
    persentase,
    riwayat,
    isSimulasi: true,
  };
}

// ==========================================
// 4. KARYAWAN (Supabase: tabel 'users')
// ==========================================

export async function ambilSemuaKaryawan() {
  try {
    const { data, error } = await supabase.from("users").select("*");
    if (!error && data && data.length > 0) {
      return data.map(normalisasiUser).sort((a, b) => (a.nama || "").localeCompare(b.nama || ""));
    }
  } catch (err) {
    console.warn("Gagal membaca users dari Supabase:", err.message);
  }

  return [...dapatkanLokalUsers()].sort((a, b) => a.nama.localeCompare(b.nama));
}

export async function ambilKaryawan(id) {
  try {
    const { data, error } = await supabase.from("users").select("*").eq("id", id).maybeSingle();
    if (!error && data) {
      return normalisasiUser(data);
    }
  } catch (err) {
    console.warn("Gagal membaca karyawan dari Supabase:", err.message);
  }

  return dapatkanLokalUsers().find((u) => u.id === id) ?? null;
}

export async function ubahNamaKaryawan(id, nama) {
  try {
    await supabase.from("users").update({ nama }).eq("id", id);
  } catch (err) {
    console.warn("Gagal mengubah nama di Supabase:", err.message);
  }

  const daftar = dapatkanLokalUsers();
  const idx = daftar.findIndex((u) => u.id === id);
  if (idx !== -1) {
    daftar[idx].nama = nama;
    simpanLokalUsers([...daftar]);
  }
}

export async function ubahPeranKaryawan(id, role) {
  try {
    await supabase.from("users").update({ role }).eq("id", id);
  } catch (err) {
    console.warn("Gagal mengubah peran di Supabase:", err.message);
  }

  const daftar = dapatkanLokalUsers();
  const idx = daftar.findIndex((u) => u.id === id);
  if (idx !== -1) {
    daftar[idx].role = role;
    simpanLokalUsers([...daftar]);
  }
}

export async function ambilDaftarRekan(karyawanId) {
  const semua = await ambilSemuaKaryawan();
  return semua.filter((u) => u.id !== karyawanId);
}

// ==========================================
// 5. FITUR TUKAR CUTI
// ==========================================

export async function ambilJadwalCutiValid(karyawanId) {
  const cutiAktif = (await ambilPengajuanCuti(karyawanId)).filter((c) => c.status === "disetujui");
  const daftarTukar = await ambilSemuaPermintaanTukarCuti("semua");
  const idTerkunci = new Set();
  for (const t of daftarTukar) {
    if (t.status === "menunggu_karyawan" || t.status === "menunggu_hrd") {
      if (t.pengajuanPemohonId) idTerkunci.add(t.pengajuanPemohonId);
      if (t.pengajuanRekanId) idTerkunci.add(t.pengajuanRekanId);
    }
  }

  return cutiAktif.map((c) => ({
    ...c,
    lama: lamaHari(c.tanggalMulai, c.tanggalSelesai),
    sedangDiproses: idTerkunci.has(c.id),
  }));
}

export async function ambilPermintaanTukarCuti(karyawanId) {
  const semua = await ambilSemuaPermintaanTukarCuti("semua");
  const permintaanMasuk = semua.filter(
    (t) => t.rekanId === karyawanId && (t.status === "menunggu_karyawan" || t.status === "menunggu_hrd")
  );
  const pengajuanSaya = semua.filter(
    (t) => t.pemohonId === karyawanId && (t.status === "menunggu_karyawan" || t.status === "menunggu_hrd")
  );
  const riwayat = semua.filter(
    (t) =>
      (t.pemohonId === karyawanId || t.rekanId === karyawanId) &&
      (t.status === "disetujui_hrd" || t.status === "ditolak_karyawan" || t.status === "ditolak_hrd")
  );

  return { permintaanMasuk, pengajuanSaya, riwayat };
}

export async function ambilSemuaPermintaanTukarCuti(filterStatus) {
  try {
    const { data, error } = await supabase.from("permintaan_tukar_cuti").select("*");
    if (!error && data && data.length > 0) {
      const items = await Promise.all(
        data.map(async (row) => {
          return perkayaDataTukar({
            id: row.id,
            pemohonId: row.pemohon_id,
            rekanId: row.rekan_id,
            pengajuanPemohonId: row.pengajuan_pemohon_id,
            pengajuanRekanId: row.pengajuan_rekan_id,
            alasan: row.alasan,
            catatanRekan: row.catatan_rekan,
            catatanHrd: row.catatan_hrd,
            status: row.status,
            diajukanPada: keJsDate(row.diajukan_pada),
            diresponRekanPada: keJsDate(row.direspon_rekan_pada),
            diputuskanHrdPada: keJsDate(row.diputuskan_hrd_pada),
            jadwalPemohon: row.jadwal_pemohon,
            jadwalRekan: row.jadwal_rekan,
          });
        })
      );
      let hasil = items;
      if (filterStatus && filterStatus !== "semua") {
        hasil = hasil.filter((t) => t.status === filterStatus);
      }
      return hasil.sort((a, b) => new Date(b.diajukanPada) - new Date(a.diajukanPada));
    }
  } catch (err) {
    console.warn("Gagal membaca permintaan_tukar_cuti dari Supabase:", err.message);
  }

  let semua = await Promise.all(dapatkanLokalTukarCuti().map(perkayaDataTukar));
  if (filterStatus && filterStatus !== "semua") {
    semua = semua.filter((t) => t.status === filterStatus);
  }
  return semua.sort((a, b) => new Date(b.diajukanPada) - new Date(a.diajukanPada));
}

export async function ambilSatuPermintaanTukarCuti(id) {
  try {
    const { data, error } = await supabase
      .from("permintaan_tukar_cuti")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!error && data) {
      return perkayaDataTukar({
        id: data.id,
        pemohonId: data.pemohon_id,
        rekanId: data.rekan_id,
        pengajuanPemohonId: data.pengajuan_pemohon_id,
        pengajuanRekanId: data.pengajuan_rekan_id,
        alasan: data.alasan,
        catatanRekan: data.catatan_rekan,
        catatanHrd: data.catatan_hrd,
        status: data.status,
        diajukanPada: keJsDate(data.diajukan_pada),
        diresponRekanPada: keJsDate(data.direspon_rekan_pada),
        diputuskanHrdPada: keJsDate(data.diputuskan_hrd_pada),
        jadwalPemohon: data.jadwal_pemohon,
        jadwalRekan: data.jadwal_rekan,
      });
    }
  } catch (err) {
    console.warn("Gagal membaca satu permintaan tukar cuti dari Supabase:", err.message);
  }

  const t = dapatkanLokalTukarCuti().find((item) => item.id === id);
  return t ? perkayaDataTukar(t) : null;
}

async function perkayaDataTukar(t) {
  const cutiA = await ambilSatuPengajuan(t.pengajuanPemohonId);
  const cutiB = await ambilSatuPengajuan(t.pengajuanRekanId);
  const namaPemohon = await dapatkanNamaKaryawan(t.pemohonId);
  const namaRekan = await dapatkanNamaKaryawan(t.rekanId);

  return {
    ...t,
    namaPemohon,
    namaRekan,
    jadwalPemohon: cutiA
      ? {
          id: cutiA.id,
          tanggalMulai: cutiA.tanggalMulai,
          tanggalSelesai: cutiA.tanggalSelesai,
          alasan: cutiA.alasan,
          lama: lamaHari(cutiA.tanggalMulai, cutiA.tanggalSelesai),
        }
      : t.jadwalPemohon,
    jadwalRekan: cutiB
      ? {
          id: cutiB.id,
          tanggalMulai: cutiB.tanggalMulai,
          tanggalSelesai: cutiB.tanggalSelesai,
          alasan: cutiB.alasan,
          lama: lamaHari(cutiB.tanggalMulai, cutiB.tanggalSelesai),
        }
      : t.jadwalRekan,
  };
}

export async function buatPermintaanTukarCuti({
  pemohonId,
  rekanId,
  pengajuanPemohonId,
  pengajuanRekanId,
  alasan,
}) {
  if (pemohonId === rekanId) {
    throw new Error("Anda tidak dapat bertukar jadwal cuti dengan diri sendiri.");
  }

  const cutiA = await ambilSatuPengajuan(pengajuanPemohonId);
  const cutiB = await ambilSatuPengajuan(pengajuanRekanId);

  if (!cutiA || cutiA.status !== "disetujui") {
    throw new Error("Jadwal cuti Anda tidak valid atau belum disetujui HRD.");
  }
  if (!cutiB || cutiB.status !== "disetujui") {
    throw new Error("Jadwal cuti rekan tidak valid atau belum disetujui HRD.");
  }

  const daftarTukar = dapatkanLokalTukarCuti();
  const idBaru = `TC0${String(daftarTukar.length + 1).padStart(2, "0")}`;
  const sekarang = new Date();

  const baru = {
    id: idBaru,
    pemohonId,
    rekanId,
    pengajuanPemohonId,
    pengajuanRekanId,
    alasan: alasan || "Pertukaran jadwal kerja/cuti bersama.",
    catatanRekan: "",
    catatanHrd: "",
    status: "menunggu_karyawan",
    diajukanPada: sekarang,
    diresponRekanPada: null,
    diputuskanHrdPada: null,
    jadwalPemohon: {
      id: cutiA.id,
      tanggalMulai: cutiA.tanggalMulai,
      tanggalSelesai: cutiA.tanggalSelesai,
      alasan: cutiA.alasan,
      lama: lamaHari(cutiA.tanggalMulai, cutiA.tanggalSelesai),
    },
    jadwalRekan: {
      id: cutiB.id,
      tanggalMulai: cutiB.tanggalMulai,
      tanggalSelesai: cutiB.tanggalSelesai,
      alasan: cutiB.alasan,
      lama: lamaHari(cutiB.tanggalMulai, cutiB.tanggalSelesai),
    },
  };

  try {
    await supabase.from("permintaan_tukar_cuti").insert({
      id: idBaru,
      pemohon_id: pemohonId,
      rekan_id: rekanId,
      pengajuan_pemohon_id: pengajuanPemohonId,
      pengajuan_rekan_id: pengajuanRekanId,
      alasan: baru.alasan,
      status: "menunggu_karyawan",
      diajukan_pada: sekarang.toISOString(),
      jadwal_pemohon: baru.jadwalPemohon,
      jadwal_rekan: baru.jadwalRekan,
    });
  } catch (err) {
    console.warn("Gagal menyimpan permintaan tukar cuti ke Supabase:", err.message);
  }

  simpanLokalTukarCuti([baru, ...daftarTukar]);
  return perkayaDataTukar(baru);
}

export async function responTukarCutiKaryawan({ id, karyawanId, setuju, catatan }) {
  const item = await ambilSatuPermintaanTukarCuti(id);
  if (!item) throw new Error("Permintaan tukar cuti tidak ditemukan.");
  if (item.rekanId !== karyawanId) {
    throw new Error("Hanya rekan kerja yang dituju yang dapat memberikan persetujuan ini.");
  }
  if (item.status !== "menunggu_karyawan") {
    throw new Error("Permintaan ini sudah tidak dalam status menunggu persetujuan rekan.");
  }

  const sekarang = new Date();
  const statusBaru = setuju ? "menunggu_hrd" : "ditolak_karyawan";
  const catatanRekan = catatan || (setuju ? "Menyetujui jadwal pertukaran." : "Menolak jadwal pertukaran.");

  try {
    await supabase.from("permintaan_tukar_cuti").update({
      status: statusBaru,
      catatan_rekan: catatanRekan,
      direspon_rekan_pada: sekarang.toISOString(),
    }).eq("id", id);
  } catch (err) {
    console.warn("Gagal update respon rekan di Supabase:", err.message);
  }

  const daftar = dapatkanLokalTukarCuti();
  const idx = daftar.findIndex((t) => t.id === id);
  if (idx !== -1) {
    daftar[idx].status = statusBaru;
    daftar[idx].catatanRekan = catatanRekan;
    daftar[idx].diresponRekanPada = sekarang;
    simpanLokalTukarCuti([...daftar]);
  }

  return perkayaDataTukar({ ...item, status: statusBaru, catatanRekan, diresponRekanPada: sekarang });
}

export async function responTukarCutiHrd({ id, setuju, catatanHrd }) {
  const item = await ambilSatuPermintaanTukarCuti(id);
  if (!item) throw new Error("Permintaan tukar cuti tidak ditemukan.");
  if (item.status !== "menunggu_hrd") {
    throw new Error("Permintaan ini belum disetujui oleh rekan kerja atau sudah diputuskan.");
  }

  const sekarang = new Date();
  const statusBaru = setuju ? "disetujui_hrd" : "ditolak_hrd";
  const catatanFinal = catatanHrd || (setuju ? "Disetujui oleh HRD." : "Ditolak oleh HRD.");

  if (setuju) {
    const cutiA = await ambilSatuPengajuan(item.pengajuanPemohonId);
    const cutiB = await ambilSatuPengajuan(item.pengajuanRekanId);

    if (cutiA && cutiB) {
      const tempMulai = new Date(cutiA.tanggalMulai);
      const tempSelesai = new Date(cutiA.tanggalSelesai);

      try {
        await supabase.from("pengajuan_cuti").update({
          tanggal_mulai: new Date(cutiB.tanggalMulai).toISOString(),
          tanggal_selesai: new Date(cutiB.tanggalSelesai).toISOString(),
          catatan_hrd: (cutiA.catatanHrd ? cutiA.catatanHrd + " · " : "") + `Jadwal hasil tukar cuti #${item.id}`,
        }).eq("id", cutiA.id);

        await supabase.from("pengajuan_cuti").update({
          tanggal_mulai: tempMulai.toISOString(),
          tanggal_selesai: tempSelesai.toISOString(),
          catatan_hrd: (cutiB.catatanHrd ? cutiB.catatanHrd + " · " : "") + `Jadwal hasil tukar cuti #${item.id}`,
        }).eq("id", cutiB.id);
      } catch (err) {
        console.warn("Gagal menukar jadwal cuti di Supabase:", err.message);
      }
    }
  }

  try {
    await supabase.from("permintaan_tukar_cuti").update({
      status: statusBaru,
      catatan_hrd: catatanFinal,
      diputuskan_hrd_pada: sekarang.toISOString(),
    }).eq("id", id);
  } catch (err) {
    console.warn("Gagal update keputusan HRD di Supabase:", err.message);
  }

  const daftar = dapatkanLokalTukarCuti();
  const idx = daftar.findIndex((t) => t.id === id);
  if (idx !== -1) {
    daftar[idx].status = statusBaru;
    daftar[idx].catatanHrd = catatanFinal;
    daftar[idx].diputuskanHrdPada = sekarang;
    simpanLokalTukarCuti([...daftar]);
  }

  return perkayaDataTukar({ ...item, status: statusBaru, catatanHrd: catatanFinal, diputuskanHrdPada: sekarang });
}

// ==========================================
// 6. DASBOR & LAPORAN HRD
// ==========================================

export async function ambilRingkasanDasbor(tanggal) {
  try {
    const [resPresensi, resCuti, resTukar, resKaryawan] = await Promise.all([
      supabase.from("presensi").select("*").eq("tanggal", tanggal),
      supabase.from("pengajuan_cuti").select("id", { count: "exact" }).eq("status", "menunggu"),
      supabase.from("permintaan_tukar_cuti").select("id", { count: "exact" }).eq("status", "menunggu_hrd"),
      supabase.from("users").select("id", { count: "exact" }),
    ]);

    if (!resPresensi.error && !resCuti.error) {
      const presensiHariIni = resPresensi.data.map(normalisasiPresensi);
      return {
        hadir: presensiHariIni.length,
        terlambat: presensiHariIni.filter((p) => terlambat(p.jamMasuk)).length,
        cutiMenunggu: resCuti.count || 0,
        tukarCutiMenunggu: resTukar.count || 0,
        jumlahKaryawan: resKaryawan.count || 8,
      };
    }
  } catch (err) {
    console.warn("Gagal ambil ringkasan dasbor dari Supabase:", err.message);
  }

  const hariIni = dapatkanLokalPresensi().filter((p) => p.tanggal === tanggal);
  const daftarCuti = dapatkanLokalCuti();
  const daftarTukar = dapatkanLokalTukarCuti();
  const semuaKaryawan = await ambilSemuaKaryawan();

  return {
    hadir: hariIni.length,
    terlambat: hariIni.filter((p) => terlambat(p.jamMasuk)).length,
    cutiMenunggu: daftarCuti.filter((c) => c.status === "menunggu").length,
    tukarCutiMenunggu: daftarTukar.filter((t) => t.status === "menunggu_hrd").length,
    jumlahKaryawan: semuaKaryawan.length,
  };
}

export async function ambilRekapBulanan(bulan) {
  const semuaKaryawan = await ambilSemuaKaryawan();
  const semuaCuti = await ambilSemuaPengajuan("disetujui");

  let semuaPresensi = [];
  try {
    const { data, error } = await supabase.from("presensi").select("*");
    if (!error && data) {
      semuaPresensi = data.map(normalisasiPresensi);
    } else {
      semuaPresensi = dapatkanLokalPresensi();
    }
  } catch {
    semuaPresensi = dapatkanLokalPresensi();
  }

  return semuaKaryawan.map((u) => {
    const hadir = semuaPresensi.filter((p) => p.karyawanId === u.id && p.tanggal && p.tanggal.startsWith(bulan));
    let cutiDisetujui = 0;
    for (const c of semuaCuti) {
      if (c.karyawanId !== u.id || c.status !== "disetujui") continue;
      const mulai = new Date(c.tanggalMulai);
      const selesai = new Date(c.tanggalSelesai);
      for (let d = new Date(mulai); d <= selesai; d.setDate(d.getDate() + 1)) {
        if (keTanggal(d).startsWith(bulan)) cutiDisetujui++;
      }
    }
    return {
      karyawanId: u.id,
      nama: u.nama,
      hariHadir: hadir.length,
      terlambat: hadir.filter((p) => terlambat(p.jamMasuk)).length,
      cutiDisetujui,
    };
  });
}

export async function ambilJadwalCutiTim(bulan) {
  const awal = new Date(`${bulan}-01T00:00:00`);
  const akhir = new Date(awal.getFullYear(), awal.getMonth() + 1, 0, 23, 59, 59);

  const semuaCuti = await ambilSemuaPengajuan();
  return semuaCuti
    .filter((c) => {
      const m = new Date(c.tanggalMulai);
      const s = new Date(c.tanggalSelesai);
      return m <= akhir && s >= awal;
    })
    .sort((a, b) => new Date(a.tanggalMulai) - new Date(b.tanggalMulai));
}

// ==========================================
// 7. NOTIFIKASI WHATSAPP
// ==========================================

export async function kirimWaHrd(pengajuan) {
  const semuaKaryawan = await ambilSemuaKaryawan();
  const hrd = semuaKaryawan.find((u) => u.role === "hrd");
  if (!hrd || !hrd.noWa) return false;

  const karyawan = semuaKaryawan.find((u) => u.id === pengajuan.karyawanId);
  const namaKary = karyawan?.nama ?? "(tidak dikenal)";
  const jabatan = karyawan?.jabatan ?? "";

  const mulai = pengajuan.tanggalMulai instanceof Date
    ? pengajuan.tanggalMulai
    : new Date(pengajuan.tanggalMulai);
  const selesai = pengajuan.tanggalSelesai instanceof Date
    ? pengajuan.tanggalSelesai
    : new Date(pengajuan.tanggalSelesai);
  const durasi = lamaHari(mulai, selesai);

  const urlPersetujuan = `${typeof window !== "undefined" ? window.location.origin : ""}/admin/cuti?status=menunggu`;

  const pesan =
    `*[Portal HRIS] Pengajuan Cuti Baru*\n\n` +
    `Halo Bu ${hrd.nama} (HRD),\n` +
    `Ada pengajuan cuti baru yang membutuhkan persetujuan Anda:\n\n` +
    ` *Nama* : ${namaKary}${jabatan ? ` (${jabatan})` : ""}\n` +
    ` *Tanggal* : ${formatTanggal(mulai)} s/d ${formatTanggal(selesai)}\n` +
    ` *Durasi* : ${durasi} Hari Kerja\n` +
    ` *Alasan* : ${pengajuan.alasan}\n\n` +
    `Klik tautan berikut untuk memutuskan:\n` +
    urlPersetujuan;

  const url = `https://wa.me/${hrd.noWa}?text=${encodeURIComponent(pesan)}`;
  if (typeof window !== "undefined") {
    window.open(url, "_blank");
  }
  return true;
}

export async function kirimWaKeputusanCuti({ karyawanId, tanggalMulai, tanggalSelesai, status, catatanHrd }) {
  const semuaKaryawan = await ambilSemuaKaryawan();
  const karyawan = semuaKaryawan.find((u) => u.id === karyawanId);
  if (!karyawan || !karyawan.noWa) return false;

  const mulai = tanggalMulai instanceof Date ? tanggalMulai : new Date(tanggalMulai);
  const selesai = tanggalSelesai instanceof Date ? tanggalSelesai : new Date(tanggalSelesai);

  const disetujui = status === "disetujui";
  const labelStatus = disetujui ? "DISETUJUI" : "DITOLAK";
  const catatan = catatanHrd?.trim() || "Tidak ada catatan tambahan.";
  const urlDetail = `${typeof window !== "undefined" ? window.location.origin : ""}/cuti`;

  let pesan;
  if (disetujui) {
    pesan =
      `*[Portal Sedap] Pengajuan Cuti Disetujui*\n\n` +
      `Halo ${karyawan.nama},\n` +
      `Pengajuan cuti Anda telah *${labelStatus}* oleh HRD.\n\n` +
      ` *Periode* : ${formatTanggal(mulai)} - ${formatTanggal(selesai)}\n` +
      ` *Catatan* : "${catatan}"\n\n` +
      `Selamat beristirahat!\n\n` +
      `Lihat detail: ${urlDetail}`;
  } else {
    pesan =
      `*[Portal Sedap] Pengajuan Cuti Ditolak*\n\n` +
      `Halo ${karyawan.nama},\n` +
      `Mohon maaf, pengajuan cuti Anda telah *${labelStatus}* oleh HRD.\n\n` +
      ` *Periode* : ${formatTanggal(mulai)} - ${formatTanggal(selesai)}\n` +
      ` *Alasan Penolakan* : "${catatan}"\n\n` +
      `Silakan ajukan ulang dengan tanggal lain atau hubungi HRD untuk informasi lebih lanjut.\n\n` +
      `Lihat detail: ${urlDetail}`;
  }

  const url = `https://wa.me/${karyawan.noWa}?text=${encodeURIComponent(pesan)}`;
  if (typeof window !== "undefined") {
    window.open(url, "_blank");
  }
  return true;
}
