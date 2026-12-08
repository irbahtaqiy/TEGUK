import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { MotionRoot } from "@/components/ui/MotionRoot";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["500", "600", "700"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kala Seduh & Dapur | Pesan Meja & Lab Racik Nusantara",
  description:
    "Sistem pemesanan QR meja untuk kedai kopi dan dapur Nusantara modern dengan Lab Racik Kopi dan Mangkuk interaktif.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF6F0",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${fraunces.variable} ${jakarta.variable}`}>
      <body className="min-h-dvh bg-[#FAF6F0] text-[#1E1611] antialiased selection:bg-[#A84A14] selection:text-white">
        <MotionRoot>{children}</MotionRoot>
      </body>
    </html>
  );
}
