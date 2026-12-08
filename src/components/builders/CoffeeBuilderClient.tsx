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
  { key: "vessel", label: "1. Gelas & Suhu" },
  { key: "bean", label: "2. Biji & Shot" },
  { key: "milk", label: "3. Susu & Rasio" },
  { key: "syrup", label: "4. Sirup & Manis" },
  { key: "finish", label: "5. Es & Finishing" },
] as const;

const DEFAULT_CONFIG: CoffeeRecipeConfig = {
  vessel: "vessel_iced_reg",
  bean: "bean_house",
  shot: "shot_double",
  milk: "milk_fresh",
  milkRatio: "BALANCED",
  syrup: "syrup_aren",
  sweetness: "sweet_75",
  ice: "ice_normal",
  finishing: "finish_none",
  customName: "",
};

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

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch("/api/catalog");
        if (!res.ok) throw new Error("Gagal memuat bahan Lab Racik Kopi.");
        const data = await res.json();
        if (!active) return;
        const coffeeComps = (data.components || []).filter(
          (c: BuilderComponentDTO) => c.builderType === "COFFEE"
        );
        const coffeePresets = (data.presets || []).filter(
          (p: BuilderPresetDTO) => p.builderType === "COFFEE"
        );
        setComponents(coffeeComps);
        setPresets(coffeePresets);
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
  const isSparkling = Boolean(milkComp?.visualMeta.isSparkling);

  function updateConfig(patch: Partial<CoffeeRecipeConfig>) {
    setConstraintNote(null);
    setConfig((prev) => {
      const next: CoffeeRecipeConfig = { ...prev, ...patch };
      const nextVessel = byCode.get(next.vessel);
      const nextIsHot = (nextVessel?.visualMeta.temp as string) === "HOT";

      const adjusted: string[] = [];
      if (nextIsHot) {
        if (next.ice !== "ice_none") {
          next.ice = "ice_none";
        }
        const nextBean = byCode.get(next.bean);
        if (nextBean?.visualMeta.icedOnly) {
          next.bean = "bean_house";
          adjusted.push("Cold Brew dialihkan ke House Blend untuk cangkir panas");
        }
        const nextMilk = byCode.get(next.milk);
        if (nextMilk?.visualMeta.icedOnly) {
          next.milk = "milk_fresh";
          adjusted.push("Soda Tonic dialihkan ke Susu Segar untuk cangkir panas");
        }
        const nextFinish = byCode.get(next.finishing);
        if (nextFinish?.visualMeta.icedOnly) {
          next.finishing = "finish_microfoam";
          adjusted.push("Cold Foam dialihkan ke Microfoam panas");
        }
      }

      const finalMilk = byCode.get(next.milk);
      const finalFinish = byCode.get(next.finishing);
      if (finalMilk?.visualMeta.isBlack && finalFinish?.visualMeta.requiresMilk) {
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
    setConfig({
      vessel: (map.vessel as string) || DEFAULT_CONFIG.vessel,
      bean: (map.bean as string) || DEFAULT_CONFIG.bean,
      shot: (map.shot as string) || DEFAULT_CONFIG.shot,
      milk: (map.milk as string) || DEFAULT_CONFIG.milk,
      milkRatio: "BALANCED",
      syrup: (map.syrup as string) || DEFAULT_CONFIG.syrup,
      sweetness: (map.sweetness as string) || DEFAULT_CONFIG.sweetness,
      ice: (map.ice as string) || DEFAULT_CONFIG.ice,
      finishing: (map.finishing as string) || DEFAULT_CONFIG.finishing,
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
      byCode.get(config.sweetness)?.name,
      !isHot ? byCode.get(config.ice)?.name : null,
      config.finishing !== "finish_none" ? byCode.get(config.finishing)?.name : null,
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
    const cleanName = config.customName?.trim() || "Racikan Kopi Kala";
    saveRecipeCard({
      id: `coffee-${Date.now()}`,
      builderType: "COFFEE",
      name: cleanName,
      createdAt: new Date().toISOString(),
      estimatedPrice: totalPrice,
      summary: summaryLines.join(" · "),
      coffeeConfig: { ...config, customName: cleanName },
    });
    setFeedbackMsg(`Kartu resep "${cleanName}" disimpan di menu meja Anda.`);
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

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-sm font-medium text-[#5C4D42]">
          Menyiapkan meja kerja Lab Racik Kopi...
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
            className="inline-flex min-h-9 items-center text-xs font-semibold text-[#A84A14] hover:underline"
          >
            Kembali ke Menu Meja
          </Link>
          <h1 className="mt-1 font-display text-[clamp(1.6rem,3.4vw,2.3rem)] font-semibold leading-tight text-[#1E1611]">
            Lab Racik Kopi
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setConfig({ ...DEFAULT_CONFIG, customName: "" });
            setActiveStep(0);
            setConstraintNote(null);
          }}
          className="min-h-11 rounded-[10px] border border-[#D6C8B6] bg-white px-3.5 text-xs font-semibold text-[#1E1611] hover:bg-[#EFE8DC]"
        >
          Reset ke Standar
        </button>
      </div>

      {/* Barista's Pick Presets */}
      <section aria-label="Resep cepat rekomendasi barista" className="mt-4">
        <p className="text-xs font-semibold text-[#5C4D42]">
          Mulai cepat dari rekomendasi Barista (tetap bisa diubah):
        </p>
        <div className="mt-2 flex gap-2.5 overflow-x-auto pb-1">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="min-h-14 shrink-0 rounded-[12px] border border-[#E2D7C8] bg-white px-3.5 py-2 text-left transition-colors hover:border-[#A84A14] hover:bg-[#F6E7DC]"
            >
              <span className="block text-xs font-semibold text-[#1E1611]">
                {preset.name}
              </span>
              <span className="mt-0.5 block max-w-52 truncate text-[11px] text-[#5C4D42]">
                {preset.tagline}
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Sticky Visual Cup & Taste Profile Column */}
        <aside className="rounded-[16px] border border-[#E2D7C8] bg-white p-5 lg:sticky lg:top-20 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#5C4D42]">Pratinjau Gelas</p>
              <p className="font-display text-lg font-semibold text-[#1E1611]">
                {config.customName?.trim() || "Racikan Kopi Anda"}
              </p>
            </div>
            <p className="tabular-nums text-lg font-semibold text-[#A84A14]">
              {formatRupiah(totalPrice)}
            </p>
          </div>

          <div className="my-3 flex justify-center rounded-[14px] bg-[#FAF6F0] py-3">
            <CoffeeGlassCanvas config={config} componentsByCode={byCode} />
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
                className="block text-xs font-semibold text-[#1E1611]"
              >
                Beri nama racikan ini (opsional)
              </label>
              <input
                id="coffee-recipe-name"
                type="text"
                maxLength={48}
                value={config.customName || ""}
                onChange={(e) => updateConfig({ customName: e.target.value })}
                placeholder="Contoh: Aren Oat Pagi"
                className="mt-1 min-h-11 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 text-sm text-[#1E1611]"
              />
            </div>

            {feedbackMsg ? (
              <p
                role="status"
                className="rounded-[10px] border border-[#245B3F] bg-[#E3F0E8] px-3 py-2 text-xs font-semibold text-[#245B3F]"
              >
                {feedbackMsg}
              </p>
            ) : null}

            <div className="hidden gap-2.5 lg:flex">
              <button
                type="button"
                onClick={handleSaveCard}
                className="min-h-12 flex-1 rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 text-xs font-semibold text-[#1E1611] hover:bg-[#EFE8DC]"
              >
                Simpan Kartu Resep
              </button>
              <button
                type="button"
                disabled={hasUnavailableSelected}
                onClick={handleAddToCart}
                className="min-h-12 flex-[1.5] rounded-[10px] bg-[#A84A14] px-4 text-sm font-semibold text-white hover:bg-[#9A3412] disabled:opacity-50"
              >
                Masukkan Keranjang
              </button>
            </div>
          </div>
        </aside>

        {/* Progressive Step Controls Column */}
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
                    ? "bg-[#A84A14] text-white"
                    : "border border-[#D6C8B6] bg-white text-[#1E1611] hover:bg-[#EFE8DC]"
                }`}
              >
                {step.label}
              </button>
            ))}
          </div>

          {constraintNote ? (
            <div
              role="status"
              className="rounded-[12px] border border-[#D6C8B6] bg-[#EFE8DC] px-4 py-2.5 text-xs font-medium text-[#1E1611]"
            >
              Penyesuaian otomatis: {constraintNote}
            </div>
          ) : null}

          <div className="rounded-[16px] border border-[#E2D7C8] bg-white p-5">
            {activeStep === 0 ? (
              <OptionGroup
                title="Pilih Gelas & Suhu Sajian"
                hint="Menentukan jenis wadah, kapasitas ml, dan opsi es."
                options={byStep("vessel")}
                selectedCode={config.vessel}
                onSelect={(code) => updateConfig({ vessel: code })}
              />
            ) : null}

            {activeStep === 1 ? (
              <div className="space-y-6">
                <OptionGroup
                  title="Pilih Biji Kopi Nusantara"
                  hint="Setiap biji mengubah aroma dasar dan tingkat keasaman."
                  options={byStep("bean")}
                  selectedCode={config.bean}
                  isDisabled={(c) => isHot && Boolean(c.visualMeta.icedOnly)}
                  disabledReason="Khusus dingin"
                  onSelect={(code) => updateConfig({ bean: code })}
                />
                <OptionGroup
                  title="Takaran Espresso Shot"
                  hint="Menentukan intensitas kopi dan warna lapisan tengah."
                  options={byStep("shot")}
                  selectedCode={config.shot}
                  onSelect={(code) => updateConfig({ shot: code })}
                />
              </div>
            ) : null}

            {activeStep === 2 ? (
              <div className="space-y-6">
                <OptionGroup
                  title="Pilih Susu atau Mixer"
                  hint="Tersedia opsi nabati bebas laktosa dan air soda tonic."
                  options={byStep("milk")}
                  selectedCode={config.milk}
                  isDisabled={(c) => isHot && Boolean(c.visualMeta.icedOnly)}
                  disabledReason="Khusus dingin"
                  onSelect={(code) => updateConfig({ milk: code })}
                />
                {!isBlack && !isSparkling ? (
                  <div>
                    <p className="text-sm font-semibold text-[#1E1611]">
                      Proporsi Susu
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C4D42]">
                      Atur seberapa dominan susu terhadap kopi.
                    </p>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {(
                        [
                          { val: "LIGHT", label: "Ringan", sub: "Kopi lebih terasa" },
                          { val: "BALANCED", label: "Seimbang", sub: "Standar latte" },
                          { val: "CREAMY", label: "Creamy", sub: "Susu lebih kaya" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => updateConfig({ milkRatio: opt.val })}
                          className={`min-h-16 rounded-[12px] border p-3 text-left transition-colors ${
                            config.milkRatio === opt.val
                              ? "border-[#A84A14] bg-[#F6E7DC]"
                              : "border-[#E2D7C8] bg-[#FAF6F0] hover:bg-[#EFE8DC]"
                          }`}
                        >
                          <span className="block text-xs font-semibold text-[#1E1611]">
                            {opt.label}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-[#5C4D42]">
                            {opt.sub}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {activeStep === 3 ? (
              <div className="space-y-6">
                <OptionGroup
                  title="Pilih Sirup & Aroma"
                  hint="Lapisan sirup terlihat di dasar gelas bening."
                  options={byStep("syrup")}
                  selectedCode={config.syrup}
                  onSelect={(code) => updateConfig({ syrup: code })}
                />
                <OptionGroup
                  title="Tingkat Kemanisan"
                  hint="Atur takaran pemanis dari 0% hingga 100%."
                  options={byStep("sweetness")}
                  selectedCode={config.sweetness}
                  onSelect={(code) => updateConfig({ sweetness: code })}
                />
              </div>
            ) : null}

            {activeStep === 4 ? (
              <div className="space-y-6">
                {!isHot ? (
                  <OptionGroup
                    title="Takaran Es Batu"
                    hint="Hanya berlaku untuk minuman dingin."
                    options={byStep("ice")}
                    selectedCode={config.ice}
                    onSelect={(code) => updateConfig({ ice: code })}
                  />
                ) : (
                  <div className="rounded-[12px] border border-[#E2D7C8] bg-[#FAF6F0] p-3.5 text-xs text-[#5C4D42]">
                    Sajian cangkir panas aktif, sehingga opsi es batu dinonaktifkan otomatis.
                  </div>
                )}

                <OptionGroup
                  title="Finishing & Foam"
                  hint="Tambahan penutup di lapisan paling atas gelas."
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

            <div className="mt-6 flex items-center justify-between border-t border-[#EFE8DC] pt-4">
              <button
                type="button"
                disabled={activeStep === 0}
                onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                className="min-h-11 rounded-[10px] border border-[#D6C8B6] bg-white px-4 text-xs font-semibold text-[#1E1611] hover:bg-[#EFE8DC] disabled:opacity-40"
              >
                Langkah Sebelumnya
              </button>
              {activeStep < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep((s) => Math.min(STEPS.length - 1, s + 1))}
                  className="min-h-11 rounded-[10px] bg-[#1E1611] px-4 text-xs font-semibold text-white hover:bg-[#3A2D25]"
                >
                  Langkah Berikutnya
                </button>
              ) : (
                <button
                  type="button"
                  disabled={hasUnavailableSelected}
                  onClick={handleAddToCart}
                  className="min-h-11 rounded-[10px] bg-[#A84A14] px-5 text-xs font-semibold text-white hover:bg-[#9A3412] disabled:opacity-50"
                >
                  Selesai &amp; Masuk Keranjang
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Mobile Action Bar */}
      <div className="safe-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-[#E2D7C8] bg-[#FAF6F0] px-4 pt-3 shadow-[0_-8px_24px_rgba(30,22,17,0.08)] lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveCard}
            className="min-h-12 rounded-[10px] border border-[#D6C8B6] bg-white px-3.5 text-xs font-semibold text-[#1E1611]"
          >
            Simpan
          </button>
          <button
            type="button"
            disabled={hasUnavailableSelected}
            onClick={handleAddToCart}
            className="flex min-h-12 flex-1 items-center justify-between rounded-[10px] bg-[#A84A14] px-4 text-sm font-semibold text-white disabled:opacity-50"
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
      <h2 className="font-display text-lg font-semibold text-[#1E1611]">{title}</h2>
      <p className="mt-0.5 text-xs text-[#5C4D42]">{hint}</p>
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
                  ? "border-[#A84A14] bg-[#F6E7DC]"
                  : "border-[#E2D7C8] bg-[#FAF6F0] hover:bg-[#EFE8DC]"
              } disabled:opacity-50`}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                {opt.visualHex !== "transparent" ? (
                  <span
                    className="mt-1 h-4 w-4 shrink-0 rounded-full border border-[#1E1611]/20"
                    style={{ backgroundColor: opt.visualHex }}
                    aria-hidden="true"
                  />
                ) : null}
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-[#1E1611]">
                    {opt.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-[#5C4D42]">
                    {outOfStock
                      ? "Stok habis dari dapur"
                      : constrained
                        ? disabledReason
                        : opt.subtitle}
                  </span>
                </div>
              </div>
              <span className="shrink-0 tabular-nums text-xs font-semibold text-[#A84A14]">
                {opt.priceDelta > 0 ? `+${formatRupiah(opt.priceDelta)}` : "Termasuk"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
