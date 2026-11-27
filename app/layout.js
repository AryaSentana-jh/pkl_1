import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata = {
  title: "Portal HRIS Sedap",
  description: "Presensi dan cuti karyawan Sedap",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" suppressHydrationWarning className={`${inter.variable} h-full antialiased`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const tersimpan = localStorage.getItem('portal_hris_tema');
                const sistemGelap = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (tersimpan === 'dark' || (!tersimpan && sistemGelap)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
