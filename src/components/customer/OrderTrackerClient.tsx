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
  const [settling, setSettling] = useState(false);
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

  const menuHref = `/m/${encodeURIComponent(tableCode)}?t=${encodeURIComponent(tableToken)}`;

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-sm font-medium text-[#4B534D]">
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
          className="mt-4 inline-flex min-h-11 items-center rounded-[10px] bg-[#1B4D3E] px-4 text-sm font-semibold text-white"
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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#4B534D]">
            {order.table.name} · Pemesan: {order.customerName}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#141715] sm:text-3xl">
            Pesanan {order.orderNumber}
          </h1>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            liveConnected
              ? "bg-[#E4EFE9] text-[#1B4D3E]"
              : "bg-[#EEF1EC] text-[#4B534D]"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              liveConnected ? "bg-[#1B4D3E]" : "bg-[#7A847D]"
            }`}
            aria-hidden="true"
          />
          {liveConnected ? "Terhubung Real-Time" : "Menyinkronkan"}
        </span>
      </div>

      {/* Commercial QRIS Payment Card */}
      {order.paymentStatus === "PENDING_PAYMENT" ? (
        <section className="border border-[#CFC8BA] bg-[#FAF8F4] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFC8BA] pb-4">
            <div>
              <h2 className="font-display text-xl font-medium text-[#181A17]">
                Pembayaran QRIS TEGUK
              </h2>
              <p className="mt-0.5 text-xs text-[#4B4F48]">
                Pindai atau simpan gambar QRIS lalu bayar melalui aplikasi bank atau e-wallet.
              </p>
            </div>
            {countdown ? (
              <span className="font-mono-spec bg-[#FAE6E4] px-3 py-1 text-xs font-medium text-[#A61E14]">
                Batas bayar {countdown}
              </span>
            ) : null}
          </div>

          <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <div className="dark-surface flex flex-col items-center bg-[#162922] p-4 text-[#EFEBE3]">
              <span className="font-mono-spec text-[11px] font-medium tracking-[0.14em] text-[#E8B87E]">
                QRIS / TEGUK KOPI &amp; WARUNG
              </span>
              {order.qrisDataUrl ? (
                <img
                  src={order.qrisDataUrl}
                  alt={`Kode QRIS untuk pesanan ${order.orderNumber}`}
                  width={220}
                  height={220}
                  className="mt-2.5 h-52 w-52 bg-white p-2.5"
                />
              ) : null}
              <p className="font-mono-spec mt-3 text-lg font-medium text-[#EFEBE3]">
                {formatRupiah(order.grandTotal)}
              </p>
            </div>

            <div className="flex-1 space-y-4">
              <div className="space-y-2.5 text-sm leading-relaxed text-[#4B4F48]">
                <p>
                  Pesanan otomatis diteruskan ke Barista dan Dapur Warung begitu pembayaran
                  diterima.
                </p>
                <div className="flex flex-wrap gap-1.5 font-mono-spec text-[11px] text-[#181A17]">
                  {["GoPay", "OVO", "DANA", "ShopeePay", "BCA", "Mandiri", "BRI"].map((w) => (
                    <span
                      key={w}
                      className="border border-[#CFC8BA] bg-[#EFEBE3] px-2.5 py-0.5"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadQris}
                  className="press-tactile min-h-11 rounded-[6px] bg-[#181A17] px-4 text-xs font-semibold text-[#EFEBE3] hover:bg-[#1B4D3E]"
                >
                  Simpan Gambar QRIS
                </button>
                <button
                  type="button"
                  onClick={fetchOrder}
                  className="press-tactile min-h-11 rounded-[6px] border border-[#CFC8BA] bg-[#EFEBE3] px-4 text-xs font-semibold text-[#181A17] hover:bg-[#E3DDD2]"
                >
                  Periksa Status Bayar
                </button>
              </div>

              {order.paymentProvider === "MOCK_QRIS" ? (
                <div className="border-t border-[#CFC8BA] pt-3">
                  <button
                    type="button"
                    disabled={settling}
                    onClick={handleConfirmPayment}
                    className="press-tactile min-h-11 w-full rounded-[6px] bg-[#1B4D3E] px-4 text-xs font-semibold text-white hover:bg-[#13392D] disabled:opacity-60"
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
        <section className="rounded-[16px] border border-[#8C5225] bg-[#F5EBE1] p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold text-[#141715]">
            Tunjukkan Kode Pesanan ke Meja Kasir
          </h2>
          <p className="mt-1.5 text-sm text-[#4B534D]">
            Pesanan akan langsung masuk ke layar Barista dan Dapur segera setelah kasir
            mengonfirmasi pembayaran tunai atau EDC Anda.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#D8DDD6] bg-white p-4">
            <div>
              <p className="text-xs text-[#4B534D]">Kode Pesanan</p>
              <p className="font-display text-2xl font-semibold text-[#141715]">
                {order.orderNumber}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#4B534D]">Total Bayar di Kasir</p>
              <p className="tabular-nums text-xl font-semibold text-[#8C5225]">
                {formatRupiah(order.grandTotal)}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Paid -> Dual-Station Live Order Tracker */}
      {order.paymentStatus === "PAID" ? (
        <section className="space-y-4">
          <div className="flex items-center gap-3 rounded-[14px] border border-[#1B4D3E] bg-[#E4EFE9] px-4 py-3.5 text-[#141715]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1B4D3E] text-white">
              <CheckMarkIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">
                {allServed
                  ? "Seluruh pesanan telah diantar ke meja Anda. Selamat menikmati."
                  : "Pembayaran Lunas. Pesanan sedang disiapkan sesuai station."}
              </p>
              <p className="text-xs text-[#1B4D3E]">
                Lunas pada {order.paidAt ? formatDateTimeId(order.paidAt) : "-"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {baristaItems.length > 0 ? (
              <StationProgressCard
                title="Station Barista (Minuman)"
                icon={<CoffeeCupIcon className="h-5 w-5 text-[#8C5225]" />}
                items={baristaItems}
              />
            ) : null}

            {kitchenItems.length > 0 ? (
              <StationProgressCard
                title="Station Dapur Warung (Makanan)"
                icon={<BowlIcon className="h-5 w-5 text-[#1B4D3E]" />}
                items={kitchenItems}
              />
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Digital Receipt */}
      <section className="border border-[#CFC8BA] bg-[#FAF8F4] p-5">
        <div className="flex items-center justify-between gap-2 border-b border-[#CFC8BA] pb-3">
          <h2 className="font-display text-lg font-medium text-[#181A17]">
            Struk Digital Pesanan
          </h2>
          <span className="font-mono-spec bg-[#E3DDD2] px-2.5 py-0.5 text-xs font-medium text-[#181A17]">
            {PAYMENT_STATUS_LABEL[order.paymentStatus]}
          </span>
        </div>

        <ul className="mt-3 divide-y divide-[#CFC8BA]/70">
          {order.items.map((item) => (
            <li key={item.id} className="py-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#181A17]">
                    {item.quantity}x {item.title}
                  </p>
                  {item.instructions.length > 0 ? (
                    <p className="mt-0.5 text-xs text-[#4B4F48]">
                      {item.instructions
                        .map((ins) => `${ins.label}: ${ins.value}`)
                        .join(" · ")}
                    </p>
                  ) : null}
                </div>
                <p className="font-mono-spec shrink-0 text-sm font-medium text-[#181A17]">
                  {formatRupiah(item.unitPrice * item.quantity)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        {order.notes ? (
          <p className="mt-2 bg-[#EFEBE3] px-3 py-2 text-xs text-[#4B4F48]">
            Catatan meja: {order.notes}
          </p>
        ) : null}

        <div className="mt-4 space-y-1.5 border-t border-[#CFC8BA] pt-3 text-sm">
          <div className="flex justify-between text-[#4B4F48]">
            <span>Subtotal</span>
            <span className="font-mono-spec">{formatRupiah(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#4B4F48]">
            <span>Biaya Layanan (5%)</span>
            <span className="font-mono-spec">{formatRupiah(order.serviceAmount)}</span>
          </div>
          <div className="flex justify-between text-[#4B4F48]">
            <span>PB1 Restoran (10%)</span>
            <span className="font-mono-spec">{formatRupiah(order.taxAmount)}</span>
          </div>
          <div className="flex justify-between pt-1.5 font-semibold text-[#181A17]">
            <span>Total</span>
            <span className="font-mono-spec">{formatRupiah(order.grandTotal)}</span>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href={menuHref}
          className="press-tactile inline-flex min-h-12 flex-1 items-center justify-center rounded-[6px] bg-[#181A17] px-4 text-sm font-semibold text-[#EFEBE3] hover:bg-[#1B4D3E]"
        >
          Pesan Lagi untuk {order.table.name}
        </Link>
        <button
          type="button"
          onClick={() => setServiceOpen(true)}
          className="press-tactile inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[6px] border border-[#CFC8BA] bg-[#FAF8F4] px-4 text-sm font-semibold text-[#181A17] hover:bg-[#E3DDD2]"
        >
          <BellServiceIcon className="h-4 w-4 text-[#1B4D3E]" />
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
    <div className="border border-[#CFC8BA] bg-[#FAF8F4] p-4">
      <div className="flex items-center gap-2 border-b border-[#CFC8BA] pb-3">
        {icon}
        <h3 className="font-display text-base font-medium text-[#181A17]">
          {title}
        </h3>
      </div>

      <ul className="mt-3 space-y-3.5">
        {items.map((item) => {
          const currentIdx = STAGES.indexOf(item.ticketStatus);
          return (
            <li key={item.id} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-[#181A17]">
                  {item.quantity}x {item.title}
                </p>
                <span
                  className={`font-mono-spec shrink-0 px-2 py-0.5 text-[11px] font-medium ${
                    item.ticketStatus === "READY" || item.ticketStatus === "SERVED"
                      ? "bg-[#DDE9E2] text-[#1B4D3E]"
                      : item.ticketStatus === "PREPARING"
                        ? "bg-[#F3E6DA] text-[#8B4519]"
                        : "bg-[#E3DDD2] text-[#4B4F48]"
                  }`}
                >
                  {TICKET_STATUS_LABEL[item.ticketStatus]}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                {STAGES.map((stage, idx) => (
                  <div
                    key={stage}
                    className={`h-1.5 ${
                      idx <= currentIdx ? "bg-[#1B4D3E]" : "bg-[#E3DDD2]"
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
