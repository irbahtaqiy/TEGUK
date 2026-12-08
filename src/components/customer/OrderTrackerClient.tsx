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
  const [simulating, setSimulating] = useState(false);
  const [countdown, setCountdown] = useState<string>("");
  const [serviceOpen, setServiceOpen] = useState(false);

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

  // Real-time SSE subscription for payment confirmation and KDS ticket bumps.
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
    return () => {
      es.close();
    };
  }, [orderId, fetchOrder]);

  // Fallback polling while waiting for payment (protects against delayed webhooks).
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

  // Countdown display for dynamic QRIS expiry.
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

  async function handleSimulateQrisPay() {
    setSimulating(true);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderId)}/simulate-pay`,
        { method: "POST" }
      );
      if (res.ok) {
        await fetchOrder();
      }
    } finally {
      setSimulating(false);
    }
  }

  function handleDownloadQris() {
    if (!order?.qrisDataUrl) return;
    const link = document.createElement("a");
    link.href = order.qrisDataUrl;
    link.download = `QRIS-${order.orderNumber}.png`;
    link.click();
  }

  const menuHref = `/m/${encodeURIComponent(tableCode)}?t=${encodeURIComponent(tableToken)}`;

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-sm font-medium text-[#5C4D42]">
          Memuat status pesanan Anda...
        </p>
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-[14px] border border-[#B42318] bg-[#FCEAE8] p-5 text-sm text-[#B42318]">
          {errorMsg || "Pesanan tidak ditemukan."}
        </div>
        <Link
          href={menuHref}
          className="mt-4 inline-flex min-h-11 items-center rounded-[10px] bg-[#A84A14] px-4 text-sm font-semibold text-white"
        >
          Kembali ke Menu Meja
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
    <div className="mx-auto max-w-3xl space-y-6 px-4 pt-6 sm:px-6">
      {/* Header Summary */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#5C4D42]">
            {order.table.name} · Pemesan: {order.customerName}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#1E1611] sm:text-3xl">
            Pesanan {order.orderNumber}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              liveConnected
                ? "bg-[#E3F0E8] text-[#245B3F]"
                : "bg-[#EFE8DC] text-[#5C4D42]"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                liveConnected ? "bg-[#245B3F]" : "bg-[#7A6A5E]"
              }`}
              aria-hidden="true"
            />
            {liveConnected ? "Pembaruan Langsung Aktif" : "Menyinkronkan"}
          </span>
        </div>
      </div>

      {/* State 1: Waiting for Dynamic QRIS Payment */}
      {order.paymentStatus === "PENDING_PAYMENT" ? (
        <section className="rounded-[16px] border border-[#D6C8B6] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE8DC] pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1E1611]">
                Selesaikan Pembayaran QRIS
              </h2>
              <p className="mt-0.5 text-xs text-[#5C4D42]">
                Simpan gambar QRIS lalu bayar lewat m-banking atau e-wallet pilihan Anda.
              </p>
            </div>
            {countdown ? (
              <span className="rounded-full bg-[#FCEAE8] px-3 py-1 tabular-nums text-xs font-semibold text-[#B42318]">
                Berlaku {countdown}
              </span>
            ) : null}
          </div>

          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <div className="flex flex-col items-center rounded-[14px] border border-[#E2D7C8] bg-[#FAF6F0] p-4">
              {order.qrisDataUrl ? (
                <img
                  src={order.qrisDataUrl}
                  alt={`Kode QRIS untuk pesanan ${order.orderNumber}`}
                  width={220}
                  height={220}
                  className="h-52 w-52 rounded-[10px] bg-white p-2"
                />
              ) : null}
              <p className="mt-2 tabular-nums text-lg font-semibold text-[#1E1611]">
                {formatRupiah(order.grandTotal)}
              </p>
            </div>

            <div className="flex-1 space-y-3">
              <p className="text-sm leading-relaxed text-[#5C4D42]">
                Begitu pembayaran terkonfirmasi, pesanan Anda otomatis dikirim ke layar
                Barista dan Dapur tanpa perlu antre di kasir.
              </p>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadQris}
                  className="min-h-11 rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-4 text-xs font-semibold text-[#1E1611] hover:bg-[#EFE8DC]"
                >
                  Simpan Gambar QRIS
                </button>
                <button
                  type="button"
                  onClick={fetchOrder}
                  className="min-h-11 rounded-[10px] border border-[#D6C8B6] bg-white px-4 text-xs font-semibold text-[#1E1611] hover:bg-[#EFE8DC]"
                >
                  Cek Status Bayar
                </button>
              </div>

              {order.paymentProvider === "MOCK_QRIS" ? (
                <div className="mt-4 rounded-[12px] border border-[#A84A14]/40 bg-[#F6E7DC] p-4">
                  <p className="text-xs font-semibold text-[#1E1611]">
                    Mode Simulasi Pembayaran Lokal (MOCK_QRIS)
                  </p>
                  <p className="mt-1 text-xs text-[#5C4D42]">
                    Gunakan tombol ini untuk menyimulasikan settlement webhook QRIS secara
                    instan dan langsung meneruskan tiket ke KDS Barista &amp; Dapur.
                  </p>
                  <button
                    type="button"
                    disabled={simulating}
                    onClick={handleSimulateQrisPay}
                    className="mt-3 min-h-11 w-full rounded-[10px] bg-[#A84A14] px-4 text-xs font-semibold text-white hover:bg-[#9A3412] disabled:opacity-60"
                  >
                    {simulating ? "Memproses konfirmasi..." : "Simulasikan Bayar QRIS Lunas"}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* State 2: Waiting for Cashier Confirmation */}
      {order.paymentStatus === "PENDING_CASH" ? (
        <section className="rounded-[16px] border border-[#A84A14] bg-[#F6E7DC] p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold text-[#1E1611]">
            Tunjukkan Kode Pesanan ke Meja Kasir
          </h2>
          <p className="mt-1.5 text-sm text-[#5C4D42]">
            Pesanan akan langsung masuk ke Barista dan Dapur segera setelah kasir mengonfirmasi
            pembayaran tunai atau EDC Anda.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E2D7C8] bg-white p-4">
            <div>
              <p className="text-xs text-[#5C4D42]">Kode Pesanan</p>
              <p className="font-display text-2xl font-semibold text-[#1E1611]">
                {order.orderNumber}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#5C4D42]">Total Bayar di Kasir</p>
              <p className="tabular-nums text-xl font-semibold text-[#A84A14]">
                {formatRupiah(order.grandTotal)}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* State 3: Paid -> Dual-Station Live Order Tracker */}
      {order.paymentStatus === "PAID" ? (
        <section className="space-y-4">
          <div className="flex items-center gap-3 rounded-[14px] border border-[#245B3F] bg-[#E3F0E8] px-4 py-3.5 text-[#1E1611]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#245B3F] text-white">
              <CheckMarkIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">
                {allServed
                  ? "Seluruh pesanan telah diantar ke meja Anda. Selamat menikmati."
                  : "Pembayaran Lunas. Pesanan sedang diproses sesuai station."}
              </p>
              <p className="text-xs text-[#245B3F]">
                Lunas pada {order.paidAt ? formatDateTimeId(order.paidAt) : "-"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {baristaItems.length > 0 ? (
              <StationProgressCard
                title="Station Barista (Minuman)"
                icon={<CoffeeCupIcon className="h-5 w-5 text-[#A84A14]" />}
                items={baristaItems}
              />
            ) : null}

            {kitchenItems.length > 0 ? (
              <StationProgressCard
                title="Station Kitchen (Makanan)"
                icon={<BowlIcon className="h-5 w-5 text-[#245B3F]" />}
                items={kitchenItems}
              />
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Digital Receipt */}
      <section className="rounded-[16px] border border-[#E2D7C8] bg-white p-5">
        <div className="flex items-center justify-between gap-2 border-b border-[#EFE8DC] pb-3">
          <h2 className="font-display text-lg font-semibold text-[#1E1611]">
            Struk Digital Pesanan
          </h2>
          <span className="rounded-full bg-[#EFE8DC] px-2.5 py-0.5 text-xs font-semibold text-[#5C4D42]">
            {PAYMENT_STATUS_LABEL[order.paymentStatus]}
          </span>
        </div>

        <ul className="mt-3 divide-y divide-[#EFE8DC]">
          {order.items.map((item) => (
            <li key={item.id} className="py-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1E1611]">
                    {item.quantity}x {item.title}
                  </p>
                  {item.instructions.length > 0 ? (
                    <p className="mt-0.5 text-xs text-[#5C4D42]">
                      {item.instructions
                        .map((ins) => `${ins.label}: ${ins.value}`)
                        .join(" · ")}
                    </p>
                  ) : null}
                </div>
                <p className="shrink-0 tabular-nums text-sm font-semibold text-[#1E1611]">
                  {formatRupiah(item.unitPrice * item.quantity)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        {order.notes ? (
          <p className="mt-2 rounded-[10px] bg-[#FAF6F0] px-3 py-2 text-xs text-[#5C4D42]">
            Catatan meja: {order.notes}
          </p>
        ) : null}

        <div className="mt-4 space-y-1.5 border-t border-[#E2D7C8] pt-3 text-sm">
          <div className="flex justify-between text-[#5C4D42]">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatRupiah(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#5C4D42]">
            <span>Biaya Layanan (5%)</span>
            <span className="tabular-nums">{formatRupiah(order.serviceAmount)}</span>
          </div>
          <div className="flex justify-between text-[#5C4D42]">
            <span>PB1 Restoran (10%)</span>
            <span className="tabular-nums">{formatRupiah(order.taxAmount)}</span>
          </div>
          <div className="flex justify-between pt-1.5 font-semibold text-[#1E1611]">
            <span>Total</span>
            <span className="tabular-nums">{formatRupiah(order.grandTotal)}</span>
          </div>
        </div>
      </section>

      {/* Post-order Actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href={menuHref}
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-[10px] bg-[#1E1611] px-4 text-sm font-semibold text-white hover:bg-[#3A2D25]"
        >
          Pesan Lagi untuk {order.table.name}
        </Link>
        <button
          type="button"
          onClick={() => setServiceOpen(true)}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[10px] border border-[#D6C8B6] bg-white px-4 text-sm font-semibold text-[#1E1611] hover:bg-[#EFE8DC]"
        >
          <BellServiceIcon className="h-4 w-4 text-[#A84A14]" />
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
  icon,
  items,
}: {
  title: string;
  icon: React.ReactNode;
  items: OrderDetailDTO["items"];
}) {
  return (
    <div className="rounded-[16px] border border-[#E2D7C8] bg-white p-4">
      <div className="flex items-center gap-2 border-b border-[#EFE8DC] pb-3">
        {icon}
        <h3 className="font-display text-base font-semibold text-[#1E1611]">
          {title}
        </h3>
      </div>

      <ul className="mt-3 space-y-3.5">
        {items.map((item) => {
          const currentIdx = STAGES.indexOf(item.ticketStatus);
          return (
            <li key={item.id} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-[#1E1611]">
                  {item.quantity}x {item.title}
                </p>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    item.ticketStatus === "READY" || item.ticketStatus === "SERVED"
                      ? "bg-[#E3F0E8] text-[#245B3F]"
                      : item.ticketStatus === "PREPARING"
                        ? "bg-[#F6E7DC] text-[#A84A14]"
                        : "bg-[#EFE8DC] text-[#5C4D42]"
                  }`}
                >
                  {TICKET_STATUS_LABEL[item.ticketStatus]}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                {STAGES.map((stage, idx) => (
                  <div
                    key={stage}
                    className={`h-1.5 rounded-full ${
                      idx <= currentIdx ? "bg-[#A84A14]" : "bg-[#EFE8DC]"
                    }`}
                  />
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
