import { prisma } from "@/lib/prisma";
import type {
  BowlRecipeConfig,
  CoffeeRecipeConfig,
  KitchenInstruction,
  ModifierGroup,
  Station,
} from "@/lib/types";

export interface IncomingCartItemPayload {
  itemType: "SIGNATURE" | "CUSTOM_COFFEE" | "CUSTOM_BOWL";
  menuItemId?: string;
  quantity: number;
  selectedModifiers?: Record<string, string>;
  coffeeConfig?: CoffeeRecipeConfig;
  bowlConfig?: BowlRecipeConfig;
}

export interface CompiledOrderItem {
  station: Station;
  itemType: "SIGNATURE" | "CUSTOM_COFFEE" | "CUSTOM_BOWL";
  menuItemId: string | null;
  title: string;
  customRecipeName: string | null;
  recipeSnapshotJson: string;
  kitchenInstructionsJson: string;
  unitPrice: number;
  quantity: number;
}

export interface CompiledOrderSummary {
  items: CompiledOrderItem[];
  subtotal: number;
  serviceAmount: number;
  taxAmount: number;
  grandTotal: number;
}

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function compileOrderItemsServerSide(
  rawItems: IncomingCartItemPayload[]
): Promise<CompiledOrderSummary> {
  if (!rawItems.length) {
    throw new Error("Keranjang pesanan masih kosong.");
  }

  const [menuItems, components] = await Promise.all([
    prisma.menuItem.findMany(),
    prisma.builderComponent.findMany(),
  ]);

  const menuMap = new Map(menuItems.map((m) => [m.id, m]));
  const compMap = new Map(components.map((c) => [c.code, c]));

  const compiled: CompiledOrderItem[] = [];

  for (const entry of rawItems) {
    const qty = Math.max(1, Math.min(20, Math.floor(entry.quantity || 1)));

    if (entry.itemType === "SIGNATURE") {
      if (!entry.menuItemId) {
        throw new Error("Item menu tidak memiliki ID.");
      }
      const item = menuMap.get(entry.menuItemId);
      if (!item) {
        throw new Error("Menu yang dipilih tidak ditemukan.");
      }
      if (!item.isAvailable) {
        throw new Error(`Stok "${item.name}" sedang habis.`);
      }

      const modGroups = safeParseJson<ModifierGroup[]>(item.modifiersJson, []);
      const chosen = entry.selectedModifiers || {};
      let modDelta = 0;
      const instructions: KitchenInstruction[] = [];

      for (const group of modGroups) {
        const pickedLabel = chosen[group.key] || group.options[0]?.label;
        const opt =
          group.options.find((o) => o.label === pickedLabel) || group.options[0];
        if (opt) {
          modDelta += opt.priceDelta;
          const isSpiceAlert =
            group.key === "spice" &&
            (opt.label.toLowerCase().includes("pedas") ||
              opt.label.toLowerCase().includes("level 3"));
          instructions.push({
            label: group.label,
            value: opt.label,
            tone: isSpiceAlert ? "alert" : "normal",
          });
        }
      }

      compiled.push({
        station: item.station as Station,
        itemType: "SIGNATURE",
        menuItemId: item.id,
        title: item.name,
        customRecipeName: null,
        recipeSnapshotJson: JSON.stringify({ selectedModifiers: chosen }),
        kitchenInstructionsJson: JSON.stringify(instructions),
        unitPrice: item.basePrice + modDelta,
        quantity: qty,
      });
      continue;
    }

    if (entry.itemType === "CUSTOM_COFFEE") {
      const cfg = entry.coffeeConfig;
      if (!cfg) {
        throw new Error("Konfigurasi Barista Studio tidak lengkap.");
      }

      const vessel = compMap.get(cfg.vessel);
      const bean = compMap.get(cfg.bean);
      const shot = compMap.get(cfg.shot || "shot_double");
      const milk = compMap.get(cfg.milk || "milk_none");
      const syrup = compMap.get(cfg.syrup || "syrup_none");
      const sweetness = compMap.get(cfg.sweetness || "sweet_75");
      const finishing = compMap.get(cfg.finishing || "finish_none");

      const vesselMeta = vessel
        ? safeParseJson<{ temp?: string; ml?: number }>(vessel.visualMeta, {})
        : {};
      const isHot = vesselMeta.temp === "HOT";
      const ice = isHot ? compMap.get("ice_none") : compMap.get(cfg.ice || "ice_none");

      const selectedList = [vessel, bean, shot, milk, syrup, sweetness, ice, finishing];
      if (selectedList.some((c) => !c)) {
        throw new Error("Ada komponen racikan kopi yang tidak valid.");
      }

      for (const comp of selectedList) {
        if (comp && !comp.isAvailable) {
          throw new Error(`Bahan kopi "${comp.name}" sedang habis.`);
        }
      }

      const beanMeta = safeParseJson<{ icedOnly?: boolean }>(bean!.visualMeta, {});
      const milkMeta = safeParseJson<{
        icedOnly?: boolean;
        isBlack?: boolean;
        allergy?: string;
      }>(milk!.visualMeta, {});
      const syrupMeta = safeParseJson<{ allergy?: string }>(syrup!.visualMeta, {});
      const finishMeta = safeParseJson<{ icedOnly?: boolean; requiresMilk?: boolean }>(
        finishing!.visualMeta,
        {}
      );

      if (isHot && (beanMeta.icedOnly || milkMeta.icedOnly || finishMeta.icedOnly)) {
        throw new Error("Opsi khusus dingin tidak dapat digabung dengan cangkir panas.");
      }
      if (milkMeta.isBlack && finishMeta.requiresMilk) {
        throw new Error("Microfoam memerlukan pilihan susu.");
      }

      const unitPrice = selectedList.reduce(
        (sum, comp) => sum + (comp ? comp.priceDelta : 0),
        0
      );

      const ratioPct =
        typeof cfg.milkRatioPct === "number"
          ? `${cfg.milkRatioPct}%`
          : cfg.milkRatio === "LIGHT"
            ? "Ringan"
            : cfg.milkRatio === "CREAMY"
              ? "Creamy"
              : "Seimbang";

      const sweetLabel =
        typeof cfg.sweetnessPct === "number"
          ? `${cfg.sweetnessPct}%`
          : sweetness!.name;

      const instructions: KitchenInstruction[] = [
        {
          label: "Sajian",
          value: `${vessel!.name} (${vesselMeta.ml || 250} ml)`,
          tone: "accent",
        },
        { label: "Biji & Shot", value: `${bean!.name}, ${shot!.name}` },
        {
          label: "Susu / Mixer",
          value: milkMeta.isBlack ? milk!.name : `${milk!.name} (${ratioPct})`,
          tone: milkMeta.allergy ? "alert" : "normal",
        },
        {
          label: "Pemanis",
          value: `${syrup!.name} (${sweetLabel})`,
          tone: syrupMeta.allergy ? "alert" : "normal",
        },
      ];

      if (!isHot && ice) {
        instructions.push({ label: "Es Batu", value: ice.name });
      }
      if (finishing!.code !== "finish_none") {
        instructions.push({
          label: "Topping / Foam",
          value: finishing!.name,
          tone: "accent",
        });
      }
      if (cfg.stirred) {
        instructions.push({
          label: "Penyajian",
          value: "Aduk rata sebelum disajikan",
          tone: "normal",
        });
      }
      const allergies = [milkMeta.allergy, syrupMeta.allergy].filter(Boolean);
      if (allergies.length > 0) {
        instructions.push({
          label: "Alergen",
          value: allergies.join(", "),
          tone: "alert",
        });
      }

      const recipeName = cfg.customName?.trim() || null;

      compiled.push({
        station: "BARISTA",
        itemType: "CUSTOM_COFFEE",
        menuItemId: null,
        title: recipeName ? `Racik Kopi: ${recipeName}` : `Racik Kopi (${bean!.name})`,
        customRecipeName: recipeName,
        recipeSnapshotJson: JSON.stringify(cfg),
        kitchenInstructionsJson: JSON.stringify(instructions),
        unitPrice,
        quantity: qty,
      });
      continue;
    }

    if (entry.itemType === "CUSTOM_BOWL") {
      const cfg = entry.bowlConfig;
      if (!cfg) {
        throw new Error("Konfigurasi Etalase Warung tidak lengkap.");
      }

      const base = compMap.get(cfg.base);
      const protein = compMap.get(cfg.protein);
      const veg = cfg.veg ? compMap.get(cfg.veg) : compMap.get("veg_none");
      const sauce = cfg.sauce ? compMap.get(cfg.sauce) : undefined;
      const spice = cfg.spice ? compMap.get(cfg.spice) : compMap.get("spice_1");
      const egg = cfg.egg ? compMap.get(cfg.egg) : compMap.get("egg_none");
      const uniqueToppings = Array.from(new Set(cfg.toppings || []));
      const toppings = uniqueToppings.map((code) => compMap.get(code));

      if (!base || !protein || !spice || !egg || toppings.some((t) => !t)) {
        throw new Error("Ada komponen piring Warung yang tidak valid.");
      }

      const allSelected = [base, protein, veg, sauce, spice, egg, ...toppings].filter(Boolean);
      for (const comp of allSelected) {
        if (comp && !comp.isAvailable) {
          throw new Error(`Lauk "${comp.name}" sedang habis.`);
        }
      }

      const jumboExtra = cfg.portionSize === "JUMBO" ? 6000 : 0;
      const unitPrice =
        allSelected.reduce((sum, comp) => sum + (comp ? comp.priceDelta : 0), 0) +
        jumboExtra;

      const spiceMeta = safeParseJson<{ level?: number }>(spice.visualMeta, {});
      const proteinMeta = safeParseJson<{ allergy?: string }>(protein.visualMeta, {});
      const sauceMeta = sauce
        ? safeParseJson<{ allergy?: string }>(sauce.visualMeta, {})
        : {};

      const instructions: KitchenInstruction[] = [
        {
          label: "Karbo",
          value:
            cfg.portionSize === "JUMBO" ? `${base.name} (Porsi Jumbo)` : base.name,
          tone: "accent",
        },
        { label: "Lauk Utama", value: protein.name, tone: "accent" },
      ];

      if (veg && veg.code !== "veg_none") {
        instructions.push({ label: "Sayur / Lauk 2", value: veg.name });
      }

      if (sauce) {
        instructions.push(
          { label: "Sambal / Saus", value: sauce.name },
          {
            label: "Level Pedas",
            value: spice.name,
            tone: (spiceMeta.level || 0) >= 2 ? "alert" : "normal",
          }
        );
      }

      if (egg.code !== "egg_none") {
        instructions.push({ label: "Telur / Gorengan", value: egg.name });
      }

      if (toppings.length > 0) {
        instructions.push({
          label: "Pelengkap",
          value: toppings.map((t) => t!.name).join(", "),
        });
      }

      const allergies = [proteinMeta.allergy, sauceMeta.allergy].filter(Boolean);
      if (allergies.length > 0) {
        instructions.push({
          label: "Alergen",
          value: allergies.join(", "),
          tone: "alert",
        });
      }

      const recipeName = cfg.customName?.trim() || null;

      compiled.push({
        station: "KITCHEN",
        itemType: "CUSTOM_BOWL",
        menuItemId: null,
        title: recipeName
          ? `Piring Warung: ${recipeName}`
          : `Piring ${protein.name}`,
        customRecipeName: recipeName,
        recipeSnapshotJson: JSON.stringify(cfg),
        kitchenInstructionsJson: JSON.stringify(instructions),
        unitPrice,
        quantity: qty,
      });
    }
  }

  const subtotal = compiled.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const serviceAmount = Math.round(subtotal * 0.05);
  const taxAmount = Math.round((subtotal + serviceAmount) * 0.1);
  const grandTotal = subtotal + serviceAmount + taxAmount;

  return {
    items: compiled,
    subtotal,
    serviceAmount,
    taxAmount,
    grandTotal,
  };
}
