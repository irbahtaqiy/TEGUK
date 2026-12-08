"use client";

import React, { useCallback, useEffect, useState } from "react";
import { StaffNavBar } from "@/components/staff/StaffNavBar";
import {
  elapsedMinutes,
  formatRupiah,
  formatTimeId,
  PAYMENT_STATUS_LABEL,
  SERVICE_REQUEST_LABEL,
} from "@/lib/format";
import type { PaymentStatus, ServiceRequestType, StaffRole } from "@/lib/types";

interface CashierOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  grandTotal: number;
  createdAt: string;
  table: { code: string; name: string; area: string };
  items: Array<{ id: string; title: string; quantity: number; station: string }>;
}

interface CashierServiceCall {
  id: string;
  requestType: ServiceRequestType;
  note: string | null;
  createdAt: string;
  table: { code: string; name: string; area: string };
}

interface TableStatusRow {
  id: string;
  code: string;
  name: string;
  area: string;
  seats: number;
  activeOrderCount: number;
  hasPendingCash: boolean;
  openCallCount: number;
  state: "IDLE" | "OCCUPIED" | "CALLING";
}

interface CashierPayload {
  summary: {
    pendingCashCount: number;
    openCallsCount: number;
    paidOrdersToday: number;
    totalRevenueToday: number;
  };
  pendingCash: CashierOrder[];
  recentOrders: CashierOrder[];
  tables: TableStatusRow[];
  openCalls: CashierServiceCall[];
}

