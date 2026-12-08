import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getStaffSession();
  return NextResponse.json({ session });
}
