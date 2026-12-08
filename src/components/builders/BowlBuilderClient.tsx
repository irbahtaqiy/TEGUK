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
      <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8">
        <p className="text-sm font-medium text-[#4B4F48]">
          Menyiapkan Etalase Warung Modern...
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#CFC8BA] pb-5">
        <div>
          <Link
            href={menuHref}
            className="nav-link-draw inline-flex min-h-9 items-center text-xs font-semibold text-[#1B4D3E]"
          >
            Kembali ke Menu Meja
          </Link>
          <h1 className="mt-1 font-display text-[clamp(1.8rem,3.6vw,2.7rem)] font-medium leading-[1.06] text-[#181A17]">
            Etalase Warung Modern
          </h1>
          <p className="mt-1 text-sm text-[#4B4F48]">
            Pilih lauk dari nampan etalase hangat dan susun langsung di atas
            piring daun pisang. Ketuk sayur atau telur di piring untuk melepas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setConfig({ ...DEFAULT_BOWL, customName: "" });
            setActiveStep(0);
          }}
          className="press-tactile min-h-11 rounded-[6px] border border-[#CFC8BA] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#181A17] hover:bg-[#E3DDD2]"
        >
          Reset Piring
        </button>
      </div>

      {/* Warung Quick Combos */}
      <section aria-label="Paket racikan favorit warung" className="mt-5">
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
        {/* Left 5 Cols: Dark Architectural Teak Plating Stage */}
        <aside className="dark-surface bg-[#16211C] p-5 text-[#EFEBE3] sm:p-6 lg:sticky lg:top-20 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono-spec text-[11px] uppercase tracking-[0.12em] text-[#E8B87E]">
                Meja Saji Daun Pisang
              </p>
              <p className="mt-0.5 truncate font-display text-xl font-medium text-[#EFEBE3]">
                {config.customName?.trim() || "Piring Prasmanan Warung"}
              </p>
            </div>
            <p className="font-mono-spec shrink-0 text-lg font-medium text-[#E8B87E]">
              {formatRupiah(totalPrice)}
            </p>
          </div>

          <div className="my-5 flex flex-col items-center">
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

            {/* Portion size architectural segment switch */}
            <div className="mt-5 grid w-full grid-cols-2 border border-[#EFEBE3]/20 bg-[#101814] p-1">
              {(["REGULER", "JUMBO"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, portionSize: sz }))
                  }
                  className={`press-tactile min-h-10 px-3 text-xs font-semibold ${
                    (config.portionSize || "REGULER") === sz
                      ? "bg-[#EFEBE3] text-[#16211C]"
                      : "text-[#C4D0C7] hover:text-[#EFEBE3]"
                  }`}
                >
                  {sz === "REGULER"
                    ? "Porsi Reguler"
                    : "Porsi Jumbo (+Rp 6.000)"}
                </button>
              ))}
            </div>
          </div>

          <BowlTasteBars metrics={profile.metrics} kcal={profile.totalKcal} />

          <div className="mt-5 space-y-3 border-t border-[#EFEBE3]/14 pt-4">
            <div>
              <label
                htmlFor="bowl-recipe-name"
                className="block text-xs font-medium text-[#C4D0C7]"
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
                className="mt-1.5 min-h-11 w-full rounded-[6px] border border-[#EFEBE3]/20 bg-[#1E2B25] px-3 text-sm text-[#EFEBE3] placeholder:text-[#9AA79F]"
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
                className="press-tactile min-h-12 flex-[1.5] rounded-[6px] bg-[#EFEBE3] px-4 text-sm font-semibold text-[#16211C] hover:bg-[#E3DDD2] disabled:opacity-50"
              >
                Masukkan Keranjang
              </button>
            </div>
          </div>
        </aside>

        {/* Right 7 Cols: Open Stainless-and-Glass Etalase Counter Trays */}
        <section className="space-y-6 lg:col-span-7">
          <div
            role="tablist"
            aria-label="Nampan etalase warung"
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

          <div className="space-y-8">
            {activeStep === 0 ? (
              <PhotoEtalaseGrid
                title="Pilih Nasi atau Mie"
                hint="Ketuk nampan untuk meletakkan dasar karbo di tengah daun pisang."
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
                onSelect={(code) =>
                  setConfig((prev) => ({ ...prev, protein: code }))
                }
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
              <>
                <PhotoEtalaseGrid
                  title="Pilih Sambal & Siraman"
                  hint="Kunci rasa pedas dan gurih pada piring Anda."
                  options={byStep("sauce")}
                  selectedCode={config.sauce}
                  onSelect={(code) =>
                    setConfig((prev) => ({ ...prev, sauce: code }))
                  }
                />
                <div>
                  <h3 className="font-display text-xl font-medium text-[#181A17]">
                    Level Kepedasan
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {byStep("spice").map((opt) => {
                      const active = config.spice === opt.code;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({ ...prev, spice: opt.code }))
                          }
                          className={`press-tactile flex min-h-16 items-center justify-between gap-2 border p-4 text-left ${
                            active
                              ? "border-[#A61E14] bg-[#FAE6E4]"
                              : "border-[#CFC8BA] bg-[#FAF8F4] hover:bg-[#E3DDD2]/55"
                          }`}
                        >
                          <div>
                            <span className="block text-sm font-semibold text-[#181A17]">
                              {opt.name}
                            </span>
                            <span className="block text-xs text-[#4B4F48]">
                              {opt.subtitle}
                            </span>
                          </div>
                          {opt.priceDelta > 0 ? (
                            <span className="font-mono-spec shrink-0 text-xs font-medium text-[#A61E14]">
                              +{formatRupiah(opt.priceDelta)}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : null}

            {activeStep === 4 ? (
              <>
                <PhotoEtalaseGrid
                  title="Tambahan Telur & Gorengan"
                  hint="Pelengkap khas etalase warteg modern."
                  options={byStep("egg")}
                  selectedCode={config.egg}
                  onSelect={(code) => setConfig((prev) => ({ ...prev, egg: code }))}
                />
                <div>
                  <h3 className="font-display text-xl font-medium text-[#181A17]">
                    Pelengkap &amp; Kerupuk (Bisa Pilih Banyak)
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {byStep("topping").map((opt) => {
                      const active = config.toppings.includes(opt.code);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!opt.isAvailable}
                          onClick={() => toggleTopping(opt.code)}
                          aria-pressed={active}
                          className={`press-tactile flex min-h-16 items-center justify-between gap-3 border p-4 text-left ${
                            active
                              ? "border-[#1B4D3E] bg-[#DDE9E2]"
                              : "border-[#CFC8BA] bg-[#FAF8F4] hover:bg-[#E3DDD2]/55"
                          } disabled:opacity-45`}
                        >
                          <div>
                            <span className="block text-sm font-semibold text-[#181A17]">
                              {opt.name}
                            </span>
                            <span className="block text-xs text-[#4B4F48]">
                              {!opt.isAvailable ? "Stok habis" : opt.subtitle}
                            </span>
                          </div>
                          <span className="font-mono-spec shrink-0 text-xs font-medium text-[#1B4D3E]">
                            +{formatRupiah(opt.priceDelta)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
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
            className="press-tactile flex min-h-12 flex-1 items-center justify-between rounded-[6px] bg-[#EFEBE3] px-4 text-sm font-semibold text-[#16211C] disabled:opacity-50"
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
      <h2 className="font-display text-xl font-medium text-[#181A17]">
        {title}
      </h2>
      <p className="mt-1 text-sm text-[#4B4F48]">{hint}</p>
      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
              className={`photo-zoom-frame press-tactile flex min-h-24 items-stretch overflow-hidden border text-left ${
                active
                  ? "border-[#1B4D3E] bg-[#DDE9E2]"
                  : "border-[#CFC8BA] bg-[#FAF8F4] hover:border-[#181A17]/40 hover:bg-[#E3DDD2]/55"
              } disabled:opacity-45`}
            >
              {imgPath ? (
                <div className="w-24 shrink-0 overflow-hidden bg-[#E3DDD2]">
                  <img
                    src={imgPath}
                    alt={opt.name}
                    width={96}
                    height={96}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="flex w-20 shrink-0 items-center justify-center border-r border-dashed border-[#CFC8BA] bg-[#EFEBE3] font-mono-spec text-[11px] font-medium text-[#4B4F48]"
                >
                  POLOS
                </div>
              )}
              <div className="flex min-w-0 flex-1 flex-col justify-between p-3.5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold leading-snug text-[#181A17]">
                      {opt.name}
                    </span>
                    <span className="font-mono-spec shrink-0 text-xs font-medium text-[#8B4519]">
                      {opt.priceDelta > 0
                        ? `+${formatRupiah(opt.priceDelta)}`
                        : "Termasuk"}
                    </span>
                  </div>
                  <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-[#4B4F48]">
                    {!opt.isAvailable ? "Stok habis dari dapur" : opt.subtitle}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
