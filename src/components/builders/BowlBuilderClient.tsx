"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BowlCanvas,
  BowlTasteBars,
  computeBowlProfile,
} from "@/components/builders/BowlCanvas";
import { useTableCart } from "@/lib/client/cart-store";
import { formatRupiah } from "@/lib/format";
import type {
  BowlRecipeConfig,
  BuilderComponentDTO,
  BuilderPresetDTO,
} from "@/lib/types";

const STEPS = [
  { key: "base", label: "1. Nasi / Mie" },
  { key: "protein", label: "2. Lauk Utama" },
  { key: "veg", label: "3. Sayur Etalase" },
  { key: "sauce", label: "4. Sambal & Pedas" },
  { key: "extra", label: "5. Telur & Kerupuk" },
] as const;

const DEFAULT_BOWL: BowlRecipeConfig = {
  base: "base_nasi_jeruk",
  protein: "prot_ayam_suwir",
  veg: "veg_orek_tempe",
  sauce: "sauce_korek",
  spice: "spice_1",
  egg: "egg_sunny_runny",
  toppings: ["top_kerupuk", "top_bawang"],
  portionSize: "REGULER",
  customName: "",
};

export function BowlBuilderClient({
  tableCode,
  tableToken,
}: {
  tableCode: string;
  tableToken: string;
}) {
  const router = useRouter();
  const { addItem, saveRecipeCard } = useTableCart();
  const [components, setComponents] = useState<BuilderComponentDTO[]>([]);
  const [presets, setPresets] = useState<BuilderPresetDTO[]>([]);
  const [config, setConfig] = useState<BowlRecipeConfig>(DEFAULT_BOWL);
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch("/api/catalog");
        if (!res.ok) throw new Error("Gagal memuat Etalase Warung.");
        const data = await res.json();
        if (!active) return;
        setComponents(
          (data.components || []).filter(
            (c: BuilderComponentDTO) => c.builderType === "BOWL"
          )
        );
        setPresets(
          (data.presets || []).filter(
            (p: BuilderPresetDTO) => p.builderType === "BOWL"
          )
        );
      } catch (err) {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : "Gagal memuat data.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const byCode = useMemo(
    () => new Map(components.map((c) => [c.code, c])),
    [components]
  );

  const byStep = (stepKey: string) =>
    components.filter((c) => c.stepKey === stepKey);

  function toggleTopping(code: string) {
    setConfig((prev) => {
      const exists = prev.toppings.includes(code);
      return {
        ...prev,
        toppings: exists
          ? prev.toppings.filter((c) => c !== code)
          : [...prev.toppings, code],
      };
    });
  }

  function applyPreset(preset: BuilderPresetDTO) {
    const map = preset.componentCodes;
    setConfig({
      base: (map.base as string) || DEFAULT_BOWL.base,
      protein: (map.protein as string) || DEFAULT_BOWL.protein,
      veg: (map.veg as string) || "veg_orek_tempe",
      sauce: (map.sauce as string) || DEFAULT_BOWL.sauce,
      spice: (map.spice as string) || DEFAULT_BOWL.spice,
      egg: (map.egg as string) || DEFAULT_BOWL.egg,
      toppings: Array.isArray(map.toppings) ? map.toppings : [],
      portionSize: "REGULER",
      customName: preset.name,
    });
  }

  const totalPrice = useMemo(() => {
    const codes = [
      config.base,
      config.protein,
      config.veg || "veg_none",
      config.sauce,
      config.spice,
      config.egg,
      ...config.toppings,
    ];
    const extra = config.portionSize === "JUMBO" ? 6000 : 0;
    return (
      codes.reduce((sum, code) => sum + (byCode.get(code)?.priceDelta || 0), 0) +
      extra
    );
  }, [byCode, config]);

  const profile = useMemo(
    () => computeBowlProfile(config, byCode),
    [config, byCode]
  );

  const summaryLines = useMemo(() => {
    const lines = [
      `${byCode.get(config.base)?.name || ""}${config.portionSize === "JUMBO" ? " (Jumbo)" : ""}`,
      byCode.get(config.protein)?.name,
      config.veg && config.veg !== "veg_none" ? byCode.get(config.veg)?.name : null,
      byCode.get(config.sauce)?.name,
      byCode.get(config.spice)?.name,
      config.egg !== "egg_none" ? byCode.get(config.egg)?.name : null,
      ...config.toppings.map((code) => byCode.get(code)?.name),
    ];
    return lines.filter(Boolean) as string[];
  }, [byCode, config]);

  const hasUnavailableSelected = useMemo(() => {
    const codes = [
      config.base,
      config.protein,
      config.veg || "veg_none",
      config.sauce,
      config.spice,
      config.egg,
      ...config.toppings,
    ];
    return codes.some((code) => {
      const comp = byCode.get(code);
      return comp ? !comp.isAvailable : false;
    });
  }, [byCode, config]);

  function handleSaveCard() {
    const cleanName = config.customName?.trim() || "Piring Warung TEGUK";
    saveRecipeCard({
      id: `bowl-${Date.now()}`,
      builderType: "BOWL",
      name: cleanName,
      createdAt: new Date().toISOString(),
      estimatedPrice: totalPrice,
      summary: summaryLines.join(" · "),
      bowlConfig: { ...config, customName: cleanName },
    });
    setFeedbackMsg(`Kartu resep "${cleanName}" tersimpan di menu meja Anda.`);
  }

  function handleAddToCart() {
    if (hasUnavailableSelected) return;
    const cleanName = config.customName?.trim() || undefined;
    addItem({
      clientId: `custom-bowl-${Date.now()}`,
      itemType: "CUSTOM_BOWL",
      station: "KITCHEN",
      title: cleanName
        ? `Piring Warung: ${cleanName}`
        : `Piring ${byCode.get(config.protein)?.name || "Nusantara"}`,
      customRecipeName: cleanName,
      unitPrice: totalPrice,
      quantity: 1,
      summaryLines,
      bowlConfig: { ...config, customName: cleanName },
    });
    router.push(
      `/m/${encodeURIComponent(tableCode)}?t=${encodeURIComponent(tableToken)}`
    );
  }

  const menuHref = `/m/${encodeURIComponent(tableCode)}?t=${encodeURIComponent(tableToken)}`;

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-sm font-medium text-[#4B534D]">
          Menyiapkan Etalase Warung Modern...
        </p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-[14px] border border-[#B42318] bg-[#FCEAE8] p-5 text-sm text-[#B42318]">
          {errorMsg}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={menuHref}
            className="inline-flex min-h-9 items-center text-xs font-semibold text-[#1B4D3E] hover:underline"
          >
            Kembali ke Menu Meja
          </Link>
          <h1 className="mt-1 font-display text-[clamp(1.6rem,3.4vw,2.3rem)] font-semibold leading-tight text-[#141715]">
            Etalase Warung Modern
          </h1>
          <p className="mt-0.5 text-xs text-[#4B534D]">
            Pilih lauk dari nampan etalase kaca dan susun langsung di atas piring daun pisang
            Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setConfig({ ...DEFAULT_BOWL, customName: "" });
            setActiveStep(0);
          }}
          className="min-h-11 rounded-[10px] border border-[#D8DDD6] bg-white px-3.5 text-xs font-semibold text-[#141715] hover:bg-[#EEF1EC]"
        >
          Reset Piring
        </button>
      </div>

      {/* Warung Quick Combos */}
      <section aria-label="Paket racikan favorit warung" className="mt-4">
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="min-h-14 shrink-0 rounded-[12px] border border-[#D8DDD6] bg-white px-4 py-2 text-left transition-colors hover:border-[#1B4D3E] hover:bg-[#E4EFE9]"
            >
              <span className="block text-xs font-semibold text-[#141715]">
                {preset.name}
              </span>
              <span className="mt-0.5 block max-w-52 truncate text-[11px] text-[#4B534D]">
                {preset.tagline}
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Sticky Real-Photo Overhead Plate Stage */}
        <aside className="rounded-[16px] border border-[#D8DDD6] bg-white p-5 lg:sticky lg:top-20 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#1B4D3E]">Piring Anda Saat Ini</p>
              <p className="font-display text-lg font-semibold text-[#141715]">
                {config.customName?.trim() || "Piring Prasmanan Warung"}
              </p>
            </div>
            <p className="tabular-nums text-lg font-semibold text-[#8C5225]">
              {formatRupiah(totalPrice)}
            </p>
          </div>

          <div className="my-3 flex flex-col items-center rounded-[14px] border border-[#EEF1EC] bg-[#EEF1EC] px-3 py-4">
            <BowlCanvas
              config={config}
              componentsByCode={byCode}
              onClearSlot={(slot) =>
                setConfig((prev) => ({
                  ...prev,
                  [slot]: slot === "veg" ? "veg_none" : "egg_none",
                }))
              }
            />

            {/* Portion size switch */}
            <div className="mt-3 inline-flex rounded-full border border-[#D8DDD6] bg-white p-1">
              {(["REGULER", "JUMBO"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, portionSize: sz }))}
                  className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    (config.portionSize || "REGULER") === sz
                      ? "bg-[#1B4D3E] text-white"
                      : "text-[#4B534D] hover:text-[#141715]"
                  }`}
                >
                  {sz === "REGULER" ? "Porsi Reguler" : "Porsi Jumbo (+Rp 6.000)"}
                </button>
              ))}
            </div>
          </div>

          <BowlTasteBars metrics={profile.metrics} kcal={profile.totalKcal} />

          <div className="mt-4 space-y-2.5">
            <div>
              <label
                htmlFor="bowl-recipe-name"
                className="block text-xs font-semibold text-[#141715]"
              >
                Beri nama piring ini (opsional)
              </label>
              <input
                id="bowl-recipe-name"
                type="text"
                maxLength={48}
                value={config.customName || ""}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, customName: e.target.value }))
                }
                placeholder="Contoh: Cumi Pete Pedas Siang"
                className="mt-1 min-h-11 w-full rounded-[10px] border border-[#D8DDD6] bg-[#F7F8F6] px-3 text-sm text-[#141715]"
              />
            </div>

            {feedbackMsg ? (
              <p
                role="status"
                className="rounded-[10px] border border-[#1B4D3E] bg-[#E4EFE9] px-3 py-2 text-xs font-semibold text-[#1B4D3E]"
              >
                {feedbackMsg}
              </p>
            ) : null}

            <div className="hidden gap-2.5 lg:flex">
              <button
                type="button"
                onClick={handleSaveCard}
                className="min-h-12 flex-1 rounded-[10px] border border-[#D8DDD6] bg-[#F7F8F6] px-3 text-xs font-semibold text-[#141715] hover:bg-[#EEF1EC]"
              >
                Simpan Kartu Resep
              </button>
              <button
                type="button"
                disabled={hasUnavailableSelected}
                onClick={handleAddToCart}
                className="min-h-12 flex-[1.5] rounded-[10px] bg-[#1B4D3E] px-4 text-sm font-semibold text-white hover:bg-[#143B2F] disabled:opacity-50"
              >
                Masukkan Keranjang
              </button>
            </div>
          </div>
        </aside>

        {/* Glass Counter Etalase Trays */}
        <section className="space-y-4 lg:col-span-7">
          <div
            role="tablist"
            aria-label="Nampan etalase warung"
            className="flex gap-2 overflow-x-auto pb-1"
          >
            {STEPS.map((step, idx) => (
              <button
                key={step.key}
                type="button"
                role="tab"
                aria-selected={activeStep === idx}
                onClick={() => setActiveStep(idx)}
                className={`min-h-11 shrink-0 rounded-full px-4 text-xs font-semibold transition-colors ${
                  activeStep === idx
                    ? "bg-[#1B4D3E] text-white"
                    : "border border-[#D8DDD6] bg-white text-[#141715] hover:bg-[#EEF1EC]"
                }`}
              >
                {step.label}
              </button>
            ))}
          </div>

          <div className="rounded-[16px] border border-[#D8DDD6] bg-white p-5">
            {activeStep === 0 ? (
              <PhotoEtalaseGrid
                title="Pilih Nasi atau Mie"
                hint="Ketuk nampan untuk meletakkan dasar karbo di tengah piring."
                options={byStep("base")}
                selectedCode={config.base}
                onSelect={(code) => setConfig((prev) => ({ ...prev, base: code }))}
              />
            ) : null}

            {activeStep === 1 ? (
              <PhotoEtalaseGrid
                title="Etalase Lauk Utama"
                hint="Dimasak segar setiap hari di dapur Warung TEGUK."
                options={byStep("protein")}
                selectedCode={config.protein}
                onSelect={(code) => setConfig((prev) => ({ ...prev, protein: code }))}
              />
            ) : null}

            {activeStep === 2 ? (
              <PhotoEtalaseGrid
                title="Etalase Sayur & Lauk Pendamping"
                hint="Tambahkan orek tempe, tumis buncis, atau jukut goreng krispi."
                options={byStep("veg")}
                selectedCode={config.veg || "veg_none"}
                onSelect={(code) => setConfig((prev) => ({ ...prev, veg: code }))}
              />
            ) : null}

            {activeStep === 3 ? (
              <div className="space-y-6">
                <PhotoEtalaseGrid
                  title="Pilih Sambal & Siraman"
                  hint="Kunci rasa pedas dan gurih pada piring Anda."
                  options={byStep("sauce")}
                  selectedCode={config.sauce}
                  onSelect={(code) => setConfig((prev) => ({ ...prev, sauce: code }))}
                />
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#141715]">
                    Level Kepedasan
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {byStep("spice").map((opt) => {
                      const active = config.spice === opt.code;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, spice: opt.code }))}
                          className={`flex min-h-14 items-center justify-between gap-2 rounded-[12px] border p-3.5 text-left transition-colors ${
                            active
                              ? "border-[#B42318] bg-[#FCEAE8]"
                              : "border-[#D8DDD6] bg-[#F7F8F6] hover:bg-[#EEF1EC]"
                          }`}
                        >
                          <div>
                            <span className="block text-sm font-semibold text-[#141715]">
                              {opt.name}
                            </span>
                            <span className="block text-xs text-[#4B534D]">{opt.subtitle}</span>
                          </div>
                          {opt.priceDelta > 0 ? (
                            <span className="shrink-0 tabular-nums text-xs font-semibold text-[#B42318]">
                              +{formatRupiah(opt.priceDelta)}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {activeStep === 4 ? (
              <div className="space-y-6">
                <PhotoEtalaseGrid
                  title="Tambahan Telur & Gorengan"
                  hint="Pelengkap khas etalase warteg modern."
                  options={byStep("egg")}
                  selectedCode={config.egg}
                  onSelect={(code) => setConfig((prev) => ({ ...prev, egg: code }))}
                />
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#141715]">
                    Pelengkap &amp; Kerupuk (Bisa Pilih Banyak)
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {byStep("topping").map((opt) => {
                      const active = config.toppings.includes(opt.code);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!opt.isAvailable}
                          onClick={() => toggleTopping(opt.code)}
                          aria-pressed={active}
                          className={`flex min-h-14 items-center justify-between gap-3 rounded-[12px] border p-3.5 text-left transition-colors ${
                            active
                              ? "border-[#1B4D3E] bg-[#E4EFE9]"
                              : "border-[#D8DDD6] bg-[#F7F8F6] hover:bg-[#EEF1EC]"
                          } disabled:opacity-50`}
                        >
                          <div>
                            <span className="block text-sm font-semibold text-[#141715]">
                              {opt.name}
                            </span>
                            <span className="block text-xs text-[#4B534D]">
                              {!opt.isAvailable ? "Stok habis" : opt.subtitle}
                            </span>
                          </div>
                          <span className="shrink-0 tabular-nums text-xs font-semibold text-[#1B4D3E]">
                            +{formatRupiah(opt.priceDelta)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="mt-6 flex items-center justify-between border-t border-[#EEF1EC] pt-4">
              <button
                type="button"
                disabled={activeStep === 0}
                onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                className="min-h-11 rounded-[10px] border border-[#D8DDD6] bg-white px-4 text-xs font-semibold text-[#141715] hover:bg-[#EEF1EC] disabled:opacity-40"
              >
                Langkah Sebelumnya
              </button>
              {activeStep < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep((s) => Math.min(STEPS.length - 1, s + 1))}
                  className="min-h-11 rounded-[10px] bg-[#141715] px-4 text-xs font-semibold text-white hover:bg-[#2A302C]"
                >
                  Langkah Berikutnya
                </button>
              ) : (
                <button
                  type="button"
                  disabled={hasUnavailableSelected}
                  onClick={handleAddToCart}
                  className="min-h-11 rounded-[10px] bg-[#1B4D3E] px-5 text-xs font-semibold text-white hover:bg-[#143B2F] disabled:opacity-50"
                >
                  Selesai &amp; Masuk Keranjang
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Mobile Action Bar */}
      <div className="safe-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-[#D8DDD6] bg-[#F7F8F6] px-4 pt-3 shadow-[0_-8px_24px_rgba(20,23,21,0.08)] lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveCard}
            className="min-h-12 rounded-[10px] border border-[#D8DDD6] bg-white px-3.5 text-xs font-semibold text-[#141715]"
          >
            Simpan
          </button>
          <button
            type="button"
            disabled={hasUnavailableSelected}
            onClick={handleAddToCart}
            className="flex min-h-12 flex-1 items-center justify-between rounded-[10px] bg-[#1B4D3E] px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            <span>Masukkan Keranjang</span>
            <span className="tabular-nums">{formatRupiah(totalPrice)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function PhotoEtalaseGrid({
  title,
  hint,
  options,
  selectedCode,
  onSelect,
}: {
  title: string;
  hint: string;
  options: BuilderComponentDTO[];
  selectedCode: string;
  onSelect: (code: string) => void;
}) {
  return (
    <div>
      <h2 className="font-display text-lg font-semibold text-[#141715]">{title}</h2>
      <p className="mt-0.5 text-xs text-[#4B534D]">{hint}</p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((opt) => {
          const active = selectedCode === opt.code;
          const imgPath =
            typeof opt.visualMeta?.imagePath === "string" &&
            opt.visualMeta.imagePath.startsWith("/")
              ? opt.visualMeta.imagePath
              : "";
          return (
            <button
              key={opt.id}
              type="button"
              disabled={!opt.isAvailable}
              onClick={() => onSelect(opt.code)}
              className={`flex min-h-20 items-center gap-3 rounded-[14px] border p-3 text-left transition-colors ${
                active
                  ? "border-[#1B4D3E] bg-[#E4EFE9]"
                  : "border-[#D8DDD6] bg-[#F7F8F6] hover:bg-[#EEF1EC]"
              } disabled:opacity-50`}
            >
              {imgPath ? (
                <img
                  src={imgPath}
                  alt={opt.name}
                  width={64}
                  height={64}
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-[10px] border border-[#D8DDD6] object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[10px] border border-dashed border-[#C7CFC6] bg-white text-[11px] font-semibold text-[#4B534D]"
                >
                  Polos
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold leading-snug text-[#141715]">
                    {opt.name}
                  </span>
                  <span className="shrink-0 tabular-nums text-xs font-semibold text-[#8C5225]">
                    {opt.priceDelta > 0 ? `+${formatRupiah(opt.priceDelta)}` : "Termasuk"}
                  </span>
                </div>
                <span className="mt-0.5 line-clamp-2 block text-xs text-[#4B534D]">
                  {!opt.isAvailable ? "Stok habis dari dapur" : opt.subtitle}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
