import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  DM_Mono,
  Figtree,
  Instrument_Serif,
} from "next/font/google";
import { MotionRoot } from "@/components/ui/MotionRoot";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-editorial",
  weight: "400",
  style: ["normal", "italic"],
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
  title: "TEGUK | Hub Pesan & Racik Kopi Warung",
  description:
    "Racik kopi sendiri, susun piring lauk Nusantara, dan pesan menu TEGUK langsung dari meja dalam satu tampilan ringkas.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF7F2",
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
      className={`${bricolage.variable} ${instrumentSerif.variable} ${figtree.variable} ${dmMono.variable}`}
    >
      <body className="min-h-dvh bg-[#FAF7F2] text-[#232A26] antialiased selection:bg-[#356854] selection:text-white">
        <MotionRoot>{children}</MotionRoot>
      </body>
    </html>
  );
}
