import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildTableMenuPath, generateTableToken } from "@/lib/table-token";

export const dynamic = "force-dynamic";

export async function GET() {
  const tables = await prisma.diningTable.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
  });

  const payload = tables.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    area: t.area,
    seats: t.seats,
    token: generateTableToken(t.code, t.tokenSecret, t.tokenVersion),
    menuPath: buildTableMenuPath(t.code, t.tokenSecret, t.tokenVersion),
  }));

  return NextResponse.json({ tables: payload });
}
