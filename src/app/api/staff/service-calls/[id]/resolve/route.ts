import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaffRole } from "@/lib/staff-auth";
import { publishEvent } from "@/lib/realtime/event-bus";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireStaffRole(["CASHIER", "BARISTA", "KITCHEN"]);
  if (!session) {
    return NextResponse.json({ error: "Autentikasi staf diperlukan." }, { status: 401 });
  }

  const { id } = await context.params;
  const call = await prisma.serviceCall.findUnique({ where: { id } });
  if (!call) {
    return NextResponse.json({ error: "Permintaan meja tidak ditemukan." }, { status: 404 });
  }

  const updated = await prisma.serviceCall.update({
    where: { id: call.id },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });

  publishEvent({
    type: "service_call.resolved",
    tableId: call.tableId,
    station: "ALL",
    payload: { callId: call.id },
  });

  return NextResponse.json({ serviceCall: updated });
}
