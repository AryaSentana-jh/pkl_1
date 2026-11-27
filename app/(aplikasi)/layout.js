"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { usePengguna } from "@/lib/pengguna";
import BilahAtas from "@/components/BilahAtas";
import MenuSamping from "@/components/MenuSamping";
import Memuat from "@/components/Memuat";
import AksesDitolak from "@/components/AksesDitolak";

/**
 * Layout semua halaman di dalam (aplikasi) dengan Route Guard:
 * 1. Menampilkan Memuat selama membaca status sesi.
 * 2. Mengarahkan ke /masuk jika belum masuk.
 * 3. Menampilkan AksesDitolak jika bukan HRD membuka halaman /admin.
 */
export default function LayoutAplikasi({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { pengguna, memuat } = usePengguna();

  useEffect(() => {
    if (!memuat && !pengguna) {
      router.replace("/masuk");
    }
  }, [pengguna, memuat, router]);

  if (memuat) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-latar p-8">
        <Memuat />
      </div>
    );
  }

  if (!pengguna) {
    return null;
  }

  // pathname di group route (aplikasi) dimulai dengan /admin
  const diHalamanAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const bukanHrd = pengguna.role !== "hrd";

  return (
    <div className="flex min-h-screen flex-col bg-latar text-teks transition-colors duration-200">
      <BilahAtas />
      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="bg-tinta md:w-64 md:shrink-0">
          <Suspense>
            <MenuSamping />
          </Suspense>
        </aside>
        <main className="min-w-0 flex-1 p-4 md:p-8">
          <div className="mx-auto max-w-5xl">
            {diHalamanAdmin && bukanHrd ? (
              <AksesDitolak />
            ) : (
              <Suspense fallback={<Memuat />}>{children}</Suspense>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
