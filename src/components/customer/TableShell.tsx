"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { TableCartProvider, useTableCart } from "@/lib/client/cart-store";
import {
  BellServiceIcon,
  CartBagIcon,
  KalaLogo,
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
  const isBuilderPage =
    pathname.includes("/racik-kopi") || pathname.includes("/racik-mangkuk");
  const menuHref = `/m/${encodeURIComponent(table.code)}?t=${encodeURIComponent(token)}`;

  if (verifyState === "loading") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#EFEBE3] px-4 text-center">
        <KalaLogo />
        <p className="mt-5 text-sm font-medium text-[#4B4F48]">
          Menghubungkan ke {table.name}...
        </p>
      </div>
    );
  }

  if (verifyState === "invalid") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#EFEBE3] px-4 py-10 text-center">
        <KalaLogo />
        <h1 className="mt-6 font-display text-2xl font-medium text-[#181A17]">
          Sesi QR Meja Tidak Valid
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4B4F48]">
          {verifyError}
        </p>
        <Link
          href="/"
          className="press-tactile mt-6 inline-flex min-h-11 items-center rounded-[6px] bg-[#1B4D3E] px-5 text-sm font-semibold text-white hover:bg-[#13392D]"
        >
          Kembali ke Beranda TEGUK
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#EFEBE3] text-[#181A17]">
      <header className="sticky top-0 z-30 border-b border-[#CFC8BA] bg-[#EFEBE3]">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link href={menuHref} className="shrink-0">
              <KalaLogo compact />
            </Link>
            <span
              className="hidden h-5 w-px bg-[#CFC8BA] sm:inline-block"
              aria-hidden="true"
            />
            <span className="font-mono-spec hidden border border-[#CFC8BA] bg-[#FAF8F4] px-2.5 py-1 text-xs font-medium text-[#181A17] sm:inline-flex">
              {table.name} / {table.area}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setServiceOpen(true)}
              aria-label="Panggil pelayan ke meja"
              className="press-tactile inline-flex min-h-11 items-center gap-2 rounded-[6px] border border-[#CFC8BA] bg-[#FAF8F4] px-3.5 text-xs font-semibold text-[#181A17] hover:bg-[#E3DDD2]"
            >
              <BellServiceIcon className="h-4 w-4 text-[#1B4D3E]" />
              <span className="hidden sm:inline">Panggil Pelayan</span>
            </button>

            {!isTrackerPage ? (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Buka keranjang berisi ${itemCount} item`}
                className="press-tactile inline-flex min-h-11 items-center gap-2 rounded-[6px] bg-[#162922] px-3.5 text-xs font-semibold text-[#EFEBE3] hover:bg-[#1B4D3E]"
              >
                <CartBagIcon className="h-4 w-4" />
                <span className="font-mono-spec">{itemCount}</span>
              </button>
            ) : null}
          </div>
        </div>
        <div className="font-mono-spec border-t border-[#CFC8BA] bg-[#E3DDD2] px-5 py-1.5 text-xs font-medium text-[#181A17] sm:hidden">
          {table.name} / {table.area} ({table.code})
        </div>
      </header>

      <main
        className={
          itemCount > 0 && !isTrackerPage && !isBuilderPage
            ? "pb-28"
            : "pb-14"
        }
      >
        {children}
      </main>

      {itemCount > 0 && !isTrackerPage && !isBuilderPage ? (
        <div className="floating-glass-bar safe-bottom-bar fixed inset-x-0 bottom-0 z-30 px-5 pt-3 shadow-[0_-12px_32px_rgba(18,24,21,0.22)]">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="press-tactile flex min-h-12 w-full items-center justify-between rounded-[8px] bg-[#EFEBE3] px-4 py-3 text-sm font-semibold text-[#162922] hover:bg-[#FAF8F4]"
            >
              <span className="inline-flex items-center gap-2.5">
                <CartBagIcon className="h-5 w-5 text-[#1B4D3E]" />
                <span>Lihat Keranjang ({itemCount} item)</span>
              </span>
              <span className="font-mono-spec font-semibold text-[#8B4519]">
                {formatRupiah(subtotal)}
              </span>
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
