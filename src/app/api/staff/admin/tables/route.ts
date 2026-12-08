import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";

const createTableSchema = z.object({
  code: z.string().trim().min(2).max(12),
  name: z.string().trim().min(2).max(40),
  area: z.string().trim().min(2).max(40),
  seats: z.number().int().min(1).max(20).default(4),
});

export async function POST(req: NextRequest) {
  const session = await requireStaffRole(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Akses khusus Admin." }, { status: 401 });
  }

  const raw = await req.json();
  const parsed = createTableSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data meja tidak valid." },
      { status: 400 }
    );
  }

  const code = parsed.data.code.toUpperCase();
  const existing = await prisma.diningTable.findUnique({ where: { code } });
  if (existing) {
    return NextResponse.json({ error: `Kode meja ${code} sudah dipakai.` }, { status: 409 });
  }

  const created = await prisma.diningTable.create({
    data: {
      code,
      name: parsed.data.name,
      area: parsed.data.area,
      seats: parsed.data.seats,
      tokenSecret: crypto.randomBytes(12).toString("hex"),
      tokenVersion: 1,
      isActive: true,
    },
  });

  return NextResponse.json({ table: created }, { status: 201 });
}
