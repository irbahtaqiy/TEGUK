"use client";

import React, { useState } from "react";
import Link from "next/link";
import { TableCartProvider, useTableCart } from "@/lib/client/cart-store";
import { TableHubClient } from "@/components/customer/TableHubClient";
import { CartDrawerModal } from "@/components/customer/CartDrawerModal";
import { ServiceCallModal } from "@/components/customer/ServiceCallModal";
import { ModalDialog } from "@/components/ui/ModalDialog";
import {
  BellServiceIcon,
  CartBagIcon,
  CheckMarkIcon,
  KalaLogo,
  QrCodeIcon,
} from "@/components/icons/KalaIcons";
import { formatRupiah } from "@/lib/format";

export interface HubTableOption {
  id: string;
  code: string;
  name: string;
  area: string;
  seats: number;
  token: string;
  menuPath: string;
}

function HomeHubInner({
  tables,
  activeTable,
  onSelectTable,
}: {
  tables: HubTableOption[];
  activeTable: HubTableOption;
  onSelectTable: (t: HubTableOption) => void;
}) {
  const { itemCount, subtotal } = useTableCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [selectedArea, setSelectedArea] = useState<string>("all");

  const areas = Array.from(new Set(tables.map((t) => t.area)));
  const filteredTables =
    selectedArea === "all"
      ? tables
      : tables.filter((t) => t.area === selectedArea);

  return (
    <div className="teguk-dream-canvas flex min-h-dvh flex-col text-[#232A26]">
      {/* Floating Glass Pill Header (Desktop World Dock) */}
      <header className="sticky top-0 z-30 px-3 pt-2 lg:px-6 lg:pt-3.5">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 rounded-full border border-white/85 bg-white/75 px-3.5 py-2 shadow-[0_10px_32px_rgba(35,42,38,0.07)] backdrop-blur-xl lg:px-5 lg:py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3.5">
            <Link href="/" className="shrink-0" aria-label="Beranda TEGUK">
              <KalaLogo compact />
            </Link>

            <button
              type="button"
              onClick={() => setTableModalOpen(true)}
              aria-label="Ganti nomor meja aktif"
              className="btn-glossy-pearl press-tactile inline-flex min-h-10 min-w-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#232A26] sm:px-3.5"
            >
              <QrCodeIcon className="h-3.5 w-3.5 shrink-0 text-[#356854]" />
              <span className="truncate">
                {activeTable.name}
                <span className="hidden sm:inline"> · {activeTable.area}</span>
              </span>
            </button>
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
          </div>
        </div>
      </header>

      <main className={itemCount > 0 ? "flex-1 pb-28" : "flex-1 pb-12"}>
        <TableHubClient
          tableCode={activeTable.code}
          tableToken={activeTable.token}
          initialMode="kopi"
          showEditorialIntro
        />
      </main>

      {/* Calm Minimalist 1-Line Footer */}
      <footer className="border-t border-white/70 bg-white/45 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-2 px-4 text-xs text-[#525E57] sm:flex-row sm:items-center sm:px-8">
          <p>
            TEGUK Kopi &amp; Warung · Pajajaran Indah, Bogor · Buka 07.00 -
            23.00 WIB
          </p>
          <div className="flex items-center gap-4">
            <Link
              href={activeTable.menuPath}
              className="font-semibold text-[#232A26] hover:underline"
            >
              Link QR {activeTable.name}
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

      {/* Floating Frosted Pastel Checkout Bar */}
      {itemCount > 0 ? (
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

      {/* Table Switcher Modal */}
      <ModalDialog
        open={tableModalOpen}
        onClose={() => setTableModalOpen(false)}
        title="Pilih Nomor Meja"
        subtitle="Pesanan dan panggilan pelayan akan diarahkan ke meja yang Anda pilih."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedArea("all")}
              className={`press-tactile min-h-10 rounded-full px-3.5 text-xs font-semibold ${
                selectedArea === "all"
                  ? "bg-[#356854] text-white"
                  : "border border-[#E3DED5] bg-white text-[#525E57] hover:bg-[#EAF2EC]"
              }`}
            >
              Semua Area
            </button>
            {areas.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => setSelectedArea(area)}
                className={`press-tactile min-h-10 rounded-full px-3.5 text-xs font-semibold ${
                  selectedArea === area
                    ? "bg-[#356854] text-white"
                    : "border border-[#E3DED5] bg-white text-[#525E57] hover:bg-[#EAF2EC]"
                }`}
              >
                {area}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {filteredTables.map((t) => {
              const isSelected = t.code === activeTable.code;
              const areaTone =
                t.area === "Kebun Jati"
                  ? "bg-[#F9EFE5] text-[#9A4E31]"
                  : t.area === "Barista Bar"
                    ? "bg-[#E6F2F2] text-[#425552]"
                    : "bg-[#EAF2EC] text-[#356854]";
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onSelectTable(t);
                    setTableModalOpen(false);
                  }}
                  className={`press-tactile relative flex min-h-24 flex-col justify-between rounded-[16px] border p-3.5 text-left transition-colors ${
                    isSelected
                      ? "border-[#356854] bg-[#EAF2EC] shadow-[0_4px_14px_rgba(53,104,84,0.1)]"
                      : "border-[#E3DED5] bg-white hover:bg-[#F3EDE2]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-spec text-base font-medium text-[#232A26]">
                      {t.code}
                    </span>
                    {isSelected ? (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#356854] text-white">
                        <CheckMarkIcon className="h-3 w-3" />
                      </span>
                    ) : (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${areaTone}`}
                      >
                        {t.seats} kursi
                      </span>
                    )}
                  </div>
                  <div className="mt-2">
                    <span className="block text-xs font-semibold text-[#232A26]">
                      {t.name}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[#525E57]">
                      {t.area}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </ModalDialog>

      <CartDrawerModal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        tableName={activeTable.name}
      />

      <ServiceCallModal
        open={serviceOpen}
        onClose={() => setServiceOpen(false)}
        tableCode={activeTable.code}
        tableToken={activeTable.token}
        tableName={activeTable.name}
      />
    </div>
  );
}

export function HomeHubShell({ tables }: { tables: HubTableOption[] }) {
  const [activeTable, setActiveTable] = useState<HubTableOption>(
    tables[0] || {
      id: "default",
      code: "M-01",
      name: "Meja 01",
      area: "Rumah Kaca",
      seats: 2,
      token: "",
      menuPath: "/",
    }
  );

  return (
    <TableCartProvider
      key={activeTable.code}
      tableCode={activeTable.code}
      tableToken={activeTable.token}
    >
      <HomeHubInner
        tables={tables}
        activeTable={activeTable}
        onSelectTable={setActiveTable}
      />
    </TableCartProvider>
  );
}
