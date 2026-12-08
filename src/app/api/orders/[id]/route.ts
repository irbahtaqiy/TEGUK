import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { getPaymentAdapter } from "@/lib/payments/adapter";
import { publishEvent } from "@/lib/realtime/event-bus";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let order = await prisma.order.findUnique({
    where: { id },
    include: {
      table: { select: { id: true, code: true, name: true, area: true } },
      items: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  // Fallback status check for live Midtrans QRIS if webhook is delayed.
  if (
    order.paymentStatus === "PENDING_PAYMENT" &&
    order.paymentProvider === "MIDTRANS_CORE"
  ) {
    const statusCheck = await getPaymentAdapter().checkChargeStatus(order.orderNumber);
    if (statusCheck && statusCheck.status === "PAID") {
      order = await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: "PAID", paidAt: new Date() },
        include: {
          table: { select: { id: true, code: true, name: true, area: true } },
          items: { orderBy: { createdAt: "asc" } },
        },
      });
      publishEvent({
        type: "order.paid",
        orderId: order.id,
        tableId: order.tableId,
        station: "ALL",
      });
    } else if (
      statusCheck &&
      (statusCheck.status === "EXPIRED" || statusCheck.status === "CANCELLED")
    ) {
      order = await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: statusCheck.status },
        include: {
          table: { select: { id: true, code: true, name: true, area: true } },
          items: { orderBy: { createdAt: "asc" } },
        },
      });
    }
  }

  if (
    order.paymentStatus === "PENDING_PAYMENT" &&
    order.qrisExpiresAt &&
    order.qrisExpiresAt.getTime() < Date.now()
  ) {
    order = await prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: "EXPIRED" },
      include: {
        table: { select: { id: true, code: true, name: true, area: true } },
        items: { orderBy: { createdAt: "asc" } },
      },
    });
  }

  let qrisDataUrl: string | null = null;
  if (order.paymentStatus === "PENDING_PAYMENT" && order.qrisPayload) {
    qrisDataUrl = await QRCode.toDataURL(order.qrisPayload, {
      width: 320,
      margin: 2,
      color: { dark: "#1E1611", light: "#FFFFFF" },
    });
  }

  return NextResponse.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      table: order.table,
      customerName: order.customerName,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      paymentProvider: order.paymentProvider,
      qrisPayload: order.qrisPayload,
      qrisDataUrl,
      qrisExpiresAt: order.qrisExpiresAt,
      subtotal: order.subtotal,
      serviceAmount: order.serviceAmount,
      taxAmount: order.taxAmount,
      grandTotal: order.grandTotal,
      notes: order.notes,
      paidAt: order.paidAt,
      createdAt: order.createdAt,
      items: order.items.map((item) => ({
        id: item.id,
        station: item.station,
        itemType: item.itemType,
        title: item.title,
        customRecipeName: item.customRecipeName,
        instructions: (() => {
          try {
            return JSON.parse(item.kitchenInstructionsJson);
          } catch {
            return [];
          }
        })(),
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        ticketStatus: item.ticketStatus,
        startedAt: item.startedAt,
        readyAt: item.readyAt,
        servedAt: item.servedAt,
      })),
    },
  });
}
