"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useTableCart } from "@/lib/client/cart-store";
import { soundFx } from "@/lib/client/sound-fx";
import { formatRupiah } from "@/lib/format";
import type { CatalogMenuItem, PaymentMethod } from "@/lib/types";

interface CartDrawerModalProps {
  open: boolean;
  onClose: () => void;
  tableName: string;
}

export function CartDrawerModal({
  open,
  onClose,
  tableName,
}: CartDrawerModalProps) {
  const router = useRouter();
  const {
    tableCode,
    tableToken,
    items,
    subtotal,
    customerName,
    setCustomerName,
    addItem,
    updateQty,
    removeItem,
    clearCart,
  } = useTableCart();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("QRIS");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [catalogItems, setCatalogItems] = useState<CatalogMenuItem[]>([]);

  useEffect(() => {
    if (!open || catalogItems.length > 0) return;
    let active = true;
    fetch("/api/catalog", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.items) setCatalogItems(data.items);
      })
      .catch(() => {
        // Non-blocking upsell fetch
      });
    return () => {
      active = false;
    };
  }, [open, catalogItems.length]);

  const pairings = useMemo(() => {
    if (items.length === 0 || catalogItems.length === 0) return [];
    const hasBarista = items.some((i) => i.station === "BARISTA");
    const hasKitchen = items.some((i) => i.station === "KITCHEN");
    const inCartIds = new Set(
      items.map((i) => i.menuItemId).filter(Boolean) as string[]
    );
    const available = catalogItems.filter(
      (c) => c.isAvailable && !inCartIds.has(c.id)
    );

    if (hasBarista && !hasKitchen) {
      return available
        .filter((c) => c.station === "KITCHEN")
        .sort((a, b) => Number(b.isSignature) - Number(a.isSignature))
        .slice(0, 2);
    }
    if (hasKitchen && !hasBarista) {
      return available
        .filter((c) => c.station === "BARISTA")
        .sort((a, b) => Number(b.isSignature) - Number(a.isSignature))
        .slice(0, 2);
    }
    return available
      .filter((c) => c.categorySlug === "cemilan-teman-ngopi")
      .slice(0, 2);
  }, [items, catalogItems]);

  function handleQuickAddPairing(pair: CatalogMenuItem) {
    const defaults: Record<string, string> = {};
    const summary: string[] = [];
    let delta = 0;
    for (const g of pair.modifiers) {
      const opt = g.options[0];
      if (opt) {
        defaults[g.key] = opt.label;
        delta += opt.priceDelta;
        summary.push(`${g.label}: ${opt.label}`);
      }
    }
    addItem({
      clientId: `sig-${pair.id}-${Date.now()}`,
      itemType: "SIGNATURE",
      station: pair.station,
      menuItemId: pair.id,
      title: pair.name,
      unitPrice: pair.basePrice + delta,
      quantity: 1,
      summaryLines: summary,
      selectedModifiers: defaults,
      visualKey: pair.visualKey,
    });
    soundFx.playAddCart();
  }

  const serviceAmount = Math.round(subtotal * 0.05);
  const taxAmount = Math.round((subtotal + serviceAmount) * 0.1);
  const grandTotal = subtotal + serviceAmount + taxAmount;

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) {
      setErrorMsg("Tambahkan minimal satu pesanan sebelum melanjutkan pembayaran.");
      return;
    }

    if (customerName.trim().length < 2) {
      setErrorMsg("Tulis nama pemesan minimal 2 huruf agar staf mudah mengantar.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableCode,
          tableToken,
          customerName: customerName.trim(),
          paymentMethod,
          notes: notes.trim() || undefined,
          items: items.map((item) => ({
            itemType: item.itemType,
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            selectedModifiers: item.selectedModifiers,
            coffeeConfig: item.coffeeConfig,
            bowlConfig: item.bowlConfig,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memproses pesanan.");
        setSubmitting(false);
        return;
      }

      clearCart();
      setNotes("");
      setSubmitting(false);
      onClose();
      router.push(
        `/m/${encodeURIComponent(tableCode)}/pesanan/${encodeURIComponent(data.order.id)}?t=${encodeURIComponent(tableToken)}`
      );
    } catch {
      setErrorMsg("Koneksi ke server terputus. Periksa jaringan lalu coba lagi.");
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Keranjang Meja"
      subtitle={`${tableName} (${tableCode})`}
      footer={
        items.length > 0 ? (
          <button
            type="submit"
            form="kala-checkout-form"
            disabled={submitting}
            className="press-tactile flex min-h-12 w-full items-center justify-between rounded-full bg-[#356854] px-5 py-3 text-sm font-semibold text-white hover:bg-[#295242] disabled:opacity-60"
          >
            <span>
              {submitting
                ? "Membuat pesanan..."
                : paymentMethod === "QRIS"
                  ? "Bayar via QRIS"
                  : "Kirim & Bayar di Kasir"}
            </span>
            <span className="font-mono-spec">{formatRupiah(grandTotal)}</span>
          </button>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[#E3DED5] bg-white px-5 py-10 text-center">
          <p className="font-display text-lg font-medium text-[#232A26]">
            Keranjang masih kosong
          </p>
          <p className="mt-1.5 text-sm text-[#525E57]">
            Racik kopi atau piring warung Anda, atau pilih langsung dari katalog menu.
          </p>
        </div>
      ) : (
        <form id="kala-checkout-form" onSubmit={handleCheckout} className="space-y-4">
          <ul className="space-y-2.5">
            {items.map((item) => {
              const thumbSrc =
                item.visualKey ||
                (item.station === "BARISTA"
                  ? "/images/menu/es-kopi-aren.jpg"
                  : "/images/menu/nasi-merem-melek.jpg");
              return (
                <li
                  key={item.clientId}
                  className="rounded-[18px] border border-[#E3DED5] bg-white p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={thumbSrc}
                      alt={item.title}
                      width={52}
                      height={52}
                      className="h-13 w-13 shrink-0 rounded-[12px] border border-[#E3DED5] bg-[#FAF7F2] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`font-mono-spec inline-block rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                            item.station === "BARISTA"
                              ? "bg-[#EAF2EC] text-[#356854]"
                              : "bg-[#F7ECE6] text-[#9A4E31]"
                          }`}
                        >
                          {item.station === "BARISTA" ? "Barista" : "Dapur Warung"}
                        </span>
                        <p className="font-mono-spec shrink-0 text-sm font-medium text-[#9A4E31]">
                          {formatRupiah(item.unitPrice * item.quantity)}
                        </p>
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-[#232A26]">
                        {item.title}
                      </h3>
                      {item.summaryLines.length > 0 ? (
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#525E57]">
                          {item.summaryLines.join(" · ")}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F1EDE5] pt-2.5">
                    <button
                      type="button"
                      onClick={() => removeItem(item.clientId)}
                      className="press-tactile min-h-9 rounded-full px-3 text-xs font-medium text-[#A6281F] hover:bg-[#FCEBE9]"
                    >
                      Hapus
                    </button>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQty(item.clientId, -1)}
                        aria-label={`Kurangi jumlah ${item.title}`}
                        className="press-tactile flex h-9 w-9 items-center justify-center rounded-full border border-[#E3DED5] bg-[#FAF7F2] text-base font-semibold text-[#232A26] hover:bg-[#F3EDE2]"
                      >
                        -
                      </button>
                      <span className="font-mono-spec w-7 text-center text-sm font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.clientId, 1)}
                        aria-label={`Tambah jumlah ${item.title}`}
                        className="press-tactile flex h-9 w-9 items-center justify-center rounded-full border border-[#E3DED5] bg-[#FAF7F2] text-base font-semibold text-[#232A26] hover:bg-[#F3EDE2]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {pairings.length > 0 ? (
            <div className="rounded-[18px] border border-[#E7D3C7] bg-[#F9EFE5] p-3.5">
              <p className="text-xs font-semibold text-[#232A26]">
                Lengkapi meja dengan pasangan cocok
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {pairings.map((pair) => (
                  <div
                    key={pair.id}
                    className="flex items-center justify-between gap-2 rounded-[14px] border border-[#E3DED5] bg-white p-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <img
                        src={pair.visualKey}
                        alt={pair.name}
                        width={36}
                        height={36}
                        className="h-9 w-9 shrink-0 rounded-[9px] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#232A26]">
                          {pair.name}
                        </p>
                        <p className="font-mono-spec text-[11px] font-medium text-[#9A4E31]">
                          {formatRupiah(pair.basePrice)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickAddPairing(pair)}
                      aria-label={`Tambah ${pair.name}`}
                      className="press-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#356854] text-sm font-semibold text-white hover:bg-[#295242]"
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-3 rounded-[16px] border border-[#E3DED5] bg-white p-4">
            <div>
              <label
                htmlFor="checkout-customer-name"
                className="block text-xs font-semibold text-[#232A26]"
              >
                Nama Pemesan (wajib)
              </label>
              <span className="mt-0.5 block text-xs text-[#525E57]">
                Dipakai staf saat mengantar pesanan ke {tableName}.
              </span>
              <input
                id="checkout-customer-name"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama panggilan Anda"
                className="kala-field mt-1.5 min-h-11 w-full rounded-[12px] border border-[#E3DED5] bg-[#FAF7F2] px-3.5 text-sm text-[#232A26]"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-notes"
                className="block text-xs font-semibold text-[#232A26]"
              >
                Catatan untuk Barista atau Dapur (opsional)
              </label>
              <textarea
                id="checkout-notes"
                rows={2}
                maxLength={240}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Kopi antar bareng makanan, atau sambal dipisah"
                className="mt-1.5 w-full rounded-[12px] border border-[#E3DED5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#232A26]"
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#232A26]">
                Metode Pembayaran
              </legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label
                  className={`flex min-h-14 cursor-pointer items-start gap-2.5 rounded-[14px] border p-3 transition-colors ${
                    paymentMethod === "QRIS"
                      ? "border-[#356854] bg-[#EAF2EC]"
                      : "border-[#E3DED5] bg-[#FAF7F2]"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="QRIS"
                    checked={paymentMethod === "QRIS"}
                    onChange={() => setPaymentMethod("QRIS")}
                    className="mt-0.5 h-4 w-4 accent-[#356854]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-[#232A26]">
                      QRIS Dinamis
                    </span>
                    <span className="block text-xs text-[#525E57]">
                      GoPay, OVO, DANA, m-Banking
                    </span>
                  </span>
                </label>

                <label
                  className={`flex min-h-14 cursor-pointer items-start gap-2.5 rounded-[14px] border p-3 transition-colors ${
                    paymentMethod === "CASHIER"
                      ? "border-[#356854] bg-[#EAF2EC]"
                      : "border-[#E3DED5] bg-[#FAF7F2]"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="CASHIER"
                    checked={paymentMethod === "CASHIER"}
                    onChange={() => setPaymentMethod("CASHIER")}
                    className="mt-0.5 h-4 w-4 accent-[#356854]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-[#232A26]">
                      Bayar di Kasir
                    </span>
                    <span className="block text-xs text-[#525E57]">
                      Tunai atau EDC di meja kasir
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>
          </div>

          <div className="space-y-1.5 rounded-[16px] border border-[#E3DED5] bg-[#F3EDE2] p-4 text-sm">
            <div className="flex justify-between text-[#525E57]">
              <span>Subtotal</span>
              <span className="font-mono-spec">{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#525E57]">
              <span>Biaya Layanan (5%)</span>
              <span className="font-mono-spec">{formatRupiah(serviceAmount)}</span>
            </div>
            <div className="flex justify-between text-[#525E57]">
              <span>PB1 Restoran (10%)</span>
              <span className="font-mono-spec">{formatRupiah(taxAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-[#E3DED5] pt-2 font-semibold text-[#232A26]">
              <span>Total Tagihan</span>
              <span className="font-mono-spec">{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className="rounded-[12px] border border-[#A6281F] bg-[#FCEBE9] px-3.5 py-2.5 text-sm font-medium text-[#A6281F]"
            >
              {errorMsg}
            </div>
          ) : null}
        </form>
      )}
    </ModalDialog>
  );
}
