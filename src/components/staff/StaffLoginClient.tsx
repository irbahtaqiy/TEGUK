"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KalaLogo } from "@/components/icons/KalaIcons";
import type { StaffRole } from "@/lib/types";

interface StaffSessionDTO {
  userId: string;
  name: string;
  role: StaffRole;
}

const ROLE_DEFAULT_ROUTE: Record<StaffRole, string> = {
  ADMIN: "/staff/admin",
  CASHIER: "/staff/cashier",
  BARISTA: "/staff/kds/barista",
  KITCHEN: "/staff/kds/kitchen",
};

const STATION_PINS: Array<{ role: StaffRole; label: string; pin: string; desc: string }> = [
  { role: "ADMIN", label: "Admin / Pemilik", pin: "1111", desc: "Menu, stok etalase, QR meja, laporan" },
  { role: "CASHIER", label: "Kasir & Floor", pin: "2222", desc: "Konfirmasi bayar kasir & panggilan meja" },
  { role: "BARISTA", label: "KDS Barista", pin: "3333", desc: "Antrean tiket minuman & Barista Studio" },
  { role: "KITCHEN", label: "KDS Kitchen", pin: "4444", desc: "Antrean tiket dapur & Etalase Warung" },
];

export function StaffLoginClient({
  initialSession,
}: {
  initialSession: StaffSessionDTO | null;
}) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function submitPin(pinValue: string) {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinValue }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Login gagal.");
        setSubmitting(false);
        return;
      }
      const role = data.staff.role as StaffRole;
      router.push(ROLE_DEFAULT_ROUTE[role] || "/staff/cashier");
      router.refresh();
    } catch {
      setErrorMsg("Gagal terhubung ke server autentikasi.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#F7F8F6] px-4 py-8 text-[#141715] sm:px-6">
      <div className="mx-auto max-w-xl">
        <div className="flex items-center justify-between gap-4">
          <Link href="/">
            <KalaLogo />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-[10px] border border-[#D8DDD6] bg-white px-4 text-xs font-semibold text-[#141715] hover:bg-[#EEF1EC]"
          >
            Beranda TEGUK
          </Link>
        </div>

        <section className="mt-10 rounded-[16px] border border-[#D8DDD6] bg-white p-6 sm:p-8">
          <h1 className="font-display text-2xl font-semibold text-[#141715]">
            Portal Operasional Staf
          </h1>
          <p className="mt-1 text-sm text-[#4B534D]">
            Masukkan PIN peran Anda untuk membuka Kasir, KDS Barista, KDS Dapur Warung, atau
            Admin.
          </p>

          {initialSession ? (
            <div className="mt-4 rounded-[12px] border border-[#1B4D3E] bg-[#E4EFE9] p-4">
              <p className="text-xs font-semibold text-[#1B4D3E]">
                Sesi aktif: {initialSession.name}
              </p>
              <div className="mt-2.5">
                <Link
                  href={ROLE_DEFAULT_ROUTE[initialSession.role]}
                  className="inline-flex min-h-10 items-center rounded-[10px] bg-[#1B4D3E] px-4 text-xs font-semibold text-white"
                >
                  Masuk ke Konsol {initialSession.role}
                </Link>
              </div>
            </div>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitPin(pin);
            }}
            className="mt-5 space-y-4"
          >
            <div>
              <label
                htmlFor="staff-pin-input"
                className="block text-xs font-semibold text-[#141715]"
              >
                PIN Staf (4 digit angka)
              </label>
              <input
                id="staff-pin-input"
                type="password"
                inputMode="numeric"
                pattern="\d{4,6}"
                required
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                placeholder="••••"
                className="kala-field mt-1.5 min-h-12 w-full rounded-[10px] border border-[#D8DDD6] bg-[#F7F8F6] px-4 text-center text-lg font-semibold tracking-[0.35em] text-[#141715]"
              />
            </div>

            {errorMsg ? (
              <p
                role="alert"
                className="rounded-[10px] border border-[#B42318] bg-[#FCEAE8] px-3.5 py-2.5 text-xs font-semibold text-[#B42318]"
              >
                {errorMsg}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting || pin.length < 4}
              className="min-h-12 w-full rounded-[10px] bg-[#1B4D3E] px-4 text-sm font-semibold text-white hover:bg-[#143B2F] disabled:opacity-50"
            >
              {submitting ? "Memverifikasi PIN..." : "Masuk ke Stasiun Kerja"}
            </button>
          </form>

          <details className="mt-6 rounded-[12px] border border-[#D8DDD6] bg-[#F7F8F6] p-3.5">
            <summary className="text-xs font-semibold text-[#4B534D]">
              Daftar Stasiun &amp; Akses Cepat Staf
            </summary>
            <div className="mt-3 space-y-2">
              {STATION_PINS.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setPin(item.pin);
                    submitPin(item.pin);
                  }}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-[10px] border border-[#D8DDD6] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#1B4D3E] hover:bg-[#E4EFE9]"
                >
                  <div>
                    <span className="block text-xs font-semibold text-[#141715]">
                      {item.label}
                    </span>
                    <span className="block text-[11px] text-[#4B534D]">{item.desc}</span>
                  </div>
                  <span className="shrink-0 rounded-[8px] bg-[#EEF1EC] px-2.5 py-1 tabular-nums text-xs font-semibold text-[#141715]">
                    PIN {item.pin}
                  </span>
                </button>
              ))}
            </div>
          </details>
        </section>
      </div>
    </div>
  );
}
