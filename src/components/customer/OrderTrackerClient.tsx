"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  formatDateTimeId,
  formatRupiah,
  PAYMENT_STATUS_LABEL,
  TICKET_STATUS_LABEL,
} from "@/lib/format";
import type {
  KitchenInstruction,
  PaymentMethod,
  PaymentStatus,
  Station,
  TicketStatus,
} from "@/lib/types";
import {
  BellServiceIcon,
  BowlIcon,
  CheckMarkIcon,
  CoffeeCupIcon,
} from "@/components/icons/KalaIcons";
import { ServiceCallModal } from "@/components/customer/ServiceCallModal";

interface OrderDetailDTO {
  id: string;
  orderNumber: string;
  table: { id: string; code: string; name: string; area: string };
  customerName: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentProvider: string;
  qrisPayload: string | null;
  qrisDataUrl: string | null;
  qrisExpiresAt: string | null;
  subtotal: number;
  serviceAmount: number;
  taxAmount: number;
  grandTotal: number;
  notes: string | null;
  paidAt: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    station: Station;
    itemType: string;
    title: string;
    customRecipeName: string | null;
    instructions: KitchenInstruction[];
    unitPrice: number;
    quantity: number;
    ticketStatus: TicketStatus;
  }>;
}

const STAGES: TicketStatus[] = ["WAITING", "PREPARING", "READY", "SERVED"];
const STAGE_SHORT_LABEL: Record<TicketStatus, string> = {
  WAITING: "Antrean",
  PREPARING: "Diracik",
  READY: "Siap",
  SERVED: "Di Meja",
};

