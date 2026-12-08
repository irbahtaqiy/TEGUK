"use client";

import React, { useCallback, useEffect, useState } from "react";
import { StaffNavBar } from "@/components/staff/StaffNavBar";
import { elapsedMinutes, formatTimeId, TICKET_STATUS_LABEL } from "@/lib/format";
import type { KitchenInstruction, StaffRole, Station, TicketStatus } from "@/lib/types";

interface KdsTicket {
  orderId: string;
  orderNumber: string;
  tableCode: string;
  tableName: string;
  tableArea: string;
  customerName: string;
  notes: string | null;
  paidAt: string;
  items: Array<{
    id: string;
    station: Station;
    itemType: string;
    title: string;
    customRecipeName: string | null;
    quantity: number;
    ticketStatus: TicketStatus;
    instructions: KitchenInstruction[];
  }>;
}

const NEXT_STATUS: Record<TicketStatus, { next: TicketStatus; label: string } | null> = {
  WAITING: { next: "PREPARING", label: "Mulai Kerjakan" },
  PREPARING: { next: "READY", label: "Tandai Siap Antar" },
  READY: { next: "SERVED", label: "Sudah Diantar" },
  SERVED: null,
};

export function KdsBoardClient({
  station,
  session,
}: {
  station: Station;
  session: { userId: string; name: string; role: StaffRole };
}) {
  const [tickets, setTickets] = useState<KdsTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);
  const [showServed, setShowServed] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    try {
      const res = await fetch(`/api/staff/kds/${station.toLowerCase()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Gagal memuat tiket KDS.");
      const data = await res.json();
      setTickets(data.tickets || []);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Koneksi KDS bermasalah.");
    } finally {
      setLoading(false);
    }
  }, [station]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    const es = new EventSource("/api/events/staff");
    es.onopen = () => setLiveConnected(true);
    es.onerror = () => setLiveConnected(false);
    es.onmessage = () => {
      loadTickets();
    };
    return () => es.close();
  }, [loadTickets]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  async function bumpItemStatus(itemId: string, nextStatus: TicketStatus) {
    setBusyItemId(itemId);
    try {
      const res = await fetch(`/api/staff/kds/items/${encodeURIComponent(itemId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketStatus: nextStatus }),
      });
      if (res.ok) {
        await loadTickets();
      }
    } finally {
      setBusyItemId(null);
    }
  }

  const visibleTickets = tickets.filter((t) =>
    showServed ? true : t.items.some((i) => i.ticketStatus !== "SERVED")
  );

  const activeItemsCount = tickets
    .flatMap((t) => t.items)
    .filter((i) => i.ticketStatus !== "SERVED").length;

  return (
    <div className="kds-surface min-h-dvh bg-[#111315] text-[#F4F5F6]">
      <StaffNavBar
        staffName={session.name}
        staffRole={session.role}
        liveConnected={liveConnected}
        dark
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E343B] pb-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#F4F5F6] sm:text-3xl">
              KDS {station === "BARISTA" ? "Barista Station" : "Kitchen Station"}
            </h1>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              {activeItemsCount} item aktif menunggu penyelesaian · tiket otomatis masuk setelah
              pembayaran lunas.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowServed((v) => !v)}
              aria-pressed={showServed}
              className={`min-h-11 rounded-[10px] border px-4 text-xs font-semibold transition-colors ${
                showServed
                  ? "border-[#F59E0B] bg-[#F59E0B] text-[#111315]"
                  : "border-[#2E343B] bg-[#1B1F23] text-[#F4F5F6] hover:bg-[#2A2F36]"
              }`}
            >
              {showServed ? "Sembunyikan Tiket Selesai" : "Tampilkan Tiket Selesai"}
            </button>
            <button
              type="button"
              onClick={loadTickets}
              className="min-h-11 rounded-[10px] border border-[#2E343B] bg-[#1B1F23] px-4 text-xs font-semibold text-[#F4F5F6] hover:bg-[#2A2F36]"
            >
              Segarkan
            </button>
          </div>
        </div>

        {loading ? (
          <p className="mt-8 text-sm text-[#9CA3AF]">Memuat papan antrean KDS...</p>
        ) : errorMsg ? (
          <div className="mt-6 rounded-[14px] border border-[#B42318] bg-[#2D1615] p-5 text-sm text-[#FCA5A5]">
            {errorMsg}
          </div>
        ) : visibleTickets.length === 0 ? (
          <div className="mt-8 rounded-[16px] border border-dashed border-[#2E343B] bg-[#1B1F23] px-6 py-14 text-center">
            <p className="font-display text-xl font-semibold text-[#F4F5F6]">
              Antrean {station === "BARISTA" ? "Barista" : "Dapur"} bersih
            </p>
            <p className="mt-1.5 text-sm text-[#9CA3AF]">
              Tiket baru akan muncul otomatis di layar ini segera setelah pelanggan melunasi
              pesanan.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleTickets.map((ticket) => {
              const mins = elapsedMinutes(ticket.paidAt, nowMs);
              const allDone = ticket.items.every((i) => i.ticketStatus === "SERVED");
              const urgency = allDone
                ? { label: "Selesai", badge: "bg-[#193829] text-[#86EFAC]", border: "border-[#2E343B]" }
                : mins >= 10
                  ? { label: `Terlambat ${mins} mnt`, badge: "bg-[#B42318] text-white", border: "border-[#B42318]" }
                  : mins >= 5
                    ? { label: `${mins} mnt berjalan`, badge: "bg-[#F59E0B] text-[#111315]", border: "border-[#F59E0B]" }
                    : { label: `${mins} mnt baru`, badge: "bg-[#245B3F] text-white", border: "border-[#2E343B]" };

              return (
                <article
                  key={ticket.orderId}
                  className={`flex flex-col rounded-[16px] border-2 bg-[#1B1F23] p-4 ${urgency.border}`}
                >
                  <div className="flex items-start justify-between gap-2 border-b border-[#2E343B] pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xl font-semibold text-[#F4F5F6]">
                          {ticket.tableName}
                        </span>
                        <span className="rounded bg-[#2A2F36] px-2 py-0.5 text-xs font-semibold text-[#D1D5DB]">
                          {ticket.tableArea}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#9CA3AF]">
                        {ticket.orderNumber} · {ticket.customerName} · {formatTimeId(ticket.paidAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 tabular-nums text-xs font-semibold ${urgency.badge}`}
                    >
                      {urgency.label}
                    </span>
                  </div>

                  {ticket.notes ? (
                    <div className="mt-3 rounded-[10px] border border-[#F59E0B]/60 bg-[#2E2514] px-3 py-2 text-xs font-semibold text-[#FDE68A]">
                      Catatan Meja: {ticket.notes}
                    </div>
                  ) : null}

                  <ul className="mt-3 space-y-3">
                    {ticket.items.map((item) => {
                      const action = NEXT_STATUS[item.ticketStatus];
                      return (
                        <li
                          key={item.id}
                          className="rounded-[12px] border border-[#2E343B] bg-[#111315] p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#F59E0B]">
                                {item.itemType === "SIGNATURE" ? "Signature" : "Lab Racik Custom"}
                              </span>
                              <h2 className="mt-0.5 font-sans text-base font-semibold text-[#F4F5F6]">
                                {item.quantity}x {item.title}
                              </h2>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#2A2F36] px-2.5 py-0.5 text-[11px] font-semibold text-[#F4F5F6]">
                              {TICKET_STATUS_LABEL[item.ticketStatus]}
                            </span>
                          </div>

                          {item.instructions.length > 0 ? (
                            <dl className="mt-2.5 space-y-1.5 border-t border-[#2E343B] pt-2.5 text-xs">
                              {item.instructions.map((ins, idx) => (
                                <div
                                  key={idx}
                                  className={`flex items-start justify-between gap-2 rounded-[8px] px-2.5 py-1.5 ${
                                    ins.tone === "alert"
                                      ? "bg-[#4A1714] text-[#FECACA]"
                                      : ins.tone === "accent"
                                        ? "bg-[#242B33] text-[#FDE68A]"
                                        : "bg-[#1B1F23] text-[#E5E7EB]"
                                  }`}
                                >
                                  <dt className="font-semibold opacity-80">{ins.label}</dt>
                                  <dd className="text-right font-semibold">{ins.value}</dd>
                                </div>
                              ))}
                            </dl>
                          ) : null}

                          {action ? (
                            <button
                              type="button"
                              disabled={busyItemId === item.id}
                              onClick={() => bumpItemStatus(item.id, action.next)}
                              className={`mt-3 min-h-12 w-full rounded-[10px] px-4 text-sm font-semibold transition-colors disabled:opacity-50 ${
                                item.ticketStatus === "WAITING"
                                  ? "bg-[#F59E0B] text-[#111315] hover:bg-[#D97706]"
                                  : item.ticketStatus === "PREPARING"
                                    ? "bg-[#245B3F] text-white hover:bg-[#1C4832]"
                                    : "bg-[#2A2F36] text-[#F4F5F6] hover:bg-[#3A414A]"
                              }`}
                            >
                              {busyItemId === item.id ? "Memperbarui..." : action.label}
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
