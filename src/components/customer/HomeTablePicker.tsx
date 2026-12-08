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
  variant?: "hero" | "nav" | "inverted";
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
          className="press-tactile inline-flex min-h-11 items-center gap-2 rounded-[6px] bg-[#1B4D3E] px-4 text-xs font-semibold text-white hover:bg-[#13392D] sm:px-5 sm:text-sm"
        >
          <QrCodeIcon className="h-4 w-4" />
          <span>Pesan di Meja</span>
        </button>
      ) : variant === "inverted" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="press-tactile inline-flex min-h-12 items-center gap-2 rounded-[6px] bg-[#EFEBE3] px-6 py-3 text-sm font-semibold text-[#162922] hover:bg-[#E3DDD2]"
        >
          <QrCodeIcon className="h-4 w-4" />
          <span>Pilih Nomor Meja Anda</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="press-tactile inline-flex min-h-12 items-center gap-2.5 rounded-[6px] bg-[#1B4D3E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#13392D]"
        >
          <QrCodeIcon className="h-4 w-4" />
          <span>Pilih Nomor Meja Anda</span>
        </button>
      )}

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Pilih Nomor Meja Anda"
        subtitle="Pilih meja tempat Anda duduk untuk masuk ke menu meja dan mulai memesan."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedArea("all")}
              className={`press-tactile min-h-10 rounded-[6px] px-3.5 text-xs font-semibold ${
                selectedArea === "all"
                  ? "bg-[#181A17] text-[#EFEBE3]"
                  : "border border-[#CFC8BA] bg-[#FAF8F4] text-[#181A17] hover:bg-[#E3DDD2]"
              }`}
            >
              Semua Area
            </button>
            {areas.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => setSelectedArea(area)}
                className={`press-tactile min-h-10 rounded-[6px] px-3.5 text-xs font-semibold ${
                  selectedArea === area
                    ? "bg-[#181A17] text-[#EFEBE3]"
                    : "border border-[#CFC8BA] bg-[#FAF8F4] text-[#181A17] hover:bg-[#E3DDD2]"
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
                className="press-tactile flex min-h-20 flex-col justify-between rounded-[8px] border border-[#CFC8BA] bg-[#FAF8F4] p-3.5 hover:border-[#1B4D3E] hover:bg-[#DDE9E2]"
              >
                <span className="font-mono-spec text-base font-medium text-[#181A17]">
                  {t.code}
                </span>
                <div>
                  <span className="block text-xs font-semibold text-[#181A17]">
                    {t.name}
                  </span>
                  <span className="block text-[11px] text-[#4B4F48]">
                    {t.area} ({t.seats} kursi)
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
