import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";
import { publishEvent } from "@/lib/realtime/event-bus";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  basePrice: z.number().int().min(5000).max(500000).optional(),
  isAvailable: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireStaffRole(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Akses khusus Admin." }, { status: 401 });
  }

  const { id } = await context.params;
  const raw = await req.json();
  const parsed = patchSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Perubahan menu tidak valid." }, { status: 400 });
  }

  const updated = await prisma.menuItem.update({
    where: { id },
    data: parsed.data,
  });

  publishEvent({ type: "catalog.updated", station: "ALL" });
  return NextResponse.json({ item: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireStaffRole(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Akses khusus Admin." }, { status: 401 });
  }

  const { id } = await context.params;
  await prisma.menuItem.delete({ where: { id } });
  publishEvent({ type: "catalog.updated", station: "ALL" });
  return NextResponse.json({ ok: true });
}
