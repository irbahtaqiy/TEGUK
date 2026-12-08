import React from "react";
import { redirect } from "next/navigation";
import { requireStaffRole } from "@/lib/staff-auth";
import { AdminConsoleClient } from "@/components/staff/AdminConsoleClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await requireStaffRole(["ADMIN"]);
  if (!session) redirect("/staff");
  return <AdminConsoleClient session={session} />;
}
