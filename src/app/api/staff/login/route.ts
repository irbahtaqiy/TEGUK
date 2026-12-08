import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  STAFF_COOKIE_NAME,
  signStaffSession,
  verifyPin,
} from "@/lib/staff-auth";
import type { StaffRole } from "@/lib/types";

const loginSchema = z.object({
  pin: z.string().regex(/^\d{4,6}$/, "PIN harus 4 sampai 6 digit angka."),
});

export async function POST(req: NextRequest) {
  const raw = await req.json();
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Format PIN tidak valid." },
      { status: 400 }
    );
  }

  const staffList = await prisma.staffUser.findMany({
    where: { isActive: true },
  });

  const matched = staffList.find((u) => verifyPin(parsed.data.pin, u.pinHash));
  if (!matched) {
    return NextResponse.json(
      { error: "PIN staf tidak dikenali. Periksa kembali PIN Anda." },
      { status: 401 }
    );
  }

  const token = signStaffSession({
    userId: matched.id,
    name: matched.name,
    role: matched.role as StaffRole,
  });

  const res = NextResponse.json({
    staff: {
      userId: matched.id,
      name: matched.name,
      role: matched.role,
    },
  });

  res.cookies.set(STAFF_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return res;
}
