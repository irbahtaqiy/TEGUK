import type { PaymentStatus, ServiceRequestType, TicketStatus } from "./types";

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = new Intl.NumberFormat("id-ID").format(Math.abs(rounded));
  return rounded < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatTimeId(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatDateTimeId(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function elapsedMinutes(iso: string | Date, nowMs: number = Date.now()): number {
  const started = typeof iso === "string" ? new Date(iso).getTime() : iso.getTime();
  return Math.max(0, Math.floor((nowMs - started) / 60000));
}

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING_PAYMENT: "Menunggu QRIS",
  PENDING_CASH: "Menunggu Konfirmasi Kasir",
  PAID: "Lunas",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
};

export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  WAITING: "Dalam Antrean",
  PREPARING: "Sedang Disiapkan",
  READY: "Siap Diantar",
  SERVED: "Sudah Diantar",
};

export const SERVICE_REQUEST_LABEL: Record<ServiceRequestType, string> = {
  WATER: "Minta Air Mineral",
  CUTLERY: "Minta Alat Makan / Sedotan",
  TISSUE: "Minta Tisu Tambahan",
  CLEAN_TABLE: "Bersihkan Meja",
  CALL_STAFF: "Panggil Pelayan ke Meja",
};