export function OrderTrackerClient({
  tableCode,
  tableToken,
  orderId,
}: {
  tableCode: string;
  tableToken: string;
  orderId: string;
}) {
  const [order, setOrder] = useState<OrderDetailDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);
  const [settling, setSettling] = useState(false);
  const [countdown, setCountdown] = useState<string>("");
  const [serviceOpen, setServiceOpen] = useState(false);
  const [copiedBill, setCopiedBill] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memuat detail pesanan.");
      } else {
        setOrder(data.order);
        setErrorMsg(null);
      }
    } catch {
      setErrorMsg("Gagal menghubungi server. Coba muat ulang halaman.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    const es = new EventSource(`/api/events/order/${encodeURIComponent(orderId)}`);
    es.onopen = () => setLiveConnected(true);
    es.onerror = () => setLiveConnected(false);
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "order.paid" || msg.type === "ticket.updated") {
          fetchOrder();
        }
      } catch {
        // Ignore non-JSON frames.
      }
    };
    return () => es.close();
  }, [orderId, fetchOrder]);

  useEffect(() => {
    if (!order) return;
    if (
      order.paymentStatus !== "PENDING_PAYMENT" &&
      order.paymentStatus !== "PENDING_CASH"
    ) {
      return;
    }
    const timer = setInterval(fetchOrder, 5000);
    return () => clearInterval(timer);
  }, [order, fetchOrder]);

  useEffect(() => {
    if (!order?.qrisExpiresAt || order.paymentStatus !== "PENDING_PAYMENT") {
      setCountdown("");
      return;
    }
    const update = () => {
      const diff = new Date(order.qrisExpiresAt!).getTime() - Date.now();
      if (diff <= 0) {
        setCountdown("00:00");
        fetchOrder();
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdown(
        `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [order?.qrisExpiresAt, order?.paymentStatus, fetchOrder]);

  async function handleConfirmPayment() {
    setSettling(true);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderId)}/simulate-pay`,
        { method: "POST" }
      );
      if (res.ok) await fetchOrder();
    } finally {
      setSettling(false);
    }
  }

  function handleDownloadQris() {
    if (!order?.qrisDataUrl) return;
    const link = document.createElement("a");
    link.href = order.qrisDataUrl;
    link.download = `QRIS-TEGUK-${order.orderNumber}.png`;
    link.click();
  }

  async function handleCopySplitBill() {
    if (!order) return;
    const lines = [
      `TEGUK Kopi & Warung (${order.table.name})`,
      `Pesanan ${order.orderNumber} · ${order.customerName}`,
      ...order.items.map(
        (it) => `- ${it.quantity}x ${it.title}: ${formatRupiah(it.unitPrice * it.quantity)}`
      ),
      `Total (termasuk layanan & PB1): ${formatRupiah(order.grandTotal)}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedBill(true);
      setTimeout(() => setCopiedBill(false), 2200);
    } catch {
      // Clipboard blocked in non-secure context
    }
  }

  const menuHref = `/m/${encodeURIComponent(tableCode)}?t=${encodeURIComponent(tableToken)}`;

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-sm font-medium text-[#525E57]">
          Memuat status pesanan Anda...
        </p>
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-[18px] border border-[#A6281F] bg-[#FCEBE9] p-5 text-sm text-[#A6281F]">
          {errorMsg || "Pesanan tidak ditemukan."}
        </div>
        <Link
          href={menuHref}
          className="press-tactile mt-4 inline-flex min-h-11 items-center rounded-full bg-[#356854] px-5 text-sm font-semibold text-white hover:bg-[#295242]"
        >
          Kembali ke Hub Meja
        </Link>
      </div>
    );
  }

  const baristaItems = order.items.filter((i) => i.station === "BARISTA");
  const kitchenItems = order.items.filter((i) => i.station === "KITCHEN");
  const allServed =
    order.paymentStatus === "PAID" &&
    order.items.every((i) => i.ticketStatus === "SERVED");

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 pt-6 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#525E57]">
            {order.table.name} · Pemesan: {order.customerName}
          </p>
          <h1 className="mt-1 font-display text-2xl font-medium tracking-[-0.02em] text-[#232A26] sm:text-3xl">
            Pesanan {order.orderNumber}
          </h1>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            liveConnected
              ? "border-[#DCE6DF] bg-[#EAF2EC] text-[#356854]"
              : "border-[#E3DED5] bg-[#F3EDE2] text-[#525E57]"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              liveConnected ? "bg-[#356854]" : "bg-[#8D9891]"
            }`}
            aria-hidden="true"
          />
          {liveConnected ? "Terhubung Real-Time" : "Menyinkronkan"}
        </span>
      </div>

      {/* Soft Pastel QRIS Payment Card */}
      {order.paymentStatus === "PENDING_PAYMENT" ? (
        <section className="rounded-[24px] border border-[#E3DED5] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3DED5] pb-4">
            <div>
              <h2 className="font-display text-xl font-medium text-[#232A26]">
                Pembayaran QRIS TEGUK
              </h2>
              <p className="mt-0.5 text-xs text-[#525E57]">
                Pindai atau simpan gambar QRIS lalu bayar melalui aplikasi bank atau e-wallet.
              </p>
            </div>
            {countdown ? (
              <span className="font-mono-spec rounded-full bg-[#FCEBE9] px-3 py-1 text-xs font-medium text-[#A6281F]">
                Batas bayar {countdown}
              </span>
            ) : null}
          </div>

          <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <div className="flex flex-col items-center rounded-[20px] border border-[#DCE6DF] bg-[#EAF2EC] p-4 text-[#232A26]">
              <span className="font-mono-spec text-[11px] font-medium tracking-[0.12em] text-[#356854]">
                QRIS · TEGUK KOPI &amp; WARUNG
              </span>
              {order.qrisDataUrl ? (
                <img
                  src={order.qrisDataUrl}
                  alt={`Kode QRIS untuk pesanan ${order.orderNumber}`}
                  width={220}
                  height={220}
                  className="mt-2.5 h-52 w-52 rounded-[14px] border border-[#E3DED5] bg-white p-2.5"
                />
              ) : null}
              <p className="font-mono-spec mt-3 text-lg font-medium text-[#232A26]">
                {formatRupiah(order.grandTotal)}
              </p>
            </div>

            <div className="flex-1 space-y-4">
              <div className="space-y-2.5 text-sm leading-relaxed text-[#525E57]">
                <p>
                  Pesanan otomatis diteruskan ke Barista dan Dapur Warung begitu pembayaran
                  diterima.
                </p>
                <div className="flex flex-wrap gap-1.5 font-mono-spec text-[11px] text-[#232A26]">
                  {["GoPay", "OVO", "DANA", "ShopeePay", "BCA", "Mandiri", "BRI"].map((w) => (
                    <span
                      key={w}
                      className="rounded-full border border-[#E3DED5] bg-[#FAF7F2] px-2.5 py-0.5"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadQris}
                  className="press-tactile min-h-11 rounded-full bg-[#232A26] px-4 text-xs font-semibold text-white hover:bg-[#356854]"
                >
                  Simpan Gambar QRIS
                </button>
                <button
                  type="button"
                  onClick={fetchOrder}
                  className="press-tactile min-h-11 rounded-full border border-[#E3DED5] bg-[#FAF7F2] px-4 text-xs font-semibold text-[#232A26] hover:bg-[#F3EDE2]"
                >
                  Periksa Status Bayar
                </button>
              </div>

              {order.paymentProvider === "MOCK_QRIS" ? (
                <div className="border-t border-[#E3DED5] pt-3">
                  <button
                    type="button"
                    disabled={settling}
                    onClick={handleConfirmPayment}
                    className="press-tactile min-h-12 w-full rounded-full bg-[#356854] px-5 text-xs font-semibold text-white hover:bg-[#295242] disabled:opacity-60"
                  >
                    {settling ? "Memverifikasi pembayaran..." : "Saya Sudah Membayar QRIS"}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* Waiting for Cashier Confirmation */}
      {order.paymentStatus === "PENDING_CASH" ? (
        <section className="rounded-[24px] border border-[#E7D3C7] bg-[#F7ECE6] p-5 sm:p-6">
          <h2 className="font-display text-xl font-medium text-[#232A26]">
            Tunjukkan Kode Pesanan ke Meja Kasir
          </h2>
          <p className="mt-1.5 text-sm text-[#5B4A42]">
            Pesanan akan langsung masuk ke layar Barista dan Dapur segera setelah kasir
            mengonfirmasi pembayaran tunai atau EDC Anda.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E3DED5] bg-white p-4">
            <div>
              <p className="text-xs text-[#525E57]">Kode Pesanan</p>
              <p className="font-display text-2xl font-medium text-[#232A26]">
                {order.orderNumber}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#525E57]">Total Bayar di Kasir</p>
              <p className="font-mono-spec text-xl font-medium text-[#9A4E31]">
                {formatRupiah(order.grandTotal)}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Paid Dual-Station Live Order Tracker */}
      {order.paymentStatus === "PAID" ? (
        <section className="space-y-4">
          <div className="flex items-center gap-3 rounded-[20px] border border-[#DCE6DF] bg-[#EAF2EC] px-4 py-3.5 text-[#232A26]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#356854] text-white">
              <CheckMarkIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">
                {allServed
                  ? "Seluruh pesanan telah diantar ke meja Anda. Selamat menikmati."
                  : "Pembayaran Lunas. Pesanan sedang disiapkan sesuai station."}
              </p>
              <p className="text-xs text-[#356854]">
                Lunas pada {order.paidAt ? formatDateTimeId(order.paidAt) : "-"}
              </p>
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              baristaItems.length > 0 && kitchenItems.length > 0
                ? "md:grid-cols-2"
                : ""
            }`}
          >
            {baristaItems.length > 0 ? (
              <StationProgressCard
                title="Station Barista (Minuman)"
                etaLabel="~4 mnt"
                tone="sage"
                icon={<CoffeeCupIcon className="h-5 w-5 text-[#356854]" />}
                items={baristaItems}
              />
            ) : null}

            {kitchenItems.length > 0 ? (
              <StationProgressCard
                title="Station Dapur Warung (Makanan)"
                etaLabel="~8 mnt"
                tone="peach"
                icon={<BowlIcon className="h-5 w-5 text-[#9A4E31]" />}
                items={kitchenItems}
              />
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Digital Receipt */}
      <section className="rounded-[24px] border border-[#E3DED5] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3DED5] pb-3">
          <h2 className="font-display text-lg font-medium text-[#232A26]">
            Struk Digital Pesanan
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySplitBill}
              className="press-tactile min-h-8 rounded-full border border-[#E3DED5] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#232A26] hover:bg-[#EAF2EC]"
            >
              {copiedBill ? "Ringkasan Tersalin" : "Salin Patungan"}
            </button>
            <span className="font-mono-spec rounded-full bg-[#F3EDE2] px-3 py-1 text-xs font-medium text-[#232A26]">
              {PAYMENT_STATUS_LABEL[order.paymentStatus]}
            </span>
          </div>
        </div>

        <ul className="mt-3 divide-y divide-[#E3DED5]/80">
          {order.items.map((item) => (
            <li key={item.id} className="py-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#232A26]">
                    {item.quantity}x {item.title}
                  </p>
                  {item.instructions.length > 0 ? (
                    <p className="mt-0.5 text-xs text-[#525E57]">
                      {item.instructions
                        .map((ins) => `${ins.label}: ${ins.value}`)
                        .join(" · ")}
                    </p>
                  ) : null}
                </div>
                <p className="font-mono-spec shrink-0 text-sm font-medium text-[#232A26]">
                  {formatRupiah(item.unitPrice * item.quantity)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        {order.notes ? (
          <p className="mt-2 rounded-[12px] bg-[#FAF7F2] px-3 py-2 text-xs text-[#525E57]">
            Catatan meja: {order.notes}
          </p>
        ) : null}

        <div className="mt-4 space-y-1.5 border-t border-[#E3DED5] pt-3 text-sm">
          <div className="flex justify-between text-[#525E57]">
            <span>Subtotal</span>
            <span className="font-mono-spec">{formatRupiah(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#525E57]">
            <span>Biaya Layanan (5%)</span>
            <span className="font-mono-spec">{formatRupiah(order.serviceAmount)}</span>
          </div>
          <div className="flex justify-between text-[#525E57]">
            <span>PB1 Restoran (10%)</span>
            <span className="font-mono-spec">{formatRupiah(order.taxAmount)}</span>
          </div>
          <div className="flex justify-between pt-1.5 font-semibold text-[#232A26]">
            <span>Total</span>
            <span className="font-mono-spec">{formatRupiah(order.grandTotal)}</span>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <Link
          href={menuHref}
          className="press-tactile inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-[#356854] px-5 text-sm font-semibold text-white hover:bg-[#295242]"
        >
          Pesan Lagi untuk {order.table.name}
        </Link>
        <button
          type="button"
          onClick={() => setServiceOpen(true)}
          className="press-tactile inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-[#E3DED5] bg-white px-5 text-sm font-semibold text-[#232A26] hover:bg-[#F3EDE2]"
        >
          <BellServiceIcon className="h-4 w-4 text-[#356854]" />
          <span>Panggil Pelayan / Alat Makan</span>
        </button>
      </div>

      <ServiceCallModal
        open={serviceOpen}
        onClose={() => setServiceOpen(false)}
        tableCode={tableCode}
        tableToken={tableToken}
        tableName={order.table.name}
        orderId={order.id}
      />
    </div>
  );
}

function StationProgressCard({
  title,
  etaLabel,
  tone,
  icon,
  items,
}: {
  title: string;
  etaLabel: string;
  tone: "sage" | "peach";
  icon: React.ReactNode;
  items: OrderDetailDTO["items"];
}) {
  const accentBar = tone === "sage" ? "bg-[#356854]" : "bg-[#9A4E31]";
  const etaClass =
    tone === "sage"
      ? "bg-[#EAF2EC] text-[#356854]"
      : "bg-[#F7ECE6] text-[#9A4E31]";
  return (
    <div className="rounded-[22px] border border-[#E3DED5] bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 border-b border-[#E3DED5] pb-3">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="font-display text-base font-medium text-[#232A26]">
            {title}
          </h3>
        </div>
        <span className={`font-mono-spec rounded-full px-2.5 py-0.5 text-[11px] font-medium ${etaClass}`}>
          {etaLabel}
        </span>
      </div>

      <ul className="mt-3.5 space-y-4">
        {items.map((item) => {
          const currentIdx = STAGES.indexOf(item.ticketStatus);
          return (
            <li key={item.id} className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-[#232A26]">
                  {item.quantity}x {item.title}
                </p>
                <span
                  className={`font-mono-spec shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    item.ticketStatus === "READY" || item.ticketStatus === "SERVED"
                      ? "bg-[#EAF2EC] text-[#356854]"
                      : item.ticketStatus === "PREPARING"
                        ? "bg-[#F7ECE6] text-[#9A4E31]"
                        : "bg-[#F3EDE2] text-[#525E57]"
                  }`}
                >
                  {TICKET_STATUS_LABEL[item.ticketStatus]}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {STAGES.map((stage, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <div key={stage} className="space-y-1">
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          done ? accentBar : "bg-[#E3DED5]"
                        }`}
                      />
                      <span
                        className={`block text-[10px] font-semibold ${
                          done ? "text-[#232A26]" : "text-[#525E57]"
                        }`}
                      >
                        {STAGE_SHORT_LABEL[stage]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
