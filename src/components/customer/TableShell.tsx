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
        setVerifyError("Gagal memverifikasi meja. Periksa jaringan Wi-Fi kafe Anda.");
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
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF6F0] px-4 text-center">
        <KalaLogo />
        <p className="mt-5 text-sm font-medium text-[#5C4D42]">
          Memverifikasi sesi QR untuk {table.name}...
        </p>
      </div>
    );
  }

  if (verifyState === "invalid") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF6F0] px-4 py-10 text-center">
        <KalaLogo />
        <h1 className="mt-6 font-display text-2xl font-semibold text-[#1E1611]">
          Sesi QR Meja Tidak Valid
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5C4D42]">
          {verifyError}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-[10px] bg-[#A84A14] px-5 text-sm font-semibold text-white hover:bg-[#9A3412]"
        >
          Pilih Meja dari Beranda Demo
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#FAF6F0] text-[#1E1611]">
      <header className="sticky top-0 z-30 border-b border-[#E2D7C8] bg-[#FAF6F0]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link href={menuHref} className="shrink-0">
              <KalaLogo compact />
            </Link>
            <span className="hidden h-5 w-px bg-[#D6C8B6] sm:inline-block" aria-hidden="true" />
            <span className="hidden rounded-full border border-[#D6C8B6] bg-[#EFE8DC] px-3 py-1 text-xs font-semibold text-[#1E1611] sm:inline-flex">
              {table.name} · {table.area}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setServiceOpen(true)}
              aria-label="Panggil pelayan ke meja"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-[#D6C8B6] bg-white px-3 text-xs font-semibold text-[#1E1611] transition-colors hover:bg-[#EFE8DC]"
            >
              <BellServiceIcon className="h-4 w-4 text-[#A84A14]" />
              <span className="hidden sm:inline">Panggil Pelayan</span>
            </button>

            {!isTrackerPage ? (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Buka keranjang berisi ${itemCount} item`}
                className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#1E1611] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#3A2D25]"
              >
                <CartBagIcon className="h-4 w-4" />
                <span className="tabular-nums">{itemCount}</span>
              </button>
            ) : null}
          </div>
        </div>
        <div className="border-t border-[#EFE8DC] bg-[#F5EFE6] px-4 py-1.5 text-xs font-semibold text-[#5C4D42] sm:hidden">
          {table.name} · {table.area} ({table.code})
        </div>
      </header>

      <main className={itemCount > 0 && !isTrackerPage && !isBuilderPage ? "pb-28" : "pb-12"}>
        {children}
      </main>

      {/* Floating mobile-friendly checkout bar on catalog view when cart has items */}
      {itemCount > 0 && !isTrackerPage && !isBuilderPage ? (
        <div className="safe-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-[#E2D7C8] bg-[#FAF6F0] px-4 pt-3 shadow-[0_-8px_24px_rgba(30,22,17,0.08)]">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex min-h-12 w-full items-center justify-between rounded-[12px] bg-[#A84A14] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9A3412]"
            >
              <span className="inline-flex items-center gap-2">
                <CartBagIcon className="h-5 w-5" />
                <span>Lihat Keranjang ({itemCount} item)</span>
              </span>
              <span className="tabular-nums">{formatRupiah(subtotal)}</span>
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
