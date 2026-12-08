import React from "react";
import { TableMenuClient } from "@/components/customer/TableMenuClient";

export const dynamic = "force-dynamic";

export default async function TableMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ tableCode: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { tableCode } = await params;
  const { t } = await searchParams;

  return (
    <TableMenuClient
      tableCode={decodeURIComponent(tableCode)}
      tableToken={t || ""}
    />
  );
}
