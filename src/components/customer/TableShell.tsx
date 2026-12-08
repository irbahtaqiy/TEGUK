"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { TableCartProvider, useTableCart } from "@/lib/client/cart-store";
import {
  BellServiceIcon,
  CartBagIcon,
  KalaLogo,
  QrCodeIcon,
} from "@/components/icons/KalaIcons";
import { CartDrawerModal } from "@/components/customer/CartDrawerModal";
import { ServiceCallModal } from "@/components/customer/ServiceCallModal";
import { formatRupiah } from "@/lib/format";

interface TableInfo {
  id: string;
  code: string;
  name: string;
  area: string;
  seats: number;
}

function TableShellInner({
  table,
  token,
  children,
}: {
  table: TableInfo;
  token: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { itemCount, subtotal } = useTableCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [verifyState, setVerifyState] = useState<"loading" | "valid" | "invalid">(
    "loading"
  );
  const [verifyError, setVerifyError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!token) {
        setVerifyState("invalid");
        setVerifyError(
          "Token QR meja tidak ditemukan. Silakan scan ulang QR yang terpasang di meja Anda."
        );
        return;
      }
      try {
        const res = await fetch(
          `/api/tables/${encodeURIComponent(table.code)}/verify?t=${encodeURIComponent(token)}`
        );
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data.valid) {
          setVerifyState("invalid");
          setVerifyError(data.error || "Sesi QR meja tidak valid.");
        } else {
          setVerifyState("valid");
        }
      } catch {
        if (!active) return;
        setVerifyState("invalid");
        setVerifyError("Gagal memverifikasi meja. Periksa jaringan Wi-Fi Anda.");
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [table.code, token]);

  const isTrackerPage = pathname.includes("/pesanan/");
  const menuHref = `/m/${encodeURIComponent(table.code)}?t=${encodeURIComponent(token)}`;

  if (verifyState === "loading") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF7F2] px-4 text-center">
        <KalaLogo />
        <p className="mt-5 text-sm font-medium text-[#525E57]">
          Menghubungkan ke {table.name}...
        </p>
      </div>
    );
  }

  if (verifyState === "invalid") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF7F2] px-4 py-10 text-center">
        <KalaLogo />
        <h1 className="mt-6 font-display text-2xl font-medium text-[#232A26]">
          Sesi QR Meja Tidak Valid
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#525E57]">
          {verifyError}
        </p>
        <Link
          href="/"
          className="press-tactile mt-6 inline-flex min-h-11 items-center rounded-full bg-[#356854] px-5 text-sm font-semibold text-white hover:bg-[#295242]"
        >
          Kembali ke Beranda TEGUK
        </Link>
      </div>
    );
  }

  return (
    <div className="teguk-dream-canvas flex min-h-dvh flex-col text-[#232A26]">
      <header className="sticky top-0 z-30 px-3 pt-2 lg:px-6 lg:pt-3.5">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 rounded-full border border-white/85 bg-white/75 px-3.5 py-2 shadow-[0_10px_32px_rgba(35,42,38,0.07)] backdrop-blur-xl lg:px-5 lg:py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3.5">
            <Link href={menuHref} className="shrink-0" aria-label="Beranda meja TEGUK">
              <KalaLogo compact />
            </Link>
            <span className="inline-flex min-h-10 min-w-0 items-center gap-1.5 rounded-full border border-white/90 bg-[#EAF2EC]/90 px-3 text-xs font-semibold text-[#232A26] sm:px-3.5">
              <QrCodeIcon className="h-3.5 w-3.5 shrink-0 text-[#356854]" />
              <span className="truncate">
                {table.name}
                <span className="hidden sm:inline"> · {table.area}</span>
              </span>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setServiceOpen(true)}
              aria-label="Panggil pelayan ke meja"
              className="btn-glossy-pearl press-tactile inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[#232A26]"
            >
              <BellServiceIcon className="h-4 w-4 text-[#356854]" />
              <span className="hidden sm:inline">Pelayan</span>
            </button>

            {!isTrackerPage ? (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Buka keranjang berisi ${itemCount} item`}
                className="btn-glossy-sage press-tactile inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold text-white"
              >
                <CartBagIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Keranjang</span>
                <span className="font-mono-spec rounded-full bg-white/20 px-2 py-0.5 text-[11px]">
                  {itemCount}
                </span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main className={itemCount > 0 && !isTrackerPage ? "flex-1 pb-28" : "flex-1 pb-12"}>
        {children}
      </main>

      <footer className="border-t border-[#E3DED5] bg-[#F3EDE2] py-5">
        <div className="mx-auto flex max-w-[1160px] flex-col items-start justify-between gap-2 px-4 text-xs text-[#525E57] sm:flex-row sm:items-center sm:px-8">
          <p>
            TEGUK Kopi &amp; Warung · {table.name} ({table.area}) · Pajajaran Indah, Bogor
          </p>
          <div className="flex items-center gap-4">
            <Link href="/" className="font-semibold text-[#232A26] hover:underline">
              Ganti Meja
            </Link>
            <Link
              href="/staff"
              className="font-semibold text-[#525E57] hover:text-[#232A26]"
            >
              Portal Staf
            </Link>
          </div>
        </div>
      </footer>

      {itemCount > 0 && !isTrackerPage ? (
        <div className="floating-pastel-bar safe-bottom-bar fixed inset-x-0 bottom-0 z-30 px-4 pt-3 shadow-[0_-8px_28px_rgba(35,42,38,0.08)]">
          <div className="mx-auto max-w-xl">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="press-tactile flex min-h-12 w-full items-center justify-between rounded-full bg-[#356854] px-5 py-3 text-sm font-semibold text-white hover:bg-[#295242]"
            >
              <span className="inline-flex items-center gap-2">
                <CartBagIcon className="h-5 w-5" />
                <span>Lihat Keranjang ({itemCount} item)</span>
              </span>
              <span className="font-mono-spec">{formatRupiah(subtotal)}</span>
            </button>
          </div>
        </div>
      ) : null}

      <CartDrawerModal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        tableName={table.name}
      />

      <ServiceCallModal
        open={serviceOpen}
        onClose={() => setServiceOpen(false)}
        tableCode={table.code}
        tableToken={token}
        tableName={table.name}
      />
    </div>
  );
}

export function TableShell({
  table,
  children,
}: {
  table: TableInfo;
  children: React.ReactNode;
}) {
  const searchParams = useSearchParams();
  const token = searchParams.get("t") || "";

  return (
    <TableCartProvider tableCode={table.code} tableToken={token}>
      <TableShellInner table={table} token={token}>
        {children}
      </TableShellInner>
    </TableCartProvider>
  );
}
