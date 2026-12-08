import React from "react";
import { getStaffSession } from "@/lib/staff-auth";
import { StaffLoginClient } from "@/components/staff/StaffLoginClient";

export const dynamic = "force-dynamic";

export default async function StaffEntryPage() {
  const session = await getStaffSession();
  return <StaffLoginClient initialSession={session} />;
}
