import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publishEvent } from "@/lib/realtime/event-bus";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await prisma.order.findUnique({ where: { id } });

  if (!order) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  if (order.paymentProvider !== "MOCK_QRIS") {
    return NextResponse.json(
      { error: "Simulasi hanya tersedia pada mode MOCK_QRIS." },
      { status: 403 }
    );
  }

  if (order.paymentStatus === "PAID") {
    return NextResponse.json({ ok: true, alreadyPaid: true });
  }

  if (order.paymentStatus !== "PENDING_PAYMENT") {
    return NextResponse.json(
      { error: "Pesanan ini tidak sedang menunggu pembayaran QRIS." },
      { status: 400 }
    );
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { paymentStatus: "PAID", paidAt: new Date() },
  });

  publishEvent({
    type: "order.paid",
    orderId: order.id,
    tableId: order.tableId,
    station: "ALL",
    payload: { orderNumber: order.orderNumber },
  });

  return NextResponse.json({ ok: true, paymentStatus: "PAID" });
}
