"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CoffeeGlassCanvas,
  computeCoffeeTaste,
  TasteProfileRadar,
} from "@/components/builders/CoffeeGlassCanvas";
import { useTableCart } from "@/lib/client/cart-store";
import { formatRupiah } from "@/lib/format";
import type {
  BuilderComponentDTO,
  BuilderPresetDTO,
  CoffeeRecipeConfig,
} from "@/lib/types";

const STEPS = [
  { key: "vessel", label: "1. Gelas & Biji" },
  { key: "milk", label: "2. Susu & Mixer" },
  { key: "syrup", label: "3. Pemanis & Rasa" },
  { key: "finish", label: "4. Es & Topping" },
] as const;

const DEFAULT_CONFIG: CoffeeRecipeConfig = {
  vessel: "vessel_iced_reg",
  bean: "bean_house",
  shot: "shot_double",
  milk: "milk_fresh",
  milkRatio: "BALANCED",
  milkRatioPct: 60,
  syrup: "syrup_aren",
  sweetness: "sweet_75",
  sweetnessPct: 75,
  ice: "ice_normal",
  finishing: "finish_none",
  stirred: false,
  customName: "",
};

function pctToSweetCode(pct: number): string {
  if (pct <= 10) return "sweet_0";
  if (pct <= 35) return "sweet_25";
  if (pct <= 60) return "sweet_50";
  if (pct <= 85) return "sweet_75";
  return "sweet_100";
}

function pctToMilkRatio(pct: number): "LIGHT" | "BALANCED" | "CREAMY" {
  if (pct < 40) return "LIGHT";
  if (pct > 70) return "CREAMY";
  return "BALANCED";
}

