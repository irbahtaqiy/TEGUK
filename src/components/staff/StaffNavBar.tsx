"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { KalaLogo } from "@/components/icons/KalaIcons";
import type { StaffRole } from "@/lib/types";

interface StaffNavBarProps {
  staffName: string;
  staffRole: StaffRole;
  liveConnected?: boolean;
  dark?: boolean;
}

export function StaffNavBar({
  staffName,
  staffRole,
  liveConnected,
  dark = false,
}: StaffNavBarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const links: Array<{ href: string; label: string; roles: StaffRole[] }> = [
    { href: "/staff/cashier", label: "Kasir & Floor", roles: ["ADMIN", "CASHIER"] },
    {
      href: "/staff/kds/barista",
      label: "KDS Barista",
      roles: ["ADMIN", "BARISTA", "CASHIER"],
    },
    {
      href: "/staff/kds/kitchen",
      label: "KDS Kitchen",
      roles: ["ADMIN", "KITCHEN", "CASHIER"],
    },
    { href: "/staff/admin", label: "Admin & QR", roles: ["ADMIN"] },
  ];

  const visibleLinks = links.filter((l) => l.roles.includes(staffRole));

  async function handleLogout() {
    await fetch("/api/staff/logout", { method: "POST" });
    router.push("/staff");
    router.refresh();
  }

  return (
    <header
      className={`sticky top-0 z-30 border-b ${
        dark
          ? "border-[#2E343B] bg-[#111315] text-[#F4F5F6]"
          : "border-[#D8DDD6] bg-[#F7F8F6] text-[#141715]"
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/">
            <KalaLogo compact inverted={dark} />
          </Link>
          {typeof liveConnected === "boolean" ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                dark
                  ? liveConnected
                    ? "bg-[#193829] text-[#86EFAC]"
                    : "bg-[#2A2F36] text-[#9CA3AF]"
                  : liveConnected
                    ? "bg-[#E4EFE9] text-[#1B4D3E]"
                    : "bg-[#EEF1EC] text-[#4B534D]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  liveConnected ? "bg-[#22C55E]" : "bg-[#9CA3AF]"
                }`}
                aria-hidden="true"
              />
              {liveConnected ? "Real-time" : "Menyambung"}
            </span>
          ) : null}
        </div>

        <nav aria-label="Navigasi operasional staf" className="flex flex-wrap items-center gap-1.5">
          {visibleLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-11 items-center rounded-[10px] px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? dark
                      ? "bg-[#F59E0B] text-[#111315]"
                      : "bg-[#1B4D3E] text-white"
                    : dark
                      ? "text-[#D1D5DB] hover:bg-[#1B1F23]"
                      : "text-[#141715] hover:bg-[#EEF1EC]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <span
            className={`hidden text-xs font-medium sm:inline ${
              dark ? "text-[#9CA3AF]" : "text-[#4B534D]"
            }`}
          >
            {staffName}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className={`min-h-11 rounded-[10px] border px-3 text-xs font-semibold transition-colors ${
              dark
                ? "border-[#2E343B] bg-[#1B1F23] text-[#F4F5F6] hover:bg-[#2A2F36]"
                : "border-[#D8DDD6] bg-white text-[#141715] hover:bg-[#EEF1EC]"
            }`}
          >
            Keluar
          </button>
        </div>
      </div>
    </header>
  );
}
