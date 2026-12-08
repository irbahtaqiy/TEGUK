import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";
import { publishEvent } from "@/lib/realtime/event-bus";

const patchSchema = z.object({
  priceDelta: z.number().int().min(0).max(200000).optional(),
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
    return NextResponse.json({ error: "Perubahan bahan tidak valid." }, { status: 400 });
  }

  const updated = await prisma.builderComponent.update({
    where: { id },
    data: parsed.data,
  });

  publishEvent({ type: "catalog.updated", station: "ALL" });
  return NextResponse.json({ component: updated });
}
