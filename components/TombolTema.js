"use client";

import { useTema } from "@/lib/tema";
import Ikon from "./Ikon";

export default function TombolTema({ varian = "bilah-atas", className = "" }) {
  const { adalahGelap, beralihTema, sudahSiap } = useTema();

  const gayaVarian =
    varian === "bilah-atas"
      ? "border-white/20 bg-white/10 text-white hover:bg-white/25 active:scale-95 shadow-sm"
      : "border-tinta/20 bg-panel text-tinta shadow-tipis hover:bg-latar active:scale-95";

  return (
    <button
      type="button"
      onClick={beralihTema}
      className={`relative inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition select-none ${gayaVarian} ${className}`}
      title={adalahGelap ? "Klik untuk beralih ke Mode Terang (Siang)" : "Klik untuk beralih ke Mode Gelap (Malam)"}
      aria-label={adalahGelap ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
    >
      {sudahSiap && adalahGelap ? (
        <Ikon nama="matahari" className="h-4 w-4 text-kunyit shrink-0" />
      ) : (
        <Ikon nama="bulan" className="h-4 w-4 text-kunyit shrink-0" />
      )}
      <span className="whitespace-nowrap">
        {sudahSiap && adalahGelap ? "Mode Terang" : "Mode Gelap"}
      </span>
    </button>
  );
}
