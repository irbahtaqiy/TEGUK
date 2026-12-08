import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireStaffRole(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Akses khusus Admin." }, { status: 401 });
  }

  const { id } = await context.params;
  const table = await prisma.diningTable.findUnique({ where: { id } });
  if (!table) {
    return NextResponse.json({ error: "Meja tidak ditemukan." }, { status: 404 });
  }

  const updated = await prisma.diningTable.update({
    where: { id },
    data: {
      tokenSecret: crypto.randomBytes(12).toString("hex"),
      tokenVersion: table.tokenVersion + 1,
    },
  });

  return NextResponse.json({ table: updated });
}
