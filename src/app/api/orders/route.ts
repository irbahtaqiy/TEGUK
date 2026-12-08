import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import QRCode from "qrcode";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyTableToken } from "@/lib/table-token";
import { compileOrderItemsServerSide } from "@/lib/pricing/engine";
import { getPaymentAdapter } from "@/lib/payments/adapter";
import { publishEvent } from "@/lib/realtime/event-bus";

const createOrderSchema = z.object({
  tableCode: z.string().min(1),
  tableToken: z.string().min(1),
  customerName: z.string().trim().min(2, "Nama pemesan minimal 2 karakter.").max(60),
  paymentMethod: z.enum(["QRIS", "CASHIER"]),
  notes: z.string().max(240).optional(),
  items: z
    .array(
      z.object({
        itemType: z.enum(["SIGNATURE", "CUSTOM_COFFEE", "CUSTOM_BOWL"]),
        menuItemId: z.string().optional(),
        quantity: z.number().int().min(1).max(20),
        selectedModifiers: z.record(z.string()).optional(),
        coffeeConfig: z
          .object({
            vessel: z.string(),
            bean: z.string(),
            shot: z.string(),
            milk: z.string(),
            milkRatio: z.enum(["LIGHT", "BALANCED", "CREAMY"]),
            milkRatioPct: z.number().min(0).max(100).optional(),
            syrup: z.string(),
            sweetness: z.string(),
            sweetnessPct: z.number().min(0).max(100).optional(),
            ice: z.string(),
            finishing: z.string(),
            stirred: z.boolean().optional(),
            customName: z.string().max(48).optional(),
          })
          .optional(),
        bowlConfig: z
          .object({
            base: z.string(),
            protein: z.string(),
            veg: z.string().optional(),
            sauce: z.string(),
            spice: z.string(),
            egg: z.string(),
            toppings: z.array(z.string()),
            portionSize: z.enum(["REGULER", "JUMBO"]).optional(),
            customName: z.string().max(48).optional(),
          })
          .optional(),
      })
    )
    .min(1, "Keranjang pesanan masih kosong."),
});

function makeOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `TGK-${y}${m}${d}-${rand}`;
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = createOrderSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pesanan tidak valid." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const table = await prisma.diningTable.findUnique({
      where: { code: input.tableCode },
    });

    if (!table || !table.isActive) {
      return NextResponse.json(
        { error: "Meja tidak ditemukan atau sedang nonaktif." },
        { status: 404 }
      );
    }

    if (!verifyTableToken(table, input.tableToken)) {
      return NextResponse.json(
        { error: "Token QR meja tidak valid. Silakan scan ulang QR di meja Anda." },
        { status: 403 }
      );
    }

    const compiled = await compileOrderItemsServerSide(input.items);
    const orderNumber = makeOrderNumber();

    let paymentStatus = "PENDING_CASH";
    let paymentProvider = "CASH";
    let externalRef: string | null = null;
    let qrisPayload: string | null = null;
    let qrisExpiresAt: Date | null = null;
    let qrisDataUrl: string | null = null;

    if (input.paymentMethod === "QRIS") {
      const adapter = getPaymentAdapter();
      const charge = await adapter.createQrisCharge({
        orderId: orderNumber,
        orderNumber,
        grossAmount: compiled.grandTotal,
        customerName: input.customerName,
        tableCode: table.code,
      });
      paymentStatus = "PENDING_PAYMENT";
      paymentProvider = charge.provider;
      externalRef = charge.externalRef;
      qrisPayload = charge.qrisPayload;
      qrisExpiresAt = charge.expiresAt;
      qrisDataUrl = await QRCode.toDataURL(charge.qrisPayload, {
        width: 320,
        margin: 2,
        color: { dark: "#141715", light: "#FFFFFF" },
      });
    }

    const order = await prisma.order.create({
      data: {
        orderNumber,
        tableId: table.id,
        customerName: input.customerName,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        paymentProvider,
        externalRef,
        qrisPayload,
        qrisExpiresAt,
        subtotal: compiled.subtotal,
        serviceAmount: compiled.serviceAmount,
        taxAmount: compiled.taxAmount,
        grandTotal: compiled.grandTotal,
        notes: input.notes?.trim() || null,
        items: {
          create: compiled.items.map((item) => ({
            station: item.station,
            itemType: item.itemType,
            menuItemId: item.menuItemId,
            title: item.title,
            customRecipeName: item.customRecipeName,
            recipeSnapshotJson: item.recipeSnapshotJson,
            kitchenInstructionsJson: item.kitchenInstructionsJson,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            ticketStatus: "WAITING",
          })),
        },
      },
      include: { items: true, table: true },
    });

    publishEvent({
      type: input.paymentMethod === "CASHIER" ? "order.cash_requested" : "order.created",
      orderId: order.id,
      tableId: table.id,
      station: "ALL",
      payload: {
        orderNumber: order.orderNumber,
        paymentStatus: order.paymentStatus,
        tableCode: table.code,
      },
    });

    return NextResponse.json(
      {
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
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
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan saat membuat pesanan.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
