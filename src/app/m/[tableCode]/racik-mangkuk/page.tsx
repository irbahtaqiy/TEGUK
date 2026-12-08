import React from "react";
import { BowlBuilderClient } from "@/components/builders/BowlBuilderClient";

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
    <BowlBuilderClient
      tableCode={decodeURIComponent(tableCode)}
      tableToken={t || ""}
    />
  );
}
