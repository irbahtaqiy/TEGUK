import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyMidtransSignature } from "@/lib/payments/adapter";
import { publishEvent } from "@/lib/realtime/event-bus";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      order_id?: string;
      status_code?: string;
      gross_amount?: string;
      signature_key?: string;
      transaction_status?: string;
    };

    if (
      !body.order_id ||
      !body.status_code ||
      !body.gross_amount ||
      !body.signature_key
    ) {
      return NextResponse.json({ error: "Payload webhook tidak lengkap." }, { status: 400 });
    }

    const valid = verifyMidtransSignature({
      orderId: body.order_id,
      statusCode: body.status_code,
      grossAmount: body.gross_amount,
      signatureKey: body.signature_key,
    });

    if (!valid) {
      return NextResponse.json({ error: "Signature tidak valid." }, { status: 401 });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber: body.order_id },
    });

    if (!order) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const status = body.transaction_status || "";
    if (status === "settlement" || status === "capture") {
      // Idempotent guard: ignore duplicate settlement webhooks.
      if (order.paymentStatus !== "PAID") {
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
      }
    } else if (status === "expire" && order.paymentStatus === "PENDING_PAYMENT") {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: "EXPIRED" },
      });
    } else if (
      (status === "cancel" || status === "deny") &&
      order.paymentStatus === "PENDING_PAYMENT"
    ) {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: "CANCELLED" },
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Webhook gagal diproses." }, { status: 500 });
  }
}
