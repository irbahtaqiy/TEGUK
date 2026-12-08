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

const DEMO_PINS: Array<{ role: StaffRole; label: string; pin: string; desc: string }> = [
  { role: "ADMIN", label: "Admin / Pemilik", pin: "1111", desc: "Menu, bahan racik, QR meja, laporan" },
  { role: "CASHIER", label: "Kasir & Floor", pin: "2222", desc: "Konfirmasi bayar kasir & panggil pelayan" },
  { role: "BARISTA", label: "KDS Barista", pin: "3333", desc: "Antrean tiket minuman & racikan kopi" },
  { role: "KITCHEN", label: "KDS Kitchen", pin: "4444", desc: "Antrean tiket dapur & mangkuk Nusantara" },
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
    <div className="min-h-dvh bg-[#FAF6F0] px-4 py-8 text-[#1E1611] sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between gap-4">
          <Link href="/">
            <KalaLogo />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-[10px] border border-[#D6C8B6] bg-white px-4 text-xs font-semibold text-[#1E1611] hover:bg-[#EFE8DC]"
          >
            Kembali ke Beranda
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-[16px] border border-[#E2D7C8] bg-white p-6 lg:col-span-6">
            <h1 className="font-display text-2xl font-semibold text-[#1E1611]">
              Masuk Portal Staf
            </h1>
            <p className="mt-1 text-sm text-[#5C4D42]">
              Masukkan 4 digit PIN peran untuk membuka konsol Kasir, KDS Barista, KDS Kitchen,
              atau Admin.
            </p>

            {initialSession ? (
              <div className="mt-4 rounded-[12px] border border-[#245B3F] bg-[#E3F0E8] p-4">
                <p className="text-xs font-semibold text-[#245B3F]">
                  Sesi aktif: {initialSession.name}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Link
                    href={ROLE_DEFAULT_ROUTE[initialSession.role]}
                    className="inline-flex min-h-10 items-center rounded-[10px] bg-[#245B3F] px-3.5 text-xs font-semibold text-white"
                  >
                    Lanjut ke Konsol {initialSession.role}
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
                  className="block text-xs font-semibold text-[#1E1611]"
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
                  placeholder="Masukkan 4 digit PIN"
                  className="kala-field mt-1.5 min-h-12 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-4 text-center text-lg font-semibold tracking-[0.3em] text-[#1E1611]"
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
                className="min-h-12 w-full rounded-[10px] bg-[#A84A14] px-4 text-sm font-semibold text-white hover:bg-[#9A3412] disabled:opacity-50"
              >
                {submitting ? "Memverifikasi PIN..." : "Masuk ke Stasiun Kerja"}
              </button>
            </form>
          </section>

          <aside className="rounded-[16px] border border-[#E2D7C8] bg-[#EFE8DC] p-6 lg:col-span-6">
            <h2 className="font-display text-xl font-semibold text-[#1E1611]">
              Akses Cepat Pengujian Lokal
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#5C4D42]">
              Pilih salah satu peran di bawah ini untuk langsung masuk menggunakan PIN bawaan
              lingkungan lokal.
            </p>
            <div className="mt-4 space-y-2.5">
              {DEMO_PINS.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setPin(item.pin);
                    submitPin(item.pin);
                  }}
                  className="flex min-h-16 w-full items-center justify-between gap-3 rounded-[12px] border border-[#D6C8B6] bg-white px-4 py-3 text-left transition-colors hover:border-[#A84A14] hover:bg-[#F6E7DC]"
                >
                  <div>
                    <span className="block text-sm font-semibold text-[#1E1611]">
                      {item.label}
                    </span>
                    <span className="block text-xs text-[#5C4D42]">{item.desc}</span>
                  </div>
                  <span className="shrink-0 rounded-[8px] bg-[#EFE8DC] px-2.5 py-1 tabular-nums text-xs font-semibold text-[#1E1611]">
                    PIN {item.pin}
                  </span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
