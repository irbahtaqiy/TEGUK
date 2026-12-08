export type Station = "BARISTA" | "KITCHEN";
export type ItemType = "SIGNATURE" | "CUSTOM_COFFEE" | "CUSTOM_BOWL";
export type PaymentMethod = "QRIS" | "CASHIER";
export type PaymentStatus =
  | "PENDING_PAYMENT"
  | "PENDING_CASH"
  | "PAID"
  | "EXPIRED"
  | "CANCELLED";
export type TicketStatus = "WAITING" | "PREPARING" | "READY" | "SERVED";
export type StaffRole = "ADMIN" | "CASHIER" | "BARISTA" | "KITCHEN";
export type ServiceRequestType =
  | "WATER"
  | "CUTLERY"
  | "TISSUE"
  | "CLEAN_TABLE"
  | "CALL_STAFF";

export interface ModifierOption {
  label: string;
  priceDelta: number;
}

export interface ModifierGroup {
  key: string;
  label: string;
  options: ModifierOption[];
}

export interface CatalogMenuItem {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  station: Station;
  basePrice: number;
  prepMinutes: number;
  visualKey: string;
  isSignature: boolean;
  isAvailable: boolean;
  modifiers: ModifierGroup[];
}

export interface BuilderComponentDTO {
  id: string;
  builderType: "COFFEE" | "BOWL";
  stepKey: string;
  code: string;
  name: string;
  subtitle: string;
  priceDelta: number;
  kcal: number;
  visualHex: string;
  visualMeta: Record<string, unknown>;
  taste: Record<string, number>;
  isDefault: boolean;
  isAvailable: boolean;
  sortOrder: number;
}

export interface BuilderPresetDTO {
  id: string;
  builderType: "COFFEE" | "BOWL";
  code: string;
  name: string;
  tagline: string;
  componentCodes: Record<string, string | string[] | number | boolean>;
  sortOrder: number;
}

export interface CoffeeRecipeConfig {
  vessel: string;
  bean: string;
  shot: string;
  milk: string;
  milkRatio: "LIGHT" | "BALANCED" | "CREAMY";
  milkRatioPct?: number;
  syrup: string;
  sweetness: string;
  sweetnessPct?: number;
  ice: string;
  finishing: string;
  stirred?: boolean;
  customName?: string;
}

export interface BowlRecipeConfig {
  base: string;
  protein: string;
  veg?: string;
  sauce: string;
  spice: string;
  egg: string;
  toppings: string[];
  portionSize?: "REGULER" | "JUMBO";
  customName?: string;
}

export interface KitchenInstruction {
  label: string;
  value: string;
  tone?: "normal" | "accent" | "alert";
}

export interface CartItem {
  clientId: string;
  itemType: ItemType;
  station: Station;
  menuItemId?: string;
  title: string;
  customRecipeName?: string;
  unitPrice: number;
  quantity: number;
  summaryLines: string[];
  selectedModifiers?: Record<string, string>;
  coffeeConfig?: CoffeeRecipeConfig;
  bowlConfig?: BowlRecipeConfig;
  visualKey?: string;
}

export interface SavedRecipeCard {
  id: string;
  builderType: "COFFEE" | "BOWL";
  name: string;
  createdAt: string;
  estimatedPrice: number;
  summary: string;
  coffeeConfig?: CoffeeRecipeConfig;
  bowlConfig?: BowlRecipeConfig;
}
