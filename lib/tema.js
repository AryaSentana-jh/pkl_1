"use client";

import { useSyncExternalStore } from "react";

const KUNCI_TEMA = "portal_hris_tema";

function getSnapshot() {
  if (typeof window === "undefined") return "light";
  try {
    const tersimpan = localStorage.getItem(KUNCI_TEMA);
    if (tersimpan === "dark" || tersimpan === "light") {
      return tersimpan;
    }
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
  } catch {}
  return "light";
}

function getServerSnapshot() {
  return "light";
}

function subscribe(callback) {
  window.addEventListener("portal_hris_tema_berubah", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("portal_hris_tema_berubah", callback);
    window.removeEventListener("storage", callback);
  };
}

export function terapkanTema(mode) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  if (mode === "dark") {
    root.classList.add("dark");
    root.setAttribute("data-theme", "dark");
  } else {
    root.classList.remove("dark");
    root.setAttribute("data-theme", "light");
  }
}

export function useTema() {
  const tema = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function gantiTema(temaBaru) {
    terapkanTema(temaBaru);
    try {
      localStorage.setItem(KUNCI_TEMA, temaBaru);
    } catch {}
    window.dispatchEvent(new CustomEvent("portal_hris_tema_berubah", { detail: temaBaru }));
  }

  function beralihTema() {
    const sekarangGelap =
      (typeof document !== "undefined" && document.documentElement.classList.contains("dark")) ||
      tema === "dark";
    const baru = sekarangGelap ? "light" : "dark";
    gantiTema(baru);
  }

  return {
    tema,
    sudahSiap: true,
    adalahGelap: tema === "dark",
    beralihTema,
    gantiTema,
  };
}
