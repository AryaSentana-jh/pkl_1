"use client";

import { useTema } from "@/lib/tema";
import Ikon from "./Ikon";

export default function TombolTema({ varian = "bilah-atas", className = "" }) {
  const { adalahGelap, beralihTema, sudahSiap } = useTema();

  const gayaVarian =
    varian === "bilah-atas"
      ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
      : "border-tinta/15 bg-panel text-tinta shadow-tipis hover:bg-latar";

  return (
    <button
      type="button"
      onClick={beralihTema}
      className={`relative inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${gayaVarian} ${className}`}
      title={adalahGelap ? "Beralih ke Mode Terang (Siang)" : "Beralih ke Mode Gelap (Malam)"}
      aria-label={adalahGelap ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
    >
      {sudahSiap ? (
        adalahGelap ? (
          <Ikon nama="matahari" className="h-4 w-4 text-kunyit" />
        ) : (
          <Ikon nama="bulan" className="h-4 w-4 text-kunyit" />
        )
      ) : (
        <span className="h-4 w-4 inline-block" />
      )}
      <span className="hidden sm:inline">
        {adalahGelap ? "Mode Terang" : "Mode Gelap"}
      </span>
    </button>
  );
}
