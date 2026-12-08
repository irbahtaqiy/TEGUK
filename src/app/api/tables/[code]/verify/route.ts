import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyTableToken } from "@/lib/table-token";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const token = req.nextUrl.searchParams.get("t");

  const table = await prisma.diningTable.findUnique({
    where: { code: decodeURIComponent(code) },
  });

  if (!table || !table.isActive) {
    return NextResponse.json(
      { valid: false, error: "Meja tidak ditemukan atau sedang nonaktif." },
      { status: 404 }
    );
  }

  if (!verifyTableToken(table, token)) {
    return NextResponse.json(
      {
        valid: false,
        error: "Token QR meja tidak valid atau sudah diperbarui. Silakan scan ulang QR di meja Anda.",
      },
      { status: 403 }
    );
  }

  const recentOrders = await prisma.order.findMany({
    where: {
      tableId: table.id,
      createdAt: { gte: new Date(Date.now() - 4 * 60 * 60 * 1000) },
      paymentStatus: { in: ["PENDING_PAYMENT", "PENDING_CASH", "PAID"] },
    },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: {
      id: true,
      orderNumber: true,
      customerName: true,
      paymentStatus: true,
      grandTotal: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    valid: true,
    table: {
      id: table.id,
      code: table.code,
      name: table.name,
      area: table.area,
      seats: table.seats,
    },
    recentOrders,
  });
}
