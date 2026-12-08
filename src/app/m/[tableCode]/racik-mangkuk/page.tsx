import React from "react";
import { TableHubClient } from "@/components/customer/TableHubClient";

export const dynamic = "force-dynamic";

export default async function BowlLabPage({
  params,
  searchParams,
}: {
  params: Promise<{ tableCode: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { tableCode } = await params;
  const { t } = await searchParams;
  return (
    <TableHubClient
      tableCode={decodeURIComponent(tableCode)}
      tableToken={t || ""}
      initialMode="piring"
    />
  );
}
