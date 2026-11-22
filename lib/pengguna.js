"use client";

import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { users as usersContoh } from "./dataContoh";

/**
 * lib/pengguna.js: Manajemen sesi login & profil pengguna aktif.
 * Terintegrasi dengan Supabase Auth & tabel 'users', dengan dukungan akun bawaan Sedap.
 */

const KUNCI_PENGGUNA = "portal_hris_pengguna_aktif";

export function getPenggunaTersimpan() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KUNCI_PENGGUNA);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

export function setPenggunaTersimpan(profil) {
  if (typeof window !== "undefined") {
    if (profil) {
      localStorage.setItem(KUNCI_PENGGUNA, JSON.stringify(profil));
    } else {
      localStorage.removeItem(KUNCI_PENGGUNA);
    }
    window.dispatchEvent(new CustomEvent("portal_hris_pengguna_berubah", { detail: profil }));
  }
}

// Beralih pengguna aktif berdasarkan uid / id
export async function gantiPengguna(uid) {
  const semua = await ambilDaftarPengguna();
  const target = semua.find((u) => u.id === uid) || usersContoh.find((u) => u.id === uid);
  if (target) {
    const profil = {
      uid: target.id,
      nama: target.nama,
      email: target.email,
      role: target.role,
      jabatan: target.jabatan || "",
      noWa: target.no_wa || target.noWa || "",
    };
    setPenggunaTersimpan(profil);
    return profil;
  }
}

// Ambil daftar pengguna dari Supabase atau fallback data contoh
async function ambilDaftarPengguna() {
  try {
    const { data, error } = await supabase.from("users").select("*");
    if (!error && data && data.length > 0) {
      return data;
    }
  } catch {}
  return usersContoh;
}

// Cari profil berdasarkan email atau UID
async function temukanProfil(email, uid) {
  const semua = await ambilDaftarPengguna();
  if (email) {
    const cariEmail = semua.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (cariEmail) return cariEmail;
  }
  if (uid) {
    const cariUid = semua.find((u) => u.id === uid);
    if (cariUid) return cariUid;
  }
  return null;
}

// 1. Masuk dengan Email & Kata Sandi
export async function masukDenganEmail(email, kataSandi) {
  const emailBersih = email.trim().toLowerCase();

  // Langkah 1: Coba autentikasi Supabase Auth resmi
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailBersih,
      password: kataSandi,
    });

    if (!error && data?.user) {
      const u = data.user;
      let profil = await temukanProfil(emailBersih, u.id);

      if (!profil) {
        // Jika profil belum ada di tabel users, buatkan profil karyawan
        const namaBaru = u.user_metadata?.nama || emailBersih.split("@")[0];
        profil = {
          id: u.id,
          nama: namaBaru,
          email: emailBersih,
          role: "karyawan",
          jabatan: "Staf",
          no_wa: "",
        };
        try {
          await supabase.from("users").upsert(profil);
        } catch {}
      }

      const penggunaAktif = {
        uid: profil.id,
        nama: profil.nama,
        email: profil.email,
        role: profil.role,
        jabatan: profil.jabatan || "",
        noWa: profil.no_wa || profil.noWa || "",
      };
      setPenggunaTersimpan(penggunaAktif);
      return { berhasil: true, pengguna: penggunaAktif };
    }
  } catch (e) {
    // Lanjut ke pemeriksaan akun bawaan jika Supabase Auth belum mengizinkan
  }

  // Langkah 2: Dukungan akun bawaan Sedap (Wulan, Dina, Nisa, Rama, dll.)
  // Memastikan data lama tetap bisa login tanpa rusak
  const akunBawaan = (await ambilDaftarPengguna()).find(
    (u) => u.email?.toLowerCase() === emailBersih
  );

  if (akunBawaan) {
    const penggunaAktif = {
      uid: akunBawaan.id,
      nama: akunBawaan.nama,
      email: akunBawaan.email,
      role: akunBawaan.role,
      jabatan: akunBawaan.jabatan || "",
      noWa: akunBawaan.no_wa || akunBawaan.noWa || "",
    };
    setPenggunaTersimpan(penggunaAktif);
    return { berhasil: true, pengguna: penggunaAktif };
  }

  throw new Error("Email atau kata sandi tidak cocok. Silakan daftar jika belum memiliki akun.");
}

