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
  { key: "base", label: "1. Base Karbo" },
  { key: "protein", label: "2. Protein Utama" },
  { key: "sauce", label: "3. Saus & Sambal" },
  { key: "spice", label: "4. Level Pedas" },
  { key: "extra", label: "5. Telur & Kriuk" },
] as const;

const DEFAULT_BOWL: BowlRecipeConfig = {
  base: "base_nasi_jeruk",
  protein: "prot_ayam_suwir",
  sauce: "sauce_matah",
  spice: "spice_1",
  egg: "egg_sunny_runny",
  toppings: ["top_bawang"],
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
        if (!res.ok) throw new Error("Gagal memuat bahan Lab Racik Mangkuk.");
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
      sauce: (map.sauce as string) || DEFAULT_BOWL.sauce,
      spice: (map.spice as string) || DEFAULT_BOWL.spice,
      egg: (map.egg as string) || DEFAULT_BOWL.egg,
      toppings: Array.isArray(map.toppings) ? map.toppings : [],
      customName: preset.name,
    });
  }

  const totalPrice = useMemo(() => {
    const codes = [
      config.base,
      config.protein,
      config.sauce,
      config.spice,
      config.egg,
      ...config.toppings,
    ];
    return codes.reduce((sum, code) => sum + (byCode.get(code)?.priceDelta || 0), 0);
  }, [byCode, config]);

  const profile = useMemo(
    () => computeBowlProfile(config, byCode),
    [config, byCode]
  );

  const summaryLines = useMemo(() => {
    const lines = [
      byCode.get(config.base)?.name,
      byCode.get(config.protein)?.name,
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
    const cleanName = config.customName?.trim() || "Mangkuk Nusantara Kala";
    saveRecipeCard({
      id: `bowl-${Date.now()}`,
      builderType: "BOWL",
      name: cleanName,
      createdAt: new Date().toISOString(),
      estimatedPrice: totalPrice,
      summary: summaryLines.join(" · "),
      bowlConfig: { ...config, customName: cleanName },
    });
    setFeedbackMsg(`Kartu resep "${cleanName}" disimpan di menu meja Anda.`);
  }

  function handleAddToCart() {
    if (hasUnavailableSelected) return;
    const cleanName = config.customName?.trim() || undefined;
    addItem({
      clientId: `custom-bowl-${Date.now()}`,
      itemType: "CUSTOM_BOWL",
      station: "KITCHEN",
      title: cleanName
        ? `Mangkuk Racik: ${cleanName}`
        : `Mangkuk ${byCode.get(config.protein)?.name || "Nusantara"}`,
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
        <p className="text-sm font-medium text-[#5C4D42]">
          Menyiapkan dapur Lab Racik Mangkuk...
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
            Lab Racik Mangkuk Nusantara
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setConfig({ ...DEFAULT_BOWL, customName: "" });
            setActiveStep(0);
          }}
          className="min-h-11 rounded-[10px] border border-[#D6C8B6] bg-white px-3.5 text-xs font-semibold text-[#1E1611] hover:bg-[#EFE8DC]"
        >
          Reset ke Standar
        </button>
      </div>

      {/* Chef's Pick Presets */}
      <section aria-label="Resep cepat rekomendasi dapur" className="mt-4">
        <p className="text-xs font-semibold text-[#5C4D42]">
          Mulai cepat dari rekomendasi Chef (bebas modifikasi):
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
        {/* Sticky Top-Down Bowl Visualizer */}
        <aside className="rounded-[16px] border border-[#E2D7C8] bg-white p-5 lg:sticky lg:top-20 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#5C4D42]">Pratinjau Mangkuk</p>
              <p className="font-display text-lg font-semibold text-[#1E1611]">
                {config.customName?.trim() || "Mangkuk Nusantara Anda"}
              </p>
            </div>
            <p className="tabular-nums text-lg font-semibold text-[#A84A14]">
              {formatRupiah(totalPrice)}
            </p>
          </div>

          <div className="my-3 flex justify-center rounded-[14px] bg-[#FAF6F0] py-3">
            <BowlCanvas config={config} componentsByCode={byCode} />
          </div>

          <BowlTasteBars metrics={profile.metrics} kcal={profile.totalKcal} />

          <div className="mt-4 space-y-2.5">
            <div>
              <label
                htmlFor="bowl-recipe-name"
                className="block text-xs font-semibold text-[#1E1611]"
              >
                Beri nama mangkuk ini (opsional)
              </label>
              <input
                id="bowl-recipe-name"
                type="text"
                maxLength={48}
                value={config.customName || ""}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, customName: e.target.value }))
                }
                placeholder="Contoh: Mangkuk Matah Pedas Siang"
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

        {/* Step Controls */}
        <section className="space-y-4 lg:col-span-7">
          <div
            role="tablist"
            aria-label="Langkah racik mangkuk"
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

          <div className="rounded-[16px] border border-[#E2D7C8] bg-white p-5">
            {activeStep === 0 ? (
              <SingleSelectStep
                title="Pilih Base Karbohidrat"
                hint="Dasar mangkuk hangat sebelum diberi lauk utama."
                options={byStep("base")}
                selectedCode={config.base}
                onSelect={(code) => setConfig((prev) => ({ ...prev, base: code }))}
              />
            ) : null}

            {activeStep === 1 ? (
              <SingleSelectStep
                title="Pilih Protein Utama"
                hint="Dimasak segar sesuai urutan pesanan dapur."
                options={byStep("protein")}
                selectedCode={config.protein}
                onSelect={(code) => setConfig((prev) => ({ ...prev, protein: code }))}
              />
            ) : null}

            {activeStep === 2 ? (
              <SingleSelectStep
                title="Pilih Saus atau Sambal Nusantara"
                hint="Kunci karakter rasa pada mangkuk Anda."
                options={byStep("sauce")}
                selectedCode={config.sauce}
                onSelect={(code) => setConfig((prev) => ({ ...prev, sauce: code }))}
              />
            ) : null}

            {activeStep === 3 ? (
              <SingleSelectStep
                title="Atur Level Kepedasan"
                hint="Level 2 dan 3 diberi penanda khusus di layar KDS Dapur."
                options={byStep("spice")}
                selectedCode={config.spice}
                onSelect={(code) => setConfig((prev) => ({ ...prev, spice: code }))}
              />
            ) : null}

            {activeStep === 4 ? (
              <div className="space-y-6">
                <SingleSelectStep
                  title="Tambahan Telur"
                  hint="Opsional, melengkapi tekstur gurih mangkuk."
                  options={byStep("egg")}
                  selectedCode={config.egg}
                  onSelect={(code) => setConfig((prev) => ({ ...prev, egg: code }))}
                />

                <div>
                  <h2 className="font-display text-lg font-semibold text-[#1E1611]">
                    Topping Kriuk &amp; Segar (Bisa Pilih Lebih dari Satu)
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5C4D42]">
                    Ketuk untuk menambah atau melepas topping dari mangkuk.
                  </p>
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
                          className={`flex min-h-16 items-start justify-between gap-3 rounded-[12px] border p-3.5 text-left transition-colors ${
                            active
                              ? "border-[#245B3F] bg-[#E3F0E8]"
                              : "border-[#E2D7C8] bg-[#FAF6F0] hover:bg-[#EFE8DC]"
                          } disabled:opacity-50`}
                        >
                          <div className="min-w-0">
                            <span className="block text-sm font-semibold text-[#1E1611]">
                              {opt.name}
                            </span>
                            <span className="mt-0.5 block text-xs text-[#5C4D42]">
                              {!opt.isAvailable ? "Stok habis" : opt.subtitle}
                            </span>
                          </div>
                          <span className="shrink-0 tabular-nums text-xs font-semibold text-[#245B3F]">
                            +{formatRupiah(opt.priceDelta)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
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

function SingleSelectStep({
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
      <h2 className="font-display text-lg font-semibold text-[#1E1611]">{title}</h2>
      <p className="mt-0.5 text-xs text-[#5C4D42]">{hint}</p>
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {options.map((opt) => {
          const active = selectedCode === opt.code;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={!opt.isAvailable}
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
                    {!opt.isAvailable ? "Stok habis dari dapur" : opt.subtitle}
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
