import React from "react";
import { CoffeeBuilderClient } from "@/components/builders/CoffeeBuilderClient";

export const dynamic = "force-dynamic";

export default async function CoffeeLabPage({
  params,
  searchParams,
}: {
  params: Promise<{ tableCode: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { tableCode } = await params;
  const { t } = await searchParams;
  return (
    <CoffeeBuilderClient
      tableCode={decodeURIComponent(tableCode)}
      tableToken={t || ""}
    />
  );
}
