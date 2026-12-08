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
      setErrorMsg("Tulis nama pemesan minimal 2 huruf agar pelayan mudah mengantar.");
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
            className="flex min-h-12 w-full items-center justify-between rounded-[10px] bg-[#A84A14] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9A3412] active:bg-[#7C2D12] disabled:opacity-60"
          >
            <span>
              {submitting
                ? "Membuat pesanan..."
                : paymentMethod === "QRIS"
                  ? "Lanjut Bayar QRIS"
                  : "Kirim & Bayar di Kasir"}
            </span>
            <span className="tabular-nums">{formatRupiah(grandTotal)}</span>
          </button>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#D6C8B6] bg-white px-5 py-10 text-center">
          <p className="font-display text-lg font-semibold text-[#1E1611]">
            Keranjang masih kosong
          </p>
          <p className="mt-1.5 text-sm text-[#5C4D42]">
            Pilih menu signature atau racik sendiri kopi dan mangkuk Nusantara Anda terlebih dahulu.
          </p>
        </div>
      ) : (
        <form id="kala-checkout-form" onSubmit={handleCheckout} className="space-y-5">
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.clientId}
                className="rounded-[14px] border border-[#E2D7C8] bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-[#EFE8DC] px-2 py-0.5 text-[11px] font-semibold text-[#5C4D42]">
                      {item.station === "BARISTA" ? "Barista" : "Kitchen"}
                    </span>
                    <h2 className="mt-1 font-sans text-sm font-semibold text-[#1E1611]">
                      {item.title}
                    </h2>
                    {item.summaryLines.length > 0 ? (
                      <p className="mt-0.5 text-xs leading-relaxed text-[#5C4D42]">
                        {item.summaryLines.join(" · ")}
                      </p>
                    ) : null}
                  </div>
                  <p className="shrink-0 tabular-nums text-sm font-semibold text-[#1E1611]">
                    {formatRupiah(item.unitPrice * item.quantity)}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => removeItem(item.clientId)}
                    className="min-h-9 rounded-[8px] px-2 text-xs font-medium text-[#B42318] hover:bg-[#FCEAE8]"
                  >
                    Hapus
                  </button>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQty(item.clientId, -1)}
                      aria-label={`Kurangi jumlah ${item.title}`}
                      className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#E2D7C8] bg-[#FAF6F0] text-base font-semibold text-[#1E1611] hover:bg-[#EFE8DC]"
                    >
                      -
                    </button>
                    <span className="w-7 text-center tabular-nums text-sm font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.clientId, 1)}
                      aria-label={`Tambah jumlah ${item.title}`}
                      className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#E2D7C8] bg-[#FAF6F0] text-base font-semibold text-[#1E1611] hover:bg-[#EFE8DC]"
                    >
                      +
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-3 rounded-[14px] border border-[#E2D7C8] bg-white p-4">
            <div>
              <label
                htmlFor="checkout-customer-name"
                className="block text-xs font-semibold text-[#1E1611]"
              >
                Nama Pemesan (wajib)
              </label>
              <span className="mt-0.5 block text-xs text-[#5C4D42]">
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
                className="kala-field mt-1.5 min-h-11 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3.5 text-sm text-[#1E1611]"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-notes"
                className="block text-xs font-semibold text-[#1E1611]"
              >
                Catatan untuk Barista atau Dapur (opsional)
              </label>
              <textarea
                id="checkout-notes"
                rows={2}
                maxLength={240}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Kopi antar bareng makanan, atau alergi kacang"
                className="mt-1.5 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1E1611]"
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#1E1611]">
                Metode Pembayaran
              </legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label
                  className={`flex min-h-14 items-start gap-2.5 rounded-[10px] border p-3 transition-colors ${
                    paymentMethod === "QRIS"
                      ? "border-[#A84A14] bg-[#F6E7DC]"
                      : "border-[#E2D7C8] bg-[#FAF6F0]"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="QRIS"
                    checked={paymentMethod === "QRIS"}
                    onChange={() => setPaymentMethod("QRIS")}
                    className="mt-0.5 h-4 w-4 accent-[#A84A14]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-[#1E1611]">
                      QRIS Dinamis
                    </span>
                    <span className="block text-xs text-[#5C4D42]">
                      Langsung masuk dapur setelah bayar
                    </span>
                  </span>
                </label>

                <label
                  className={`flex min-h-14 items-start gap-2.5 rounded-[10px] border p-3 transition-colors ${
                    paymentMethod === "CASHIER"
                      ? "border-[#A84A14] bg-[#F6E7DC]"
                      : "border-[#E2D7C8] bg-[#FAF6F0]"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="CASHIER"
                    checked={paymentMethod === "CASHIER"}
                    onChange={() => setPaymentMethod("CASHIER")}
                    className="mt-0.5 h-4 w-4 accent-[#A84A14]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-[#1E1611]">
                      Bayar di Kasir
                    </span>
                    <span className="block text-xs text-[#5C4D42]">
                      Tunai atau EDC di meja kasir
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>
          </div>

          <div className="space-y-1.5 rounded-[14px] border border-[#E2D7C8] bg-[#EFE8DC] p-4 text-sm">
            <div className="flex justify-between text-[#5C4D42]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#5C4D42]">
              <span>Biaya Layanan (5%)</span>
              <span className="tabular-nums">{formatRupiah(serviceAmount)}</span>
            </div>
            <div className="flex justify-between text-[#5C4D42]">
              <span>PB1 Restoran (10%)</span>
              <span className="tabular-nums">{formatRupiah(taxAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-[#D6C8B6] pt-2 font-semibold text-[#1E1611]">
              <span>Total Tagihan</span>
              <span className="tabular-nums">{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className="rounded-[10px] border border-[#B42318] bg-[#FCEAE8] px-3.5 py-2.5 text-sm font-medium text-[#B42318]"
            >
              {errorMsg}
            </div>
          ) : null}
        </form>
      )}
    </ModalDialog>
  );
}
