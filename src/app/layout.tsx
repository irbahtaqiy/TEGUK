import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Mono, Figtree } from "next/font/google";
import { MotionRoot } from "@/components/ui/MotionRoot";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "TEGUK | Rumah Kaca Kopi & Warung Nusantara",
  description:
    "Pesan langsung dari meja di rumah kaca TEGUK. Racik kopi di Barista Pour Studio dan susun piring lauk Nusantara di Etalase Warung.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#EFEBE3",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-type="place"
      className={`${bricolage.variable} ${figtree.variable} ${dmMono.variable}`}
    >
      <body className="min-h-dvh bg-[#EFEBE3] text-[#181A17] antialiased selection:bg-[#1B4D3E] selection:text-[#EFEBE3]">
        <MotionRoot>{children}</MotionRoot>
      </body>
    </html>
  );
}