export function CoffeeBuilderClient({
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
  const [config, setConfig] = useState<CoffeeRecipeConfig>(DEFAULT_CONFIG);
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [constraintNote, setConstraintNote] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [pourTrigger, setPourTrigger] = useState(1);
  const [stirTrigger, setStirTrigger] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch("/api/catalog");
        if (!res.ok) throw new Error("Gagal memuat bahan Barista Studio.");
        const data = await res.json();
        if (!active) return;
        setComponents(
          (data.components || []).filter(
            (c: BuilderComponentDTO) => c.builderType === "COFFEE"
          )
        );
        setPresets(
          (data.presets || []).filter(
            (p: BuilderPresetDTO) => p.builderType === "COFFEE"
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

  const vesselComp = byCode.get(config.vessel);
  const isHot = (vesselComp?.visualMeta.temp as string) === "HOT";
  const milkComp = byCode.get(config.milk);
  const isBlack = Boolean(milkComp?.visualMeta.isBlack);

  function updateConfig(patch: Partial<CoffeeRecipeConfig>, triggerPour = false) {
    setConstraintNote(null);
    if (triggerPour) setPourTrigger((n) => n + 1);
    setConfig((prev) => {
      const next: CoffeeRecipeConfig = { ...prev, ...patch };
      const nextVessel = byCode.get(next.vessel);
      const nextIsHot = (nextVessel?.visualMeta.temp as string) === "HOT";

      const adjusted: string[] = [];
      if (nextIsHot) {
        if (next.ice !== "ice_none") next.ice = "ice_none";
        if (byCode.get(next.bean)?.visualMeta.icedOnly) {
          next.bean = "bean_house";
          adjusted.push("Cold Brew dialihkan ke House Blend untuk cangkir panas");
        }
        if (byCode.get(next.milk)?.visualMeta.icedOnly) {
          next.milk = "milk_fresh";
          adjusted.push("Mixer dingin dialihkan ke Susu Segar");
        }
        if (byCode.get(next.finishing)?.visualMeta.icedOnly) {
          next.finishing = "finish_microfoam";
          adjusted.push("Topping dingin dialihkan ke Microfoam panas");
        }
      }

      if (
        byCode.get(next.milk)?.visualMeta.isBlack &&
        byCode.get(next.finishing)?.visualMeta.requiresMilk
      ) {
        next.finishing = "finish_none";
        adjusted.push("Microfoam dinonaktifkan karena pilihan Tanpa Susu");
      }

      if (adjusted.length > 0) {
        setConstraintNote(`${adjusted.join(". ")}.`);
      }
      return next;
    });
  }

  function applyPreset(preset: BuilderPresetDTO) {
    const map = preset.componentCodes;
    setConstraintNote(null);
    setPourTrigger((n) => n + 1);
    const ratioPct = typeof map.milkRatioPct === "number" ? map.milkRatioPct : 60;
    const sweetPct = typeof map.sweetnessPct === "number" ? map.sweetnessPct : 75;
    setConfig({
      vessel: (map.vessel as string) || DEFAULT_CONFIG.vessel,
      bean: (map.bean as string) || DEFAULT_CONFIG.bean,
      shot: (map.shot as string) || DEFAULT_CONFIG.shot,
      milk: (map.milk as string) || DEFAULT_CONFIG.milk,
      milkRatio: pctToMilkRatio(ratioPct),
      milkRatioPct: ratioPct,
      syrup: (map.syrup as string) || DEFAULT_CONFIG.syrup,
      sweetness: (map.sweetness as string) || pctToSweetCode(sweetPct),
      sweetnessPct: sweetPct,
      ice: (map.ice as string) || DEFAULT_CONFIG.ice,
      finishing: (map.finishing as string) || DEFAULT_CONFIG.finishing,
      stirred: false,
      customName: preset.name,
    });
  }

  const totalPrice = useMemo(() => {
    const activeCodes = [
      config.vessel,
      config.bean,
      config.shot,
      config.milk,
      config.syrup,
      config.sweetness,
      isHot ? "ice_none" : config.ice,
      config.finishing,
    ];
    return activeCodes.reduce(
      (sum, code) => sum + (byCode.get(code)?.priceDelta || 0),
      0
    );
  }, [byCode, config, isHot]);

  const taste = useMemo(
    () => computeCoffeeTaste(config, byCode),
    [config, byCode]
  );

  const summaryLines = useMemo(() => {
    const list = [
      byCode.get(config.vessel)?.name,
      byCode.get(config.bean)?.name,
      byCode.get(config.shot)?.name,
      byCode.get(config.milk)?.name,
      config.syrup !== "syrup_none" ? byCode.get(config.syrup)?.name : null,
      `Manis ${config.sweetnessPct ?? 75}%`,
      !isHot ? byCode.get(config.ice)?.name : null,
      config.finishing !== "finish_none" ? byCode.get(config.finishing)?.name : null,
      config.stirred ? "Aduk rata" : null,
    ];
    return list.filter(Boolean) as string[];
  }, [byCode, config, isHot]);

  const hasUnavailableSelected = useMemo(() => {
    const codes = [
      config.vessel,
      config.bean,
      config.shot,
      config.milk,
      config.syrup,
      config.sweetness,
      isHot ? "ice_none" : config.ice,
      config.finishing,
    ];
    return codes.some((code) => {
      const comp = byCode.get(code);
      return comp ? !comp.isAvailable : false;
    });
  }, [byCode, config, isHot]);

  function handleSaveCard() {
    const cleanName = config.customName?.trim() || "Racikan Kopi TEGUK";
    saveRecipeCard({
      id: `coffee-${Date.now()}`,
      builderType: "COFFEE",
      name: cleanName,
      createdAt: new Date().toISOString(),
      estimatedPrice: totalPrice,
      summary: summaryLines.join(" · "),
      coffeeConfig: { ...config, customName: cleanName },
    });
    setFeedbackMsg(`Kartu resep "${cleanName}" tersimpan di menu meja Anda.`);
  }

  function handleAddToCart() {
    if (hasUnavailableSelected) return;
    const cleanName = config.customName?.trim() || undefined;
    addItem({
      clientId: `custom-coffee-${Date.now()}`,
      itemType: "CUSTOM_COFFEE",
      station: "BARISTA",
      title: cleanName
        ? `Racik Kopi: ${cleanName}`
        : `Racik Kopi (${byCode.get(config.bean)?.name || "House Blend"})`,
      customRecipeName: cleanName,
      unitPrice: totalPrice,
      quantity: 1,
      summaryLines,
      coffeeConfig: { ...config, customName: cleanName },
    });
    router.push(
      `/m/${encodeURIComponent(tableCode)}?t=${encodeURIComponent(tableToken)}`
    );
  }

  const menuHref = `/m/${encodeURIComponent(tableCode)}?t=${encodeURIComponent(tableToken)}`;
  const shotIndex =
    config.shot === "shot_single" ? 1 : config.shot === "shot_triple" ? 3 : 2;

  if (loading) {
    return (
      <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8">
        <p className="text-sm font-medium text-[#4B4F48]">
          Menyiapkan meja Barista Pour Studio...
        </p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8">
        <div className="border border-[#A61E14] bg-[#FAE6E4] p-5 text-sm text-[#A61E14]">
          {errorMsg}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-28 pt-6 sm:px-8 lg:pb-14">
      {/* Architectural Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#CFC8BA] pb-5">
        <div>
          <Link
            href={menuHref}
            className="nav-link-draw inline-flex min-h-9 items-center text-xs font-semibold text-[#1B4D3E]"
          >
            Kembali ke Menu Meja
          </Link>
          <h1 className="mt-1 font-display text-[clamp(1.8rem,3.6vw,2.7rem)] font-medium leading-[1.06] text-[#181A17]">
            Barista Pour Studio
          </h1>
          <p className="mt-1 text-sm text-[#4B4F48]">
            Atur rasio shot, susu nabati, gula aren, lalu usap gelas untuk
            mengaduk lapisan secara langsung.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setConfig({ ...DEFAULT_CONFIG, customName: "" });
            setPourTrigger((n) => n + 1);
            setActiveStep(0);
            setConstraintNote(null);
          }}
          className="press-tactile min-h-11 rounded-[6px] border border-[#CFC8BA] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#181A17] hover:bg-[#E3DDD2]"
        >
          Reset Racikan
        </button>
      </div>

      {/* Barista's Pick Presets Strip */}
      <section aria-label="Resep favorit barista" className="mt-5">
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="press-tactile min-h-14 shrink-0 border border-[#CFC8BA] bg-[#FAF8F4] px-4 py-2 text-left hover:border-[#1B4D3E] hover:bg-[#DDE9E2]"
            >
              <span className="block text-xs font-semibold text-[#181A17]">
                {preset.name}
              </span>
              <span className="mt-0.5 block max-w-52 truncate text-[11px] text-[#4B4F48]">
                {preset.tagline}
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left 5 Cols: Dark Backlit Espresso-Bar Stage (Sticky) */}
        <aside className="dark-surface bg-[#141A17] p-5 text-[#EFEBE3] sm:p-6 lg:sticky lg:top-20 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono-spec text-[11px] uppercase tracking-[0.12em] text-[#E8B87E]">
                Live Bar Stage
              </p>
              <p className="mt-0.5 truncate font-display text-xl font-medium text-[#EFEBE3]">
                {config.customName?.trim() || "Racikan Kopi Anda"}
              </p>
            </div>
            <p className="font-mono-spec shrink-0 text-lg font-medium text-[#E8B87E]">
              {formatRupiah(totalPrice)}
            </p>
          </div>

          <div className="mt-4">
            <CoffeeGlassCanvas
              config={config}
              componentsByCode={byCode}
              pourTrigger={pourTrigger}
              stirTrigger={stirTrigger}
              onUserStir={(stirred) =>
                setConfig((prev) =>
                  prev.stirred === stirred ? prev : { ...prev, stirred }
                )
              }
            />
          </div>

          {/* Direct Tactile Studio Triggers */}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPourTrigger((n) => n + 1)}
              className="press-tactile min-h-11 rounded-[6px] border border-[#EFEBE3]/25 bg-transparent px-3 text-xs font-semibold text-[#EFEBE3] hover:border-[#E8B87E] hover:text-[#E8B87E]"
            >
              Tuang Espresso
            </button>
            <button
              type="button"
              onClick={() => {
                setStirTrigger((n) => n + 1);
                setConfig((prev) => ({ ...prev, stirred: !prev.stirred }));
              }}
              aria-pressed={Boolean(config.stirred)}
              className={`press-tactile min-h-11 rounded-[6px] px-3 text-xs font-semibold ${
                config.stirred
                  ? "bg-[#E8B87E] text-[#141A17]"
                  : "border border-[#EFEBE3]/25 bg-[#1E2722] text-[#EFEBE3] hover:border-[#EFEBE3]/50"
              }`}
            >
              {config.stirred ? "Pisahkan Lapisan" : "Aduk Gelas"}
            </button>
          </div>

          {/* 1:1 Continuous Tactile Sliders right inside the dark console */}
          <div className="mt-5 space-y-4 border-t border-[#EFEBE3]/14 pt-4">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#EFEBE3]">
                <label htmlFor="slider-shot">Kekuatan Espresso</label>
                <span className="font-mono-spec text-[#E8B87E]">
                  {shotIndex} Shot
                </span>
              </div>
              <input
                id="slider-shot"
                type="range"
                min={1}
                max={3}
                step={1}
                value={shotIndex}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  const code =
                    val === 1
                      ? "shot_single"
                      : val === 3
                        ? "shot_triple"
                        : "shot_double";
                  updateConfig({ shot: code }, true);
                }}
                className="teguk-slider mt-2 w-full"
              />
            </div>

            {!isBlack ? (
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#EFEBE3]">
                  <label htmlFor="slider-milk">Rasio Susu / Mixer</label>
                  <span className="font-mono-spec text-[#C4D0C7]">
                    {config.milkRatioPct ?? 60}%
                  </span>
                </div>
                <input
                  id="slider-milk"
                  type="range"
                  min={20}
                  max={90}
                  step={5}
                  value={config.milkRatioPct ?? 60}
                  onChange={(e) => {
                    const pct = Number(e.target.value);
                    updateConfig({
                      milkRatioPct: pct,
                      milkRatio: pctToMilkRatio(pct),
                    });
                  }}
                  className="teguk-slider mt-2 w-full"
                />
              </div>
            ) : null}

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#EFEBE3]">
                <label htmlFor="slider-sweet">Level Kemanisan</label>
                <span className="font-mono-spec text-[#E8B87E]">
                  {config.sweetnessPct ?? 75}%
                </span>
              </div>
              <input
                id="slider-sweet"
                type="range"
                min={0}
                max={100}
                step={5}
                value={config.sweetnessPct ?? 75}
                onChange={(e) => {
                  const pct = Number(e.target.value);
                  updateConfig({
                    sweetnessPct: pct,
                    sweetness: pctToSweetCode(pct),
                  });
                }}
                className="teguk-slider mt-2 w-full"
              />
            </div>
          </div>

          <div className="mt-5">
            <TasteProfileRadar
              metrics={taste.metrics}
              sensorySummary={taste.sensorySummary}
              kcal={taste.totalKcal}
            />
          </div>

          {/* Recipe Naming & Checkout Actions */}
          <div className="mt-5 space-y-3 border-t border-[#EFEBE3]/14 pt-4">
            <div>
              <label
                htmlFor="coffee-recipe-name"
                className="block text-xs font-medium text-[#C4D0C7]"
              >
                Nama racikan Anda (opsional)
              </label>
              <input
                id="coffee-recipe-name"
                type="text"
                maxLength={48}
                value={config.customName || ""}
                onChange={(e) => updateConfig({ customName: e.target.value })}
                placeholder="Contoh: Aren Oat Pagi"
                className="mt-1.5 min-h-11 w-full rounded-[6px] border border-[#EFEBE3]/20 bg-[#1D2621] px-3 text-sm text-[#EFEBE3] placeholder:text-[#9AA79F]"
              />
            </div>

            {feedbackMsg ? (
              <p
                role="status"
                className="border border-[#E8B87E]/50 bg-[#1E2E26] px-3 py-2 text-xs font-medium text-[#E8B87E]"
              >
                {feedbackMsg}
              </p>
            ) : null}

            <div className="hidden gap-2.5 lg:flex">
              <button
                type="button"
                onClick={handleSaveCard}
                className="press-tactile min-h-12 flex-1 rounded-[6px] border border-[#EFEBE3]/25 bg-transparent px-3 text-xs font-semibold text-[#EFEBE3] hover:bg-[#EFEBE3]/10"
              >
                Simpan Resep
              </button>
              <button
                type="button"
                disabled={hasUnavailableSelected}
                onClick={handleAddToCart}
                className="press-tactile min-h-12 flex-[1.5] rounded-[6px] bg-[#EFEBE3] px-4 text-sm font-semibold text-[#141A17] hover:bg-[#E3DDD2] disabled:opacity-50"
              >
                Masukkan Keranjang
              </button>
            </div>
          </div>
        </aside>

        {/* Right 7 Cols: Open Architectural Barista Tasting Sheet */}
        <section className="space-y-6 lg:col-span-7">
          <div
            role="tablist"
            aria-label="Langkah racik kopi"
            className="flex gap-6 overflow-x-auto border-b border-[#CFC8BA]"
          >
            {STEPS.map((step, idx) => (
              <button
                key={step.key}
                type="button"
                role="tab"
                aria-selected={activeStep === idx}
                onClick={() => setActiveStep(idx)}
                className={`min-h-12 shrink-0 border-b-2 pb-3 text-sm font-semibold transition-colors ${
                  activeStep === idx
                    ? "border-[#181A17] text-[#181A17]"
                    : "border-transparent text-[#4B4F48] hover:text-[#181A17]"
                }`}
              >
                {step.label}
              </button>
            ))}
          </div>

          {constraintNote ? (
            <div
              role="status"
              className="border border-[#8B4519]/40 bg-[#F3E6DA] px-4 py-3 text-xs font-medium text-[#181A17]"
            >
              Penyesuaian otomatis: {constraintNote}
            </div>
          ) : null}

          <div className="space-y-8">
            {activeStep === 0 ? (
              <>
                <OptionGroup
                  title="Pilih Gelas & Suhu Sajian"
                  hint="Menentukan gelas borosilicate dingin atau cangkir stoneware panas."
                  options={byStep("vessel")}
                  selectedCode={config.vessel}
                  onSelect={(code) => updateConfig({ vessel: code }, true)}
                />
                <OptionGroup
                  title="Pilih Biji Kopi Nusantara"
                  hint="Mengubah profil aroma, ketebalan body, dan tingkat keasaman."
                  options={byStep("bean")}
                  selectedCode={config.bean}
                  isDisabled={(c) => isHot && Boolean(c.visualMeta.icedOnly)}
                  disabledReason="Khusus dingin"
                  onSelect={(code) => updateConfig({ bean: code }, true)}
                />
              </>
            ) : null}

            {activeStep === 1 ? (
              <OptionGroup
                title="Pilih Susu atau Mixer"
                hint="Tersedia Susu Segar, Oat & Almond nabati ramah laktosa, hingga Perasan Jeruk Coldbrew."
                options={byStep("milk")}
                selectedCode={config.milk}
                isDisabled={(c) => isHot && Boolean(c.visualMeta.icedOnly)}
                disabledReason="Khusus dingin"
                onSelect={(code) => updateConfig({ milk: code }, true)}
              />
            ) : null}

            {activeStep === 2 ? (
              <OptionGroup
                title="Pilih Pemanis & Karakter Rasa"
                hint="Gunakan slider Level Kemanisan di meja bar untuk takaran presisi 0% hingga 100%."
                options={byStep("syrup")}
                selectedCode={config.syrup}
                onSelect={(code) => updateConfig({ syrup: code })}
              />
            ) : null}

            {activeStep === 3 ? (
              <>
                {!isHot ? (
                  <OptionGroup
                    title="Takaran Es Batu"
                    hint="Kubus es langsung terapung dan bergoyang di dalam gelas Anda."
                    options={byStep("ice")}
                    selectedCode={config.ice}
                    onSelect={(code) => updateConfig({ ice: code })}
                  />
                ) : (
                  <div className="border border-[#CFC8BA] bg-[#FAF8F4] p-4 text-sm text-[#4B4F48]">
                    Cangkir panas aktif, sehingga opsi es batu dinonaktifkan otomatis.
                  </div>
                )}
                <OptionGroup
                  title="Topping & Foam"
                  hint="Tambahkan Coffee Jelly kenyal di dasar gelas atau Sea Salt Cold Foam di puncak."
                  options={byStep("finishing")}
                  selectedCode={config.finishing}
                  isDisabled={(c) =>
                    (isHot && Boolean(c.visualMeta.icedOnly)) ||
                    (isBlack && Boolean(c.visualMeta.requiresMilk))
                  }
                  disabledReason="Tidak cocok dengan pilihan saat ini"
                  onSelect={(code) => updateConfig({ finishing: code })}
                />
              </>
            ) : null}

            <div className="flex items-center justify-between border-t border-[#CFC8BA] pt-5">
              <button
                type="button"
                disabled={activeStep === 0}
                onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                className="press-tactile min-h-11 rounded-[6px] border border-[#CFC8BA] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#181A17] hover:bg-[#E3DDD2] disabled:opacity-40"
              >
                Langkah Sebelumnya
              </button>
              {activeStep < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setActiveStep((s) => Math.min(STEPS.length - 1, s + 1))
                  }
                  className="press-tactile min-h-11 rounded-[6px] bg-[#181A17] px-5 text-xs font-semibold text-[#EFEBE3] hover:bg-[#1B4D3E]"
                >
                  Langkah Berikutnya
                </button>
              ) : (
                <button
                  type="button"
                  disabled={hasUnavailableSelected}
                  onClick={handleAddToCart}
                  className="press-tactile min-h-11 rounded-[6px] bg-[#1B4D3E] px-5 text-xs font-semibold text-white hover:bg-[#13392D] disabled:opacity-50"
                >
                  Selesai &amp; Masuk Keranjang
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Mobile Frosted Bar */}
      <div className="floating-glass-bar safe-bottom-bar fixed inset-x-0 bottom-0 z-30 px-5 pt-3 lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveCard}
            className="press-tactile min-h-12 rounded-[6px] border border-[#EFEBE3]/30 bg-transparent px-3.5 text-xs font-semibold text-[#EFEBE3]"
          >
            Simpan
          </button>
          <button
            type="button"
            disabled={hasUnavailableSelected}
            onClick={handleAddToCart}
            className="press-tactile flex min-h-12 flex-1 items-center justify-between rounded-[6px] bg-[#EFEBE3] px-4 text-sm font-semibold text-[#162922] disabled:opacity-50"
          >
            <span>Masukkan Keranjang</span>
            <span className="font-mono-spec text-[#8B4519]">
              {formatRupiah(totalPrice)}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

function OptionGroup({
  title,
  hint,
  options,
  selectedCode,
  onSelect,
  isDisabled,
  disabledReason,
}: {
  title: string;
  hint: string;
  options: BuilderComponentDTO[];
  selectedCode: string;
  onSelect: (code: string) => void;
  isDisabled?: (c: BuilderComponentDTO) => boolean;
  disabledReason?: string;
}) {
  return (
    <div>
      <h2 className="font-display text-xl font-medium text-[#181A17]">
        {title}
      </h2>
      <p className="mt-1 text-sm text-[#4B4F48]">{hint}</p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((opt) => {
          const active = selectedCode === opt.code;
          const outOfStock = !opt.isAvailable;
          const constrained = isDisabled ? isDisabled(opt) : false;
          const disabled = outOfStock || constrained;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(opt.code)}
              className={`press-tactile flex min-h-20 items-start justify-between gap-3 border p-4 text-left ${
                active
                  ? "border-[#1B4D3E] bg-[#DDE9E2]"
                  : "border-[#CFC8BA] bg-[#FAF8F4] hover:border-[#181A17]/40 hover:bg-[#E3DDD2]/55"
              } disabled:opacity-45`}
            >
              <div className="flex min-w-0 items-start gap-3">
                {opt.visualHex !== "transparent" ? (
                  <span
                    className="mt-1 h-4 w-4 shrink-0 border border-[#181A17]/25"
                    style={{ backgroundColor: opt.visualHex }}
                    aria-hidden="true"
                  />
                ) : null}
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-[#181A17]">
                    {opt.name}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#4B4F48]">
                    {outOfStock
                      ? "Stok habis dari bar"
                      : constrained
                        ? disabledReason
                        : opt.subtitle}
                  </span>
                </div>
              </div>
              <span className="font-mono-spec shrink-0 text-xs font-medium text-[#8B4519]">
                {opt.priceDelta > 0
                  ? `+${formatRupiah(opt.priceDelta)}`
                  : "Termasuk"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
