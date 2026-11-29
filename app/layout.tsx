import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FAMILIEN HAUS LIVING — Property Management System",
  description:
    "Sistem terintegrasi untuk mengelola properti, penyewa, keuangan, perawatan, dan laporan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
