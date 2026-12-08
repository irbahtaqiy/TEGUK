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

  function appendDigit(digit: string) {
    setErrorMsg(null);
    setPin((prev) => (prev.length < 4 ? `${prev}${digit}` : prev));
  }

  function backspaceDigit() {
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  }

  return (
    <div className="min-h-dvh bg-[#FAF7F2] px-4 py-8 text-[#232A26] sm:px-6">
      <div className="mx-auto max-w-lg">
        <div className="flex items-center justify-between gap-4">
          <Link href="/">
            <KalaLogo />
          </Link>
          <Link
            href="/"
            className="press-tactile inline-flex min-h-11 items-center rounded-full border border-[#E3DED5] bg-white px-4 text-xs font-semibold text-[#232A26] hover:bg-[#F3EDE2]"
          >
            Beranda TEGUK
          </Link>
        </div>

        <section className="mt-8 rounded-[26px] border border-[#E3DED5] bg-white p-6 shadow-[0_8px_28px_rgba(35,42,38,0.04)] sm:p-8">
          <span className="font-mono-spec inline-block rounded-full bg-[#EAF2EC] px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#356854]">
            Operasional Internal
          </span>
          <h1 className="mt-2.5 font-display text-2xl font-medium tracking-[-0.02em] text-[#232A26]">
            Portal Operasional Staf
          </h1>
          <p className="mt-1 text-sm text-[#525E57]">
            Masukkan 4 digit PIN untuk membuka Kasir, KDS Barista, KDS Dapur Warung, atau
            Admin.
          </p>

          {initialSession ? (
            <div className="mt-4 rounded-[18px] border border-[#DCE6DF] bg-[#EAF2EC] p-4">
              <p className="text-xs font-semibold text-[#356854]">
                Sesi aktif: {initialSession.name}
              </p>
              <div className="mt-2.5">
                <Link
                  href={ROLE_DEFAULT_ROUTE[initialSession.role]}
                  className="press-tactile inline-flex min-h-10 items-center rounded-full bg-[#356854] px-4 text-xs font-semibold text-white hover:bg-[#295242]"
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
                className="block text-xs font-semibold text-[#232A26]"
              >
                PIN Staf (4 digit angka)
              </label>

              {/* Visual 4-Dot PIN Indicator */}
              <div
                aria-hidden="true"
                className="mt-2 flex items-center justify-center gap-3 rounded-[16px] border border-[#E3DED5] bg-[#FAF7F2] py-3.5"
              >
                {[0, 1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className={`h-3.5 w-3.5 rounded-full transition-colors ${
                      idx < pin.length
                        ? "bg-[#356854]"
                        : "border border-[#C8D4CC] bg-white"
                    }`}
                  />
                ))}
              </div>

              <input
                id="staff-pin-input"
                type="password"
                inputMode="numeric"
                pattern="\d{4,6}"
                required
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                placeholder="Ketik 4 digit PIN"
                className="kala-field mt-2 min-h-11 w-full rounded-[14px] border border-[#E3DED5] bg-[#FAF7F2] px-4 text-center font-mono-spec text-base font-medium tracking-[0.3em] text-[#232A26] placeholder:tracking-normal placeholder:text-[#525E57]"
              />
            </div>

            {/* Tactile Touchscreen PIN Keypad */}
            <div className="grid grid-cols-3 gap-2" aria-label="Papan angka PIN staf">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => appendDigit(d)}
                  className="press-tactile font-mono-spec min-h-12 rounded-[14px] border border-[#E3DED5] bg-[#FAF7F2] text-base font-medium text-[#232A26] hover:bg-[#EAF2EC]"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPin("")}
                className="press-tactile min-h-12 rounded-[14px] border border-[#E3DED5] bg-white text-xs font-semibold text-[#525E57] hover:bg-[#F3EDE2]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => appendDigit("0")}
                className="press-tactile font-mono-spec min-h-12 rounded-[14px] border border-[#E3DED5] bg-[#FAF7F2] text-base font-medium text-[#232A26] hover:bg-[#EAF2EC]"
              >
                0
              </button>
              <button
                type="button"
                onClick={backspaceDigit}
                className="press-tactile min-h-12 rounded-[14px] border border-[#E3DED5] bg-white text-xs font-semibold text-[#232A26] hover:bg-[#F3EDE2]"
              >
                Hapus
              </button>
            </div>

            {errorMsg ? (
              <p
                role="alert"
                className="rounded-[12px] border border-[#A6281F] bg-[#FCEBE9] px-3.5 py-2.5 text-xs font-semibold text-[#A6281F]"
              >
                {errorMsg}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting || pin.length < 4}
              className={`press-tactile min-h-12 w-full rounded-full px-5 text-sm font-semibold transition-colors ${
                submitting || pin.length < 4
                  ? "cursor-not-allowed bg-[#DCE6DF] text-[#49574F]"
                  : "bg-[#356854] text-white hover:bg-[#295242]"
              }`}
            >
              {submitting ? "Memverifikasi PIN..." : "Masuk ke Stasiun Kerja"}
            </button>
          </form>

          <details className="pastel-disclosure mt-6 rounded-[18px] border border-[#E3DED5] bg-[#FAF7F2] p-3.5">
            <summary className="text-xs font-semibold text-[#232A26]">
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
                  className="press-tactile flex min-h-14 w-full items-center justify-between gap-3 rounded-[14px] border border-[#E3DED5] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#356854] hover:bg-[#EAF2EC]"
                >
                  <div>
                    <span className="block text-xs font-semibold text-[#232A26]">
                      {item.label}
                    </span>
                    <span className="block text-[11px] text-[#525E57]">{item.desc}</span>
                  </div>
                  <span className="font-mono-spec shrink-0 rounded-full bg-[#EAF2EC] px-3 py-1 text-xs font-medium text-[#356854]">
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
