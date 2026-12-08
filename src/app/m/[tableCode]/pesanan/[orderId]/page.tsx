import React from "react";
import { OrderTrackerClient } from "@/components/customer/OrderTrackerClient";

export const dynamic = "force-dynamic";

export default async function OrderTrackerPage({
  params,
  searchParams,
}: {
  params: Promise<{ tableCode: string; orderId: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { tableCode, orderId } = await params;
  const { t } = await searchParams;
  return (
    <OrderTrackerClient
      tableCode={decodeURIComponent(tableCode)}
      tableToken={t || ""}
      orderId={decodeURIComponent(orderId)}
    />
  );
}
