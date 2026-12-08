import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";
import { publishEvent } from "@/lib/realtime/event-bus";

const schema = z.object({
  ticketStatus: z.enum(["WAITING", "PREPARING", "READY", "SERVED"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  const { itemId } = await context.params;
  const raw = await req.json();
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Status tiket tidak valid." }, { status: 400 });
  }

  const item = await prisma.orderItem.findUnique({
    where: { id: itemId },
    include: { order: true },
  });
  if (!item) {
    return NextResponse.json({ error: "Item tiket tidak ditemukan." }, { status: 404 });
  }

  const allowedRole = item.station === "BARISTA" ? "BARISTA" : "KITCHEN";
  const session = await requireStaffRole([allowedRole, "CASHIER"]);
  if (!session) {
    return NextResponse.json({ error: "Peran Anda tidak berhak mengubah tiket ini." }, { status: 403 });
  }

  const next = parsed.data.ticketStatus;
  const now = new Date();
  const updated = await prisma.orderItem.update({
    where: { id: item.id },
    data: {
      ticketStatus: next,
      startedAt: next === "PREPARING" && !item.startedAt ? now : item.startedAt,
      readyAt: next === "READY" && !item.readyAt ? now : item.readyAt,
      servedAt: next === "SERVED" && !item.servedAt ? now : item.servedAt,
    },
  });

  publishEvent({
    type: "ticket.updated",
    orderId: item.orderId,
    tableId: item.order.tableId,
    station: item.station as "BARISTA" | "KITCHEN",
    payload: { itemId: updated.id, ticketStatus: updated.ticketStatus },
  });

  return NextResponse.json({ item: updated });
}
