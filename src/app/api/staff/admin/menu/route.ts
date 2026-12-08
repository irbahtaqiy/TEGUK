import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";
import { publishEvent } from "@/lib/realtime/event-bus";

const createSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(4).max(240),
  station: z.enum(["BARISTA", "KITCHEN"]),
  basePrice: z.number().int().min(5000).max(500000),
  prepMinutes: z.number().int().min(1).max(45).default(6),
  visualKey: z.string().default("coffee-aren"),
});

export async function POST(req: NextRequest) {
  const session = await requireStaffRole(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Akses khusus Admin." }, { status: 401 });
  }

  const raw = await req.json();
  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data menu tidak valid." },
      { status: 400 }
    );
  }

  const slugBase = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

  const created = await prisma.menuItem.create({
    data: {
      ...parsed.data,
      slug,
      isSignature: true,
      isAvailable: true,
      modifiersJson: "[]",
    },
  });

  publishEvent({ type: "catalog.updated", station: "ALL" });
  return NextResponse.json({ item: created }, { status: 201 });
}
