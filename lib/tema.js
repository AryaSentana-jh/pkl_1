"use client";

import { useEffect, useState } from "react";

const KUNCI_TEMA = "portal_hris_tema";

export function getTemaTersimpan() {
  if (typeof window === "undefined") return "light";
  try {
    const tersimpan = localStorage.getItem(KUNCI_TEMA);
    if (tersimpan === "dark" || tersimpan === "light") {
      return tersimpan;
    }
    // Periksa preferensi perangkat jika belum pernah disetel manual
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
  } catch {}
  return "light";
}

export function terapkanTema(mode) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  if (mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function useTema() {
  const [tema, setTema] = useState(() => {
    if (typeof window !== "undefined") {
      return getTemaTersimpan();
    }
    return "light";
  });
  const [sudahSiap, setSudahSiap] = useState(() => typeof window !== "undefined");

  useEffect(() => {
    // Pastikan DOM sinkron dengan state tema
    terapkanTema(tema);

    function onBerubah(e) {
      setTema(e.detail);
      terapkanTema(e.detail);
    }

    window.addEventListener("portal_hris_tema_berubah", onBerubah);
    return () => {
      window.removeEventListener("portal_hris_tema_berubah", onBerubah);
    };
  }, [tema]);

  function gantiTema(temaBaru) {
    setTema(temaBaru);
    terapkanTema(temaBaru);
    try {
      localStorage.setItem(KUNCI_TEMA, temaBaru);
    } catch {}
    window.dispatchEvent(new CustomEvent("portal_hris_tema_berubah", { detail: temaBaru }));
  }

  function beralihTema() {
    const baru = tema === "dark" ? "light" : "dark";
    gantiTema(baru);
  }

  return {
    tema,
    sudahSiap,
    adalahGelap: tema === "dark",
    beralihTema,
    gantiTema,
  };
}
