import React from "react";
import { TableHubClient } from "@/components/customer/TableHubClient";

export const dynamic = "force-dynamic";

export default async function TableMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ tableCode: string }>;
  searchParams: Promise<{ t?: string; tab?: string }>;
}) {
  const { tableCode } = await params;
  const { t, tab } = await searchParams;
  const initialMode =
    tab === "piring" ? "piring" : tab === "menu" ? "menu" : "kopi";

  return (
    <TableHubClient
      tableCode={decodeURIComponent(tableCode)}
      tableToken={t || ""}
      initialMode={initialMode}
    />
  );
}
