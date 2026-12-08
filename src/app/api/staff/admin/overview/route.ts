import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";
import { buildTableMenuPath, generateTableToken } from "@/lib/table-token";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireStaffRole(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Akses khusus Admin." }, { status: 401 });
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [categories, menuItems, components, tables, todayOrders, allPaidItems] =
    await Promise.all([
      prisma.menuCategory.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.menuItem.findMany({
        include: { category: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      prisma.builderComponent.findMany({
        orderBy: [{ builderType: "asc" }, { stepKey: "asc" }, { sortOrder: "asc" }],
      }),
      prisma.diningTable.findMany({ orderBy: { code: "asc" } }),
      prisma.order.findMany({
        where: { createdAt: { gte: startOfDay } },
        include: { items: true },
      }),
      prisma.orderItem.findMany({
        where: { order: { paymentStatus: "PAID" } },
        select: { title: true, itemType: true, quantity: true, unitPrice: true },
      }),
    ]);

  const paidToday = todayOrders.filter((o) => o.paymentStatus === "PAID");
  const pendingCashToday = todayOrders.filter((o) => o.paymentStatus === "PENDING_CASH");
  const qrisRevenue = paidToday
    .filter((o) => o.paymentMethod === "QRIS")
    .reduce((sum, o) => sum + o.grandTotal, 0);
  const cashRevenue = paidToday
    .filter((o) => o.paymentMethod === "CASHIER")
    .reduce((sum, o) => sum + o.grandTotal, 0);

  const topMap = new Map<string, { title: string; itemType: string; qty: number; revenue: number }>();
  for (const row of allPaidItems) {
    const existing = topMap.get(row.title) || {
      title: row.title,
      itemType: row.itemType,
      qty: 0,
      revenue: 0,
    };
    existing.qty += row.quantity;
    existing.revenue += row.unitPrice * row.quantity;
    topMap.set(row.title, existing);
  }
  const topItems = Array.from(topMap.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 8);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const tablesWithQr = await Promise.all(
    tables.map(async (t) => {
      const path = buildTableMenuPath(t.code, t.tokenSecret, t.tokenVersion);
      const fullUrl = `${baseUrl}${path}`;
      const qrDataUrl = await QRCode.toDataURL(fullUrl, {
        width: 300,
        margin: 2,
        color: { dark: "#1E1611", light: "#FAF6F0" },
      });
      return {
        id: t.id,
        code: t.code,
        name: t.name,
        area: t.area,
        seats: t.seats,
        tokenVersion: t.tokenVersion,
        token: generateTableToken(t.code, t.tokenSecret, t.tokenVersion),
        menuPath: path,
        fullUrl,
        qrDataUrl,
        isActive: t.isActive,
      };
    })
  );

  return NextResponse.json({
    session,
    report: {
      paidOrdersToday: paidToday.length,
      pendingCashToday: pendingCashToday.length,
      totalRevenueToday: qrisRevenue + cashRevenue,
      qrisRevenueToday: qrisRevenue,
      cashRevenueToday: cashRevenue,
      customItemsSold: allPaidItems
        .filter((i) => i.itemType !== "SIGNATURE")
        .reduce((sum, i) => sum + i.quantity, 0),
      topItems,
    },
    categories,
    menuItems,
    components,
    tables: tablesWithQr,
  });
}
