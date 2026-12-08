import { prisma } from "@/lib/prisma";
import { buildTableMenuPath, generateTableToken } from "@/lib/table-token";
import {
  HomeHubShell,
  type HubTableOption,
} from "@/components/customer/HomeHubShell";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const tables = await prisma.diningTable.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
  });

  const hubTables: HubTableOption[] = tables.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    area: t.area,
    seats: t.seats,
    token: generateTableToken(t.code, t.tokenSecret, t.tokenVersion),
    menuPath: buildTableMenuPath(t.code, t.tokenSecret, t.tokenVersion),
  }));

  return <HomeHubShell tables={hubTables} />;
}
