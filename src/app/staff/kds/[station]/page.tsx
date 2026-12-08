import React from "react";
import { notFound, redirect } from "next/navigation";
import { requireStaffRole } from "@/lib/staff-auth";
import { KdsBoardClient } from "@/components/staff/KdsBoardClient";

export const dynamic = "force-dynamic";

export default async function KdsStationPage({
  params,
}: {
  params: Promise<{ station: string }>;
}) {
  const { station } = await params;
  const normalized = station.toUpperCase();
  if (normalized !== "BARISTA" && normalized !== "KITCHEN") {
    notFound();
  }

  const session = await requireStaffRole([normalized, "CASHIER"]);
  if (!session) redirect("/staff");

  return (
    <KdsBoardClient
      station={normalized}
      session={session}
    />
  );
}
