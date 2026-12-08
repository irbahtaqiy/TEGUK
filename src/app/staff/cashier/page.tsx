import React from "react";
import { redirect } from "next/navigation";
import { requireStaffRole } from "@/lib/staff-auth";
import { CashierConsoleClient } from "@/components/staff/CashierConsoleClient";

export const dynamic = "force-dynamic";

export default async function CashierPage() {
  const session = await requireStaffRole(["CASHIER"]);
  if (!session) redirect("/staff");
  return <CashierConsoleClient session={session} />;
}
