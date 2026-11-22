"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePengguna } from "@/lib/pengguna";
import { useAmbilData } from "@/lib/useAmbilData";
import { ambilPresensi, simpanPresensiMasuk, simpanPresensiPulang } from "@/lib/data";
import { bulanIni, formatBulan, formatJam, formatTanggal, terlambat, tanggalHariIni } from "@/lib/waktu";
import KepalaHalaman from "@/components/KepalaHalaman";
import Ikon from "@/components/Ikon";
import Memuat from "@/components/Memuat";
import Kosong from "@/components/Kosong";
import Gagal from "@/components/Gagal";

// Presensi Saya (PRD 4.3)
export default function HalamanPresensi() {
  const { pengguna } = usePengguna();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Bulan disimpan di alamat (?bulan=2026-09) supaya tetap terpilih saat dimuat ulang
  const dariAlamat = searchParams.get("bulan");
  const bulan = /^\d{4}-\d{2}$/.test(dariAlamat ?? "") ? dariAlamat : bulanIni();

  const { status, data, cobaLagi } = useAmbilData(() => ambilPresensi(pengguna.uid, bulan), [pengguna.uid, bulan]);

  const [catatMasukBaru, setCatatMasukBaru] = useState(null);
  const [catatPulangBaru, setCatatPulangBaru] = useState(null);
  const [pesanPresensi, setPesanPresensi] = useState("");
  const [sedangSimpan, setSedangSimpan] = useState(false);

  const hariIni = tanggalHariIni();
  const presensiHariIni = Array.isArray(data) ? data.find((item) => item.tanggal === hariIni) : null;
  const jamMasuk = catatMasukBaru ?? (presensiHariIni?.jamMasuk ? new Date(presensiHariIni.jamMasuk) : null);
  const jamPulang = catatPulangBaru ?? (presensiHariIni?.jamPulang ? new Date(presensiHariIni.jamPulang) : null);

  async function tanganiMasuk() {
    setSedangSimpan(true);
    const sekarang = new Date();
    setCatatMasukBaru(sekarang);
    try {
      await simpanPresensiMasuk({ karyawanId: pengguna.uid, tanggal: hariIni, jamMasuk: sekarang });
      setPesanPresensi("Presensi masuk berhasil dicatat ke Firestore.");
      cobaLagi();
    } catch (e) {
      setPesanPresensi("Presensi masuk tersimpan di sesi lokal (" + e.message + ")");
    } finally {
      setSedangSimpan(false);
    }
  }

  async function tanganiPulang() {
    setSedangSimpan(true);
    const sekarang = new Date();
    setCatatPulangBaru(sekarang);
    try {
      await simpanPresensiPulang({ karyawanId: pengguna.uid, tanggal: hariIni, jamPulang: sekarang });
      setPesanPresensi("Presensi pulang berhasil dicatat ke Firestore.");
      cobaLagi();
    } catch (e) {
      setPesanPresensi("Presensi pulang tersimpan di sesi lokal (" + e.message + ")");
    } finally {
      setSedangSimpan(false);
    }
  }

  const jumlahTerlambat = data ? data.filter((p) => terlambat(p.jamMasuk)).length : 0;

  return (
    <div className="space-y-8">
      <KepalaHalaman judul="Presensi Saya" keterangan="Catat jam masuk saat tiba dan jam pulang sebelum meninggalkan dapur." ikon="jam" />

      <section className="kartu grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="text-sm font-semibold tracking-wide text-sedap uppercase">Hari ini</p>
          <p className="mt-1 text-2xl font-bold text-tinta tabular-nums">
            {jamMasuk === null && "Belum presensi"}
            {jamMasuk !== null && jamPulang === null && `Masuk pukul ${formatJam(jamMasuk)}`}
            {jamPulang !== null && `Pulang pukul ${formatJam(jamPulang)}`}
          </p>
          {jamMasuk !== null && (
            <p className="mt-1 text-sm font-semibold text-redup">
              {terlambat(jamMasuk) ? "Terlambat. " : "Tepat waktu. "}
              {pesanPresensi || "Tersimpan di sistem."}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={tanganiMasuk}
            disabled={jamMasuk !== null || sedangSimpan}
            className="tombol-utama px-6 py-3 text-lg"
          >
            <Ikon nama="masuk" />
            Catat Masuk
          </button>
          <button
            type="button"
            onClick={tanganiPulang}
            disabled={jamMasuk === null || jamPulang !== null || sedangSimpan}
            className="tombol-kunyit px-6 py-3 text-lg"
          >
            <Ikon nama="keluar" />
            Catat Pulang
          </button>
        </div>
      </section>

      <section className="kartu overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tinta/10 p-5">
          <label className="flex items-center gap-3 font-bold text-tinta">
            Riwayat bulan
            <input
              type="month"
              value={bulan}
              onChange={(e) => e.target.value && router.replace(`/presensi?bulan=${e.target.value}`)}
              className="isian w-auto py-1.5"
            />
          </label>
          {status === "berhasil" && (
            <div className="flex gap-3 tabular-nums">
              <span className="rounded-xl border border-tinta/10 bg-sedap px-4 py-1.5 font-bold text-white">
                <span className="text-xl font-bold">{data.length}</span> hadir
              </span>
              <span className="rounded-xl border border-tinta/10 bg-ditolak/15 px-4 py-1.5 font-bold text-tinta">
                <span className="text-xl font-bold">{jumlahTerlambat}</span> terlambat
              </span>
            </div>
          )}
        </div>

        <div className="p-5">
          {status === "memuat" && <Memuat />}
          {status === "gagal" && <Gagal onCobaLagi={cobaLagi} />}
          {status === "berhasil" && data.length === 0 && (
            <Kosong teks={`Belum ada catatan presensi di ${formatBulan(bulan)}. Pilih bulan lain untuk melihat riwayat.`} />
          )}
          {status === "berhasil" && data.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-tinta/10">
              <table className="tabel">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Jam Masuk</th>
                    <th>Jam Pulang</th>
                    <th>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((p) => (
                    <tr key={p.id} className={terlambat(p.jamMasuk) ? "bg-ditolak/5" : ""}>
                      <td className="font-semibold">{formatTanggal(p.tanggal)}</td>
                      <td>{formatJam(p.jamMasuk)}</td>
                      <td>{formatJam(p.jamPulang)}</td>
                      <td>
                        {terlambat(p.jamMasuk) ? (
                          <span className="font-semibold text-red-700">Terlambat</span>
                        ) : (
                          <span className="font-semibold text-sedap">Tepat waktu</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
