"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { QrCodeIcon } from "@/components/icons/KalaIcons";

export interface PublicTableLink {
  id: string;
  code: string;
  name: string;
  area: string;
  seats: number;
  menuPath: string;
}

export function HomeTablePicker({
  tables,
  variant = "hero",
}: {
  tables: PublicTableLink[];
  variant?: "hero" | "nav";
}) {
  const [open, setOpen] = useState(false);
  const [selectedArea, setSelectedArea] = useState<string>("all");

  const areas = Array.from(new Set(tables.map((t) => t.area)));
  const filtered =
    selectedArea === "all"
      ? tables
      : tables.filter((t) => t.area === selectedArea);

  return (
    <>
      {variant === "nav" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#1B4D3E] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#143B2F] sm:text-sm"
        >
          <QrCodeIcon className="h-4 w-4" />
          <span>Pesan di Meja</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-12 items-center gap-2 rounded-[10px] bg-[#1B4D3E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#143B2F]"
        >
          <QrCodeIcon className="h-5 w-5" />
          <span>Pilih Nomor Meja Anda</span>
        </button>
      )}

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Pilih Nomor Meja Anda"
        subtitle="Pilih meja tempat Anda duduk untuk mulai memesan langsung dari ponsel."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedArea("all")}
              className={`min-h-10 rounded-full px-3.5 text-xs font-semibold ${
                selectedArea === "all"
                  ? "bg-[#141715] text-white"
                  : "border border-[#D8DDD6] bg-white text-[#141715]"
              }`}
            >
              Semua Area
            </button>
            {areas.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => setSelectedArea(area)}
                className={`min-h-10 rounded-full px-3.5 text-xs font-semibold ${
                  selectedArea === area
                    ? "bg-[#141715] text-white"
                    : "border border-[#D8DDD6] bg-white text-[#141715]"
                }`}
              >
                {area}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {filtered.map((t) => (
              <Link
                key={t.id}
                href={t.menuPath}
                onClick={() => setOpen(false)}
                className="flex min-h-20 flex-col justify-between rounded-[12px] border border-[#D8DDD6] bg-white p-3.5 transition-colors hover:border-[#1B4D3E] hover:bg-[#E4EFE9]"
              >
                <span className="font-display text-lg font-semibold text-[#141715]">
                  {t.code}
                </span>
                <div>
                  <span className="block text-xs font-semibold text-[#141715]">
                    {t.name}
                  </span>
                  <span className="block text-[11px] text-[#4B534D]">
                    {t.area} · {t.seats} kursi
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </ModalDialog>
    </>
  );
}
