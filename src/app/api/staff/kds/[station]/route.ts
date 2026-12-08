import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ station: string }> }
) {
  const { station } = await context.params;
  const normalized = station.toUpperCase();
  if (normalized !== "BARISTA" && normalized !== "KITCHEN") {
    return NextResponse.json({ error: "Station tidak dikenal." }, { status: 400 });
  }

  const session = await requireStaffRole([normalized, "CASHIER"]);
  if (!session) {
    return NextResponse.json({ error: `Akses khusus ${normalized} atau Admin.` }, { status: 401 });
  }

  const recentCutoff = new Date(Date.now() - 4 * 60 * 60 * 1000);

  const orders = await prisma.order.findMany({
    where: {
      paymentStatus: "PAID",
      createdAt: { gte: recentCutoff },
      items: { some: { station: normalized } },
    },
    include: {
      table: { select: { code: true, name: true, area: true } },
      items: {
        where: { station: normalized },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { paidAt: "asc" },
  });

  const tickets = orders.map((order) => ({
    orderId: order.id,
    orderNumber: order.orderNumber,
    tableCode: order.table.code,
    tableName: order.table.name,
    tableArea: order.table.area,
    customerName: order.customerName,
    notes: order.notes,
    paidAt: order.paidAt || order.createdAt,
    items: order.items.map((item) => ({
      id: item.id,
      station: item.station,
      itemType: item.itemType,
      title: item.title,
      customRecipeName: item.customRecipeName,
      quantity: item.quantity,
      ticketStatus: item.ticketStatus,
      startedAt: item.startedAt,
      readyAt: item.readyAt,
      servedAt: item.servedAt,
      instructions: (() => {
        try {
          return JSON.parse(item.kitchenInstructionsJson);
        } catch {
          return [];
        }
      })(),
    })),
  }));

  return NextResponse.json({ station: normalized, session, tickets });
}
