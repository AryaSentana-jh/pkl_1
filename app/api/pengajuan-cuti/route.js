import { NextResponse } from "next/server";

// Data contoh pengajuan cuti (simulasi database)
const pengajuanCuti = [
  {
    id: "C001",
    karyawanId: "dina",
    nama: "Dina",
    tanggalMulai: "2026-09-24",
    tanggalSelesai: "2026-09-25",
    alasan: "Menghadiri pernikahan saudara di Bandung",
    status: "disetujui",
  },
  {
    id: "C002",
    karyawanId: "dina",
    nama: "Dina",
    tanggalMulai: "2026-10-01",
    tanggalSelesai: "2026-10-02",
    alasan: "Urusan keluarga",
    status: "ditolak",
  },
  {
    id: "C003",
    karyawanId: "nisa",
    nama: "Nisa",
    tanggalMulai: "2026-10-19",
    tanggalSelesai: "2026-10-21",
    alasan: "Liburan bersama keluarga",
    status: "menunggu",
  },
];

// Penghitung ID otomatis
let hitungId = pengajuanCuti.length;

// GET /api/pengajuan-cuti — Mengambil seluruh daftar pengajuan cuti
export async function GET() {
  return NextResponse.json(
    { berhasil: true, data: pengajuanCuti },
    { status: 200 }
  );
}

// POST /api/pengajuan-cuti — Membuat pengajuan cuti baru dengan validasi
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { berhasil: false, pesan: "Body request harus berupa JSON yang valid." },
      { status: 400 }
    );
  }

  const { karyawanId, tanggalMulai, tanggalSelesai, alasan } = body;

  // Validasi 1: Semua field wajib diisi
  if (!karyawanId || !tanggalMulai || !tanggalSelesai || !alasan?.trim()) {
    return NextResponse.json(
      {
        berhasil: false,
        pesan: "Semua field wajib diisi: karyawanId, tanggalMulai, tanggalSelesai, alasan.",
      },
      { status: 400 }
    );
  }

  // Validasi 2: tanggalSelesai harus >= tanggalMulai
  if (tanggalSelesai < tanggalMulai) {
    return NextResponse.json(
      {
        berhasil: false,
        pesan: "tanggalSelesai harus sama atau setelah tanggalMulai.",
      },
      { status: 400 }
    );
  }

  // Buat pengajuan baru
  hitungId++;
  const idBaru = `C${String(hitungId).padStart(3, "0")}`;
  const pengajuanBaru = {
    id: idBaru,
    karyawanId,
    tanggalMulai,
    tanggalSelesai,
    alasan,
    status: "menunggu",
  };

  pengajuanCuti.push(pengajuanBaru);

  return NextResponse.json(
    {
      berhasil: true,
      pesan: "Pengajuan cuti berhasil dibuat.",
      data: pengajuanBaru,
    },
    { status: 201 }
  );
}
