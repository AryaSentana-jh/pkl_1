import { NextResponse } from "next/server";
import { ambilSemuaPengajuan, simpanPengajuanCuti } from "@/lib/data";
import { keTanggal } from "@/lib/waktu";

// GET /api/pengajuan-cuti — Mengambil seluruh daftar pengajuan cuti dari Firestore
export async function GET() {
  try {
    const daftar = await ambilSemuaPengajuan();
    const formatted = daftar.map((item) => ({
      id: item.id,
      karyawanId: item.karyawanId,
      nama: item.nama,
      tanggalMulai: item.tanggalMulai ? keTanggal(new Date(item.tanggalMulai)) : "",
      tanggalSelesai: item.tanggalSelesai ? keTanggal(new Date(item.tanggalSelesai)) : "",
      alasan: item.alasan,
      status: item.status,
    }));

    return NextResponse.json(
      { berhasil: true, data: formatted },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { berhasil: false, pesan: "Gagal mengambil data pengajuan cuti: " + err.message },
      { status: 500 }
    );
  }
}

// POST /api/pengajuan-cuti — Membuat pengajuan cuti baru dengan validasi dan disimpan ke Firestore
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

  try {
    const baru = await simpanPengajuanCuti({
      karyawanId,
      tanggalMulai,
      tanggalSelesai,
      alasan: alasan.trim(),
    });

    return NextResponse.json(
      {
        berhasil: true,
        pesan: "Pengajuan cuti berhasil dibuat.",
        data: {
          id: baru.id,
          karyawanId: baru.karyawanId,
          tanggalMulai,
          tanggalSelesai,
          alasan: baru.alasan,
          status: baru.status,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { berhasil: false, pesan: "Gagal menyimpan pengajuan cuti: " + err.message },
      { status: 500 }
    );
  }
}
