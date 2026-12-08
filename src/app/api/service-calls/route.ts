import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyTableToken } from "@/lib/table-token";
import { publishEvent } from "@/lib/realtime/event-bus";

const schema = z.object({
  tableCode: z.string().min(1),
  tableToken: z.string().min(1),
  orderId: z.string().optional(),
  requestType: z.enum(["WATER", "CUTLERY", "TISSUE", "CLEAN_TABLE", "CALL_STAFF"]),
  note: z.string().max(160).optional(),
});

export async function POST(req: NextRequest) {
  const raw = await req.json();
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Permintaan bantuan tidak valid." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const table = await prisma.diningTable.findUnique({
    where: { code: input.tableCode },
  });
  if (!table || !verifyTableToken(table, input.tableToken)) {
    return NextResponse.json(
      { error: "Sesi meja tidak valid untuk memanggil pelayan." },
      { status: 403 }
    );
  }

  const call = await prisma.serviceCall.create({
    data: {
      tableId: table.id,
      orderId: input.orderId || null,
      requestType: input.requestType,
      note: input.note?.trim() || null,
      status: "OPEN",
    },
  });

  publishEvent({
    type: "service_call.created",
    tableId: table.id,
    station: "ALL",
    payload: { callId: call.id, tableCode: table.code, requestType: call.requestType },
  });

  return NextResponse.json({ serviceCall: call }, { status: 201 });
}
