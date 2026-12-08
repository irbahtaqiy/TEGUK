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
    return activeCodes.reduce((sum, code) => sum + (byCode.get(code)?.priceDelta || 0), 0);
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
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-sm font-medium text-[#4B534D]">
          Menyiapkan meja Barista Studio...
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
            Barista Pour Studio
          </h1>
          <p className="mt-0.5 text-xs text-[#4B534D]">
            Geser takaran secara langsung, tuang espresso, dan aduk gelas untuk melihat racikan
            Anda sebelum dipesan.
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
          className="min-h-11 rounded-[10px] border border-[#D8DDD6] bg-white px-3.5 text-xs font-semibold text-[#141715] hover:bg-[#EEF1EC]"
        >
          Reset Racikan
        </button>
      </div>

      {/* Barista's Pick Presets */}
      <section aria-label="Resep favorit barista" className="mt-4">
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
        {/* Interactive Physics Glass & Live Sliders */}
        <aside className="rounded-[16px] border border-[#D8DDD6] bg-white p-5 lg:sticky lg:top-20 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#1B4D3E]">Pratinjau Gelas Aktif</p>
              <p className="font-display text-lg font-semibold text-[#141715]">
                {config.customName?.trim() || "Racikan Kopi Anda"}
              </p>
            </div>
            <p className="tabular-nums text-lg font-semibold text-[#8C5225]">
              {formatRupiah(totalPrice)}
            </p>
          </div>

          <div className="my-3 flex flex-col items-center rounded-[14px] border border-[#EEF1EC] bg-[#F7F8F6] py-3">
            <CoffeeGlassCanvas
              config={config}
              componentsByCode={byCode}
              pourTrigger={pourTrigger}
              stirTrigger={stirTrigger}
            />

            {/* Direct Tactile Action Buttons on the Glass */}
            <div className="mt-3 flex flex-wrap justify-center gap-2 px-3">
              <button
                type="button"
                onClick={() => setPourTrigger((n) => n + 1)}
                className="min-h-10 rounded-full border border-[#D8DDD6] bg-white px-3.5 text-xs font-semibold text-[#141715] transition-colors hover:border-[#8C5225] hover:bg-[#F5EBE1]"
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
                className={`min-h-10 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  config.stirred
                    ? "bg-[#1B4D3E] text-white"
                    : "border border-[#D8DDD6] bg-white text-[#141715] hover:bg-[#E4EFE9]"
                }`}
              >
                {config.stirred ? "Pisahkan Lapisan" : "Aduk Gelas"}
              </button>
            </div>
          </div>

          {/* 1:1 Continuous Interactive Sliders */}
          <div className="mb-4 space-y-3 rounded-[14px] border border-[#D8DDD6] bg-[#F7F8F6] p-3.5">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#141715]">
                <label htmlFor="slider-shot">Kekuatan Espresso</label>
                <span className="tabular-nums text-[#8C5225]">{shotIndex} Shot</span>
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
                    val === 1 ? "shot_single" : val === 3 ? "shot_triple" : "shot_double";
                  updateConfig({ shot: code }, true);
                }}
                className="teguk-slider mt-1.5 w-full"
              />
            </div>

            {!isBlack ? (
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#141715]">
                  <label htmlFor="slider-milk">Rasio Susu / Mixer</label>
                  <span className="tabular-nums text-[#1B4D3E]">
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
                  className="teguk-slider mt-1.5 w-full"
                />
              </div>
            ) : null}

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#141715]">
                <label htmlFor="slider-sweet">Level Kemanisan</label>
                <span className="tabular-nums text-[#8C5225]">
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
                className="teguk-slider mt-1.5 w-full"
              />
            </div>
          </div>

          <TasteProfileRadar
            metrics={taste.metrics}
            sensorySummary={taste.sensorySummary}
            kcal={taste.totalKcal}
          />

          <div className="mt-4 space-y-2.5">
            <div>
              <label
                htmlFor="coffee-recipe-name"
                className="block text-xs font-semibold text-[#141715]"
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

        {/* Step Controls */}
        <section className="space-y-4 lg:col-span-7">
          <div
            role="tablist"
            aria-label="Langkah racik kopi"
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

          {constraintNote ? (
            <div
              role="status"
              className="rounded-[12px] border border-[#8C5225]/40 bg-[#F5EBE1] px-4 py-2.5 text-xs font-medium text-[#141715]"
            >
              Penyesuaian otomatis: {constraintNote}
            </div>
          ) : null}

          <div className="rounded-[16px] border border-[#D8DDD6] bg-white p-5">
            {activeStep === 0 ? (
              <div className="space-y-6">
                <OptionGroup
                  title="Pilih Gelas & Suhu Sajian"
                  hint="Menentukan jenis gelas kaca dingin atau cangkir stoneware panas."
                  options={byStep("vessel")}
                  selectedCode={config.vessel}
                  onSelect={(code) => updateConfig({ vessel: code }, true)}
                />
                <OptionGroup
                  title="Pilih Biji Kopi Nusantara"
                  hint="Mengubah karakter aroma, body, dan tingkat keasaman."
                  options={byStep("bean")}
                  selectedCode={config.bean}
                  isDisabled={(c) => isHot && Boolean(c.visualMeta.icedOnly)}
                  disabledReason="Khusus dingin"
                  onSelect={(code) => updateConfig({ bean: code }, true)}
                />
              </div>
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
                hint="Gunakan slider Level Kemanisan di panel gelas untuk mengatur takaran 0% hingga 100%."
                options={byStep("syrup")}
                selectedCode={config.syrup}
                onSelect={(code) => updateConfig({ syrup: code })}
              />
            ) : null}

            {activeStep === 3 ? (
              <div className="space-y-6">
                {!isHot ? (
                  <OptionGroup
                    title="Takaran Es Batu"
                    hint="Kubus es langsung terlihat di gelas Anda."
                    options={byStep("ice")}
                    selectedCode={config.ice}
                    onSelect={(code) => updateConfig({ ice: code })}
                  />
                ) : (
                  <div className="rounded-[12px] border border-[#D8DDD6] bg-[#F7F8F6] p-3.5 text-xs text-[#4B534D]">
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
      <h2 className="font-display text-lg font-semibold text-[#141715]">{title}</h2>
      <p className="mt-0.5 text-xs text-[#4B534D]">{hint}</p>
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
              className={`flex min-h-16 items-start justify-between gap-3 rounded-[12px] border p-3.5 text-left transition-colors ${
                active
                  ? "border-[#1B4D3E] bg-[#E4EFE9]"
                  : "border-[#D8DDD6] bg-[#F7F8F6] hover:bg-[#EEF1EC]"
              } disabled:opacity-50`}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                {opt.visualHex !== "transparent" ? (
                  <span
                    className="mt-1 h-4 w-4 shrink-0 rounded-full border border-[#141715]/20"
                    style={{ backgroundColor: opt.visualHex }}
                    aria-hidden="true"
                  />
                ) : null}
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-[#141715]">
                    {opt.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-[#4B534D]">
                    {outOfStock
                      ? "Stok habis dari bar"
                      : constrained
                        ? disabledReason
                        : opt.subtitle}
                  </span>
                </div>
              </div>
              <span className="shrink-0 tabular-nums text-xs font-semibold text-[#8C5225]">
                {opt.priceDelta > 0 ? `+${formatRupiah(opt.priceDelta)}` : "Termasuk"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
