import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function GET() {
  const [categories, items, components, presets] = await Promise.all([
    prisma.menuCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.menuItem.findMany({
      include: { category: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.builderComponent.findMany({
      orderBy: [{ stepKey: "asc" }, { sortOrder: "asc" }],
    }),
    prisma.builderPreset.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return NextResponse.json({
    categories,
    items: items.map((m) => ({
      id: m.id,
      categoryId: m.categoryId,
      categoryName: m.category.name,
      categorySlug: m.category.slug,
      name: m.name,
      slug: m.slug,
      description: m.description,
      station: m.station,
      basePrice: m.basePrice,
      prepMinutes: m.prepMinutes,
      visualKey: m.visualKey,
      isSignature: m.isSignature,
      isAvailable: m.isAvailable,
      modifiers: parseJson(m.modifiersJson, []),
    })),
    components: components.map((c) => ({
      id: c.id,
      builderType: c.builderType,
      stepKey: c.stepKey,
      code: c.code,
      name: c.name,
      subtitle: c.subtitle,
      priceDelta: c.priceDelta,
      kcal: c.kcal,
      visualHex: c.visualHex,
      visualMeta: parseJson(c.visualMeta, {}),
      taste: parseJson(c.tasteJson, {}),
      isDefault: c.isDefault,
      isAvailable: c.isAvailable,
      sortOrder: c.sortOrder,
    })),
    presets: presets.map((p) => ({
      id: p.id,
      builderType: p.builderType,
      code: p.code,
      name: p.name,
      tagline: p.tagline,
      componentCodes: parseJson(p.componentCodesJson, {}),
      sortOrder: p.sortOrder,
    })),
  });
}
