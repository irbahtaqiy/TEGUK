"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useTableCart } from "@/lib/client/cart-store";
import { formatRupiah } from "@/lib/format";
import type { PaymentMethod } from "@/lib/types";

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
    updateQty,
    removeItem,
    clearCart,
  } = useTableCart();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("QRIS");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
            {items.map((item) => (
              <li
                key={item.clientId}
                className="rounded-[16px] border border-[#E3DED5] bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span
                      className={`font-mono-spec inline-block rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                        item.station === "BARISTA"
                          ? "bg-[#EAF2EC] text-[#356854]"
                          : "bg-[#F7ECE6] text-[#9A4E31]"
                      }`}
                    >
                      {item.station === "BARISTA" ? "Barista" : "Dapur Warung"}
                    </span>
                    <h3 className="mt-1 text-sm font-semibold text-[#232A26]">
                      {item.title}
                    </h3>
                    {item.summaryLines.length > 0 ? (
                      <p className="mt-0.5 text-xs leading-relaxed text-[#525E57]">
                        {item.summaryLines.join(" · ")}
                      </p>
                    ) : null}
                  </div>
                  <p className="font-mono-spec shrink-0 text-sm font-medium text-[#9A4E31]">
                    {formatRupiah(item.unitPrice * item.quantity)}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => removeItem(item.clientId)}
                    className="press-tactile min-h-10 rounded-full px-3 text-xs font-medium text-[#A6281F] hover:bg-[#FCEBE9]"
                  >
                    Hapus
                  </button>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQty(item.clientId, -1)}
                      aria-label={`Kurangi jumlah ${item.title}`}
                      className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#E3DED5] bg-[#FAF7F2] text-base font-semibold text-[#232A26] hover:bg-[#F3EDE2]"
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
                      className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#E3DED5] bg-[#FAF7F2] text-base font-semibold text-[#232A26] hover:bg-[#F3EDE2]"
                    >
                      +
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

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
