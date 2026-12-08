import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireStaffRole(["CASHIER"]);
  if (!session) {
    return NextResponse.json({ error: "Akses khusus Kasir atau Admin." }, { status: 401 });
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [pendingCash, recentOrders, tables, openCalls] = await Promise.all([
    prisma.order.findMany({
      where: { paymentStatus: "PENDING_CASH" },
      include: { table: true, items: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: startOfDay } },
      include: { table: true, items: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.diningTable.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
    }),
    prisma.serviceCall.findMany({
      where: { status: "OPEN" },
      include: { table: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const activeCutoff = Date.now() - 2 * 60 * 60 * 1000;
  const tableStatus = tables.map((table) => {
    const tableOrders = recentOrders.filter((o) => o.tableId === table.id);
    const activeOrders = tableOrders.filter(
      (o) =>
        o.createdAt.getTime() >= activeCutoff &&
        (o.paymentStatus === "PENDING_CASH" ||
          o.paymentStatus === "PENDING_PAYMENT" ||
          o.items.some((i) => i.ticketStatus !== "SERVED"))
    );
    const calls = openCalls.filter((c) => c.tableId === table.id);
    return {
      id: table.id,
      code: table.code,
      name: table.name,
      area: table.area,
      seats: table.seats,
      activeOrderCount: activeOrders.length,
      hasPendingCash: activeOrders.some((o) => o.paymentStatus === "PENDING_CASH"),
      openCallCount: calls.length,
      state:
        calls.length > 0
          ? "CALLING"
          : activeOrders.length > 0
            ? "OCCUPIED"
            : "IDLE",
    };
  });

  const paidToday = recentOrders.filter((o) => o.paymentStatus === "PAID");
  const totalRevenueToday = paidToday.reduce((sum, o) => sum + o.grandTotal, 0);

  return NextResponse.json({
    session,
    summary: {
      pendingCashCount: pendingCash.length,
      openCallsCount: openCalls.length,
      paidOrdersToday: paidToday.length,
      totalRevenueToday,
    },
    pendingCash,
    recentOrders,
    tables: tableStatus,
    openCalls,
  });
}
