"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import KerangkaPublik from "@/components/KerangkaPublik";
import { masukDenganEmail, masukDenganGoogle, gantiPengguna } from "@/lib/pengguna";

// Halaman Masuk (PRD 4.1)
export default function HalamanMasuk() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [galat, setGalat] = useState({});
  const [pesan, setPesan] = useState("");
  const [memproses, setMemproses] = useState(false);

  async function kirim(e) {
    e.preventDefault();
    const g = {};
    if (!email.trim()) g.email = "Email wajib diisi.";
    if (kataSandi.length < 6) g.kataSandi = "Kata sandi minimal 6 karakter.";
    setGalat(g);
    if (Object.keys(g).length > 0) return;

    setMemproses(true);
    setPesan("");
    try {
      const res = await masukDenganEmail(email, kataSandi);
      if (res?.pengguna) {
        if (res.pengguna.role === "hrd") {
          router.push("/admin");
        } else {
          router.push("/beranda");
        }
      }
    } catch (err) {
      setPesan(err.message || "Gagal masuk.");
    } finally {
      setMemproses(false);
    }
  }

  async function tanganiGoogle() {
    setMemproses(true);
    setPesan("");
    try {
      await masukDenganGoogle();
    } catch (err) {
      setPesan(err.message);
      setMemproses(false);
    }
  }

  async function masukCepat(uid) {
    setMemproses(true);
    const profil = await gantiPengguna(uid);
    if (profil?.role === "hrd") {
      router.push("/admin");
    } else {
      router.push("/beranda");
    }
  }

  return (
    <KerangkaPublik judul="Masuk">
      <form onSubmit={kirim} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="contoh: wulan@sedap.id atau dina@sedap.id"
            className="isian"
          />
          {galat.email && <p className="galat">{galat.email}</p>}
        </div>
        <div>
          <label htmlFor="kataSandi" className="label">Kata sandi</label>
          <input
            id="kataSandi"
            type="password"
            autoComplete="current-password"
            value={kataSandi}
            onChange={(e) => setKataSandi(e.target.value)}
            placeholder="Minimal 6 karakter"
            className="isian"
          />
          {galat.kataSandi && <p className="galat">{galat.kataSandi}</p>}
        </div>
        <button type="submit" disabled={memproses} className="tombol-utama w-full py-3 text-lg">
          {memproses ? "Memproses..." : "Masuk"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-sm font-bold text-redup">
        <span className="h-0.5 flex-1 bg-tinta/15" />
        atau
        <span className="h-0.5 flex-1 bg-tinta/15" />
      </div>

      <button type="button" onClick={tanganiGoogle} disabled={memproses} className="tombol-kedua w-full py-3">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-kunyit text-sm font-bold text-tinta">G</span>
        Masuk dengan Google
      </button>

      {/* Akses Cepat Akun Contoh untuk Kemudahan Pengujian */}
      <div className="mt-6 rounded-2xl border border-tinta/10 bg-krem/60 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-redup">Akses Cepat Pengujian:</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => masukCepat("wulan")}
            disabled={memproses}
            className="flex-1 rounded-xl border border-tinta/15 bg-white px-3 py-2 text-xs font-bold text-tinta shadow-tipis transition hover:bg-kunyit hover:text-tinta"
          >
            Masuk sbg Wulan (HRD)
          </button>
          <button
            type="button"
            onClick={() => masukCepat("dina")}
            disabled={memproses}
            className="flex-1 rounded-xl border border-tinta/15 bg-white px-3 py-2 text-xs font-bold text-tinta shadow-tipis transition hover:bg-sedap hover:text-white"
          >
            Masuk sbg Dina (Karyawan)
          </button>
        </div>
      </div>

      {pesan && (
        <p role="status" className="mt-5 rounded-xl border border-ditolak/30 bg-ditolak/10 p-3 text-sm font-semibold text-ditolak">
          {pesan}
        </p>
      )}

      <p className="mt-6 text-center text-sm font-medium text-redup">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-semibold text-sedap hover:underline">
          Daftar
        </Link>
      </p>
    </KerangkaPublik>
  );
}
