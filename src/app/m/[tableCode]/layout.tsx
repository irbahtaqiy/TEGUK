import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { TableShell } from "@/components/customer/TableShell";
import { KalaLogo } from "@/components/icons/KalaIcons";

export const dynamic = "force-dynamic";

export default async function TableLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tableCode: string }>;
}) {
  const { tableCode } = await params;
  const decoded = decodeURIComponent(tableCode);
  const table = await prisma.diningTable.findUnique({
    where: { code: decoded },
    select: {
      id: true,
      code: true,
      name: true,
      area: true,
      seats: true,
      tokenSecret: true,
      tokenVersion: true,
      isActive: true,
    },
  });

  if (!table || !table.isActive) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF6F0] px-4 py-10 text-center">
        <KalaLogo />
        <h1 className="mt-6 font-display text-2xl font-semibold text-[#1E1611]">
          Meja tidak ditemukan
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#5C4D42]">
          Kode meja &quot;{decoded}&quot; tidak terdaftar atau sedang dinonaktifkan oleh staf.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-[10px] bg-[#A84A14] px-5 text-sm font-semibold text-white hover:bg-[#9A3412]"
        >
          Kembali ke Pilih Meja
        </Link>
      </div>
    );
  }

  return (
    <TableShell
      table={{
        id: table.id,
        code: table.code,
        name: table.name,
        area: table.area,
        seats: table.seats,
      }}
    >
      {children}
    </TableShell>
  );
}
