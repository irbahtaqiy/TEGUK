import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";
import { publishEvent } from "@/lib/realtime/event-bus";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireStaffRole(["CASHIER"]);
  if (!session) {
    return NextResponse.json({ error: "Akses khusus Kasir atau Admin." }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  if (order.paymentStatus === "PAID") {
    return NextResponse.json({ ok: true, alreadyPaid: true });
  }

  if (order.paymentStatus !== "PENDING_CASH" && order.paymentStatus !== "PENDING_PAYMENT") {
    return NextResponse.json(
      { error: "Status pesanan tidak dapat dikonfirmasi lunas." },
      { status: 400 }
    );
  }

  await prisma.order.update({
    where: { id: order.id },
    data: {
      paymentStatus: "PAID",
      paidAt: new Date(),
    },
  });

  publishEvent({
    type: "order.paid",
    orderId: order.id,
    tableId: order.tableId,
    station: "ALL",
    payload: { orderNumber: order.orderNumber, confirmedBy: session.name },
  });

  return NextResponse.json({ ok: true, paymentStatus: "PAID" });
}