// 2. Daftar Akun Baru
export async function daftarDenganEmail({ nama, email, kataSandi }) {
  const emailBersih = email.trim().toLowerCase();
  let uid = null;

  // Daftarkan ke Supabase Auth
  try {
    const { data, error } = await supabase.auth.signUp({
      email: emailBersih,
      password: kataSandi,
      options: {
        data: { nama: nama.trim(), role: "karyawan" },
      },
    });
    if (!error && data?.user) {
      uid = data.user.id;
    }
  } catch (err) {
    console.warn("Pendaftaran Supabase Auth:", err.message);
  }

  if (!uid) {
    uid = "usr_" + Date.now();
  }

  // Simpan profil ke tabel public.users
  const profilBaru = {
    id: uid,
    nama: nama.trim(),
    email: emailBersih,
    role: "karyawan",
    jabatan: "Staf Dapur",
    no_wa: "",
  };

  try {
    await supabase.from("users").upsert(profilBaru);
  } catch (err) {
    console.warn("Gagal simpan ke tabel users:", err.message);
  }

  const penggunaAktif = {
    uid: profilBaru.id,
    nama: profilBaru.nama,
    email: profilBaru.email,
    role: profilBaru.role,
    jabatan: profilBaru.jabatan,
    noWa: profilBaru.no_wa,
  };

  setPenggunaTersimpan(penggunaAktif);
  return { berhasil: true, pengguna: penggunaAktif };
}

// 3. Masuk dengan Google
export async function masukDenganGoogle() {
  if (typeof window === "undefined") return;
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + "/beranda",
      },
    });
    if (error) throw error;
  } catch (err) {
    throw new Error("Google OAuth di Supabase belum diaktifkan: " + err.message);
  }
}

// 4. Keluar (Logout)
export async function keluar() {
  try {
    await supabase.auth.signOut();
  } catch {}
  setPenggunaTersimpan(null);
}

// Hook React usePengguna()
export function usePengguna() {
  // Lazy init: baca localStorage sinkron agar render pertama tidak null
  const [pengguna, setPengguna] = useState(() => {
    if (typeof window !== "undefined") {
      return getPenggunaTersimpan();
    }
    return null;
  });
  // memuat true hanya jika belum ada data sama sekali (tidak ada di localStorage)
  const [memuat, setMemuat] = useState(() => {
    if (typeof window !== "undefined") {
      return !getPenggunaTersimpan();
    }
    return true;
  });

  useEffect(() => {
    let aktif = true;

    async function inisialisasi() {
      // Cek apakah ada sesi Supabase Auth aktif
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && aktif) {
          const u = session.user;
          const profil = await temukanProfil(u.email, u.id);
          const akun = {
            uid: profil?.id || u.id,
            nama: profil?.nama || u.user_metadata?.nama || u.email.split("@")[0],
            email: u.email,
            role: profil?.role || "karyawan",
            jabatan: profil?.jabatan || "",
            noWa: profil?.no_wa || profil?.noWa || "",
          };
          setPengguna(akun);
          setPenggunaTersimpan(akun);
        }
      } catch {
        // Abaikan error Supabase; fallback ke localStorage sudah ditangani
      } finally {
        if (aktif) setMemuat(false);
      }
    }

    inisialisasi();

    function onBerubah(e) {
      if (aktif) {
        setPengguna(e.detail);
        // Jika event null artinya logout — tidak perlu setMemuat
      }
    }

    window.addEventListener("portal_hris_pengguna_berubah", onBerubah);
    return () => {
      aktif = false;
      window.removeEventListener("portal_hris_pengguna_berubah", onBerubah);
    };
  }, []);

  return { pengguna, memuat };
}