export function CashierConsoleClient({
  session,
}: {
  session: { userId: string; name: string; role: StaffRole };
}) {
  const [data, setData] = useState<CashierPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/staff/cashier", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat data konsol kasir.");
      const json = (await res.json()) as CashierPayload;
      setData(json);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Koneksi kasir terganggu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const es = new EventSource("/api/events/staff");
    es.onopen = () => setLiveConnected(true);
    es.onerror = () => setLiveConnected(false);
    es.onmessage = () => {
      loadData();
    };
    return () => es.close();
  }, [loadData]);

  async function confirmCashOrder(orderId: string) {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/staff/orders/${encodeURIComponent(orderId)}/confirm-cash`, {
        method: "POST",
      });
      if (res.ok) await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function resolveServiceCall(callId: string) {
    setBusyId(callId);
    try {
      const res = await fetch(
        `/api/staff/service-calls/${encodeURIComponent(callId)}/resolve`,
        { method: "POST" }
      );
      if (res.ok) await loadData();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-dvh bg-[#F7F8F6] text-[#141715]">
      <StaffNavBar
        staffName={session.name}
        staffRole={session.role}
        liveConnected={liveConnected}
      />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#1E1611] sm:text-3xl">
              Konsol Kasir &amp; Floor Meja
            </h1>
            <p className="mt-1 text-sm text-[#5C4D42]">
              Konfirmasi pembayaran tunai agar tiket langsung diteruskan ke Barista dan Dapur, serta
              tangani panggilan meja.
            </p>
          </div>
          {data ? (
            <div className="flex flex-wrap gap-3 text-xs">
              <div className="rounded-[12px] border border-[#E2D7C8] bg-white px-4 py-2.5">
                <span className="block text-[#5C4D42]">Lunas Hari Ini</span>
                <span className="mt-0.5 block tabular-nums text-base font-semibold text-[#1E1611]">
                  {data.summary.paidOrdersToday} pesanan ·{" "}
                  {formatRupiah(data.summary.totalRevenueToday)}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {loading ? (
          <p className="text-sm text-[#5C4D42]">Memuat antrean kasir dan status meja...</p>
        ) : errorMsg || !data ? (
          <div className="rounded-[14px] border border-[#B42318] bg-[#FCEAE8] p-5 text-sm text-[#B42318]">
            {errorMsg || "Data tidak tersedia."}
          </div>
        ) : (
          <>
            {/* Primary Action Area: Pending Cash Confirmations + Open Service Calls */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="rounded-[16px] border border-[#E2D7C8] bg-white p-5 lg:col-span-7">
                <div className="flex items-center justify-between gap-2 border-b border-[#EFE8DC] pb-3">
                  <h2 className="font-display text-lg font-semibold text-[#1E1611]">
                    Antrean Bayar di Kasir ({data.pendingCash.length})
                  </h2>
                  <span className="text-xs font-medium text-[#5C4D42]">
                    Belum masuk KDS sebelum lunas
                  </span>
                </div>

                {data.pendingCash.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#5C4D42]">
                    Tidak ada pesanan tunai yang menunggu konfirmasi saat ini.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {data.pendingCash.map((ord) => (
                      <li
                        key={ord.id}
                        className="rounded-[14px] border border-[#A84A14]/40 bg-[#FAF6F0] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <span className="inline-block rounded-full bg-[#F6E7DC] px-2.5 py-0.5 text-xs font-semibold text-[#A84A14]">
                              {ord.table.name} ({ord.table.code})
                            </span>
                            <h3 className="mt-1 text-base font-semibold text-[#1E1611]">
                              {ord.orderNumber} · {ord.customerName}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#5C4D42]">
                              Dibuat {formatTimeId(ord.createdAt)} ·{" "}
                              {ord.items.map((i) => `${i.quantity}x ${i.title}`).join(", ")}
                            </p>
                          </div>
                          <p className="tabular-nums text-lg font-semibold text-[#1E1611]">
                            {formatRupiah(ord.grandTotal)}
                          </p>
                        </div>

                        <div className="mt-3 flex justify-end">
                          <button
                            type="button"
                            disabled={busyId === ord.id}
                            onClick={() => confirmCashOrder(ord.id)}
                            className="min-h-11 rounded-[10px] bg-[#245B3F] px-4 text-xs font-semibold text-white hover:bg-[#1C4832] disabled:opacity-50"
                          >
                            {busyId === ord.id
                              ? "Mengirim ke KDS..."
                              : "Konfirmasi Lunas & Kirim ke Barista/Dapur"}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-[16px] border border-[#E2D7C8] bg-white p-5 lg:col-span-5">
                <div className="flex items-center justify-between gap-2 border-b border-[#EFE8DC] pb-3">
                  <h2 className="font-display text-lg font-semibold text-[#1E1611]">
                    Panggilan Pelayan ({data.openCalls.length})
                  </h2>
                </div>

                {data.openCalls.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#5C4D42]">
                    Semua meja tenang, belum ada panggilan bantuan aktif.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {data.openCalls.map((call) => (
                      <li
                        key={call.id}
                        className="rounded-[14px] border border-[#B42318]/40 bg-[#FCEAE8] p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[#1E1611]">
                              {call.table.name} ({call.table.area})
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-[#B42318]">
                              {SERVICE_REQUEST_LABEL[call.requestType]}
                            </p>
                            {call.note ? (
                              <p className="mt-1 text-xs text-[#5C4D42]">
                                Catatan: {call.note}
                              </p>
                            ) : null}
                            <p className="mt-1 text-[11px] text-[#5C4D42]">
                              {elapsedMinutes(call.createdAt)} menit lalu
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busyId === call.id}
                            onClick={() => resolveServiceCall(call.id)}
                            className="min-h-11 shrink-0 rounded-[10px] bg-[#1E1611] px-3.5 text-xs font-semibold text-white hover:bg-[#3A2D25] disabled:opacity-50"
                          >
                            Tandai Selesai
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Floor Map */}
            <section>
              <h2 className="font-display text-xl font-semibold text-[#1E1611]">
                Status Meja Real-Time
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {data.tables.map((t) => (
                  <div
                    key={t.id}
                    className={`rounded-[14px] border p-3.5 ${
                      t.state === "CALLING"
                        ? "border-[#B42318] bg-[#FCEAE8]"
                        : t.state === "OCCUPIED"
                          ? "border-[#A84A14] bg-[#F6E7DC]"
                          : "border-[#E2D7C8] bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-semibold text-[#1E1611]">
                        {t.code}
                      </span>
                      <span className="text-[11px] font-semibold text-[#5C4D42]">
                        {t.state === "CALLING"
                          ? "Panggil Staf"
                          : t.state === "OCCUPIED"
                            ? "Aktif"
                            : "Kosong"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5C4D42]">{t.area}</p>
                    {t.activeOrderCount > 0 ? (
                      <p className="mt-1 text-[11px] font-semibold text-[#A84A14]">
                        {t.activeOrderCount} pesanan aktif
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>

            {/* Recent Orders Table */}
            <section className="rounded-[16px] border border-[#E2D7C8] bg-white p-5">
              <h2 className="font-display text-lg font-semibold text-[#1E1611]">
                Transaksi Hari Ini
              </h2>
              {data.recentOrders.length === 0 ? (
                <p className="mt-4 text-sm text-[#5C4D42]">
                  Belum ada pesanan masuk hari ini.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2D7C8] text-xs text-[#5C4D42]">
                        <th className="py-2.5 pr-4 font-semibold">Kode &amp; Waktu</th>
                        <th className="py-2.5 pr-4 font-semibold">Meja &amp; Pemesan</th>
                        <th className="py-2.5 pr-4 font-semibold">Metode</th>
                        <th className="py-2.5 pr-4 font-semibold">Status</th>
                        <th className="py-2.5 text-right font-semibold">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE8DC]">
                      {data.recentOrders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-3 pr-4">
                            <span className="block font-semibold text-[#1E1611]">
                              {ord.orderNumber}
                            </span>
                            <span className="text-xs text-[#5C4D42]">
                              {formatTimeId(ord.createdAt)}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <span className="block font-medium text-[#1E1611]">
                              {ord.table.name}
                            </span>
                            <span className="text-xs text-[#5C4D42]">
                              {ord.customerName}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-xs font-semibold text-[#5C4D42]">
                            {ord.paymentMethod}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                ord.paymentStatus === "PAID"
                                  ? "bg-[#E3F0E8] text-[#245B3F]"
                                  : ord.paymentStatus === "PENDING_CASH"
                                    ? "bg-[#F6E7DC] text-[#A84A14]"
                                    : "bg-[#EFE8DC] text-[#5C4D42]"
                              }`}
                            >
                              {PAYMENT_STATUS_LABEL[ord.paymentStatus]}
                            </span>
                          </td>
                          <td className="py-3 text-right tabular-nums font-semibold text-[#1E1611]">
                            {formatRupiah(ord.grandTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
