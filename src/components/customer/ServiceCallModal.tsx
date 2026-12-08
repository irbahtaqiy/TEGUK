"use client";

import React, { useState } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { SERVICE_REQUEST_LABEL } from "@/lib/format";
import type { ServiceRequestType } from "@/lib/types";

interface ServiceCallModalProps {
  open: boolean;
  onClose: () => void;
  tableCode: string;
  tableToken: string;
  tableName: string;
  orderId?: string;
}

const REQUEST_OPTIONS: ServiceRequestType[] = [
  "WATER",
  "CUTLERY",
  "TISSUE",
  "CLEAN_TABLE",
  "CALL_STAFF",
];

const QUICK_NOTES = ["2 sedotan", "Tambah es batu", "Sambal dipisah", "Minta sendok garpu"];

function ServiceOptionIcon({ type }: { type: ServiceRequestType }) {
  if (type === "WATER") {
    return (
      <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 text-[#356854]" aria-hidden="true">
        <path d="M10 3.2C10 3.2 5.2 8.8 5.2 12.2C5.2 14.9 7.35 17 10 17C12.65 17 14.8 14.9 14.8 12.2C14.8 8.8 10 3.2 10 3.2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === "CUTLERY") {
    return (
      <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 text-[#9A4E31]" aria-hidden="true">
        <path d="M6.5 3.5V9.5M4.5 3.5V7.5C4.5 8.6 5.4 9.5 6.5 9.5C7.6 9.5 8.5 8.6 8.5 7.5V3.5M6.5 9.5V16.5M13.5 3.5V16.5M13.5 3.5C15 4.2 15.6 6.2 15.6 8.5H13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === "TISSUE") {
    return (
      <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 text-[#425552]" aria-hidden="true">
        <rect x="3.5" y="8" width="13" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M7.5 8L9.2 4.5H12.5L11.5 8" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === "CLEAN_TABLE") {
    return (
      <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 text-[#356854]" aria-hidden="true">
        <path d="M10 3.5L11.3 7.2L15 8.5L11.3 9.8L10 13.5L8.7 9.8L5 8.5L8.7 7.2L10 3.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M14.5 13L15.2 14.8L17 15.5L15.2 16.2L14.5 18L13.8 16.2L12 15.5L13.8 14.8L14.5 13Z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 text-[#9A4E31]" aria-hidden="true">
      <path d="M10 4.5C7.1 4.5 4.8 6.8 4.8 9.7V13.5H15.2V9.7C15.2 6.8 12.9 4.5 10 4.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M3.5 15.5H16.5M10 3V4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function ServiceCallModal({
  open,
  onClose,
  tableCode,
  tableToken,
  tableName,
  orderId,
}: ServiceCallModalProps) {
  const [selected, setSelected] = useState<ServiceRequestType>("WATER");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setErrorMsg(null);
    setSentMessage(null);
    try {
      const res = await fetch("/api/service-calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableCode,
          tableToken,
          orderId,
          requestType: selected,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mengirim permintaan ke staf.");
      } else {
        setSentMessage(
          `Permintaan "${SERVICE_REQUEST_LABEL[selected]}" untuk ${tableName} sudah diterima meja kasir dan floor.`
        );
        setNote("");
      }
    } catch {
      setErrorMsg("Koneksi terputus. Coba kirim ulang.");
    } finally {
      setSending(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={() => {
        setSentMessage(null);
        setErrorMsg(null);
        onClose();
      }}
      title="Panggil Pelayan"
      subtitle={`Bantuan cepat langsung ke ${tableName}`}
    >
      {sentMessage ? (
        <div className="space-y-4">
          <div className="rounded-[16px] border border-[#DCE6DF] bg-[#EAF2EC] p-4 text-sm font-medium text-[#232A26]">
            {sentMessage}
          </div>
          <button
            type="button"
            onClick={() => {
              setSentMessage(null);
              onClose();
            }}
            className="press-tactile min-h-11 w-full rounded-full bg-[#356854] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#295242]"
          >
            Selesai
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-2">
            {REQUEST_OPTIONS.map((reqType) => {
              const active = selected === reqType;
              return (
                <button
                  key={reqType}
                  type="button"
                  onClick={() => setSelected(reqType)}
                  className={`press-tactile flex min-h-12 items-center justify-between rounded-[14px] border px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                    active
                      ? "border-[#356854] bg-[#EAF2EC] text-[#232A26]"
                      : "border-[#E3DED5] bg-white text-[#232A26] hover:bg-[#F3EDE2]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF7F2]">
                      <ServiceOptionIcon type={reqType} />
                    </span>
                    <span>{SERVICE_REQUEST_LABEL[reqType]}</span>
                  </span>
                  <span
                    className={`h-4 w-4 rounded-full border-2 ${
                      active
                        ? "border-[#356854] bg-[#356854]"
                        : "border-[#C4CEC7] bg-transparent"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div>
            <label
              htmlFor="service-call-note"
              className="block text-xs font-semibold text-[#232A26]"
            >
              Catatan tambahan (opsional)
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {QUICK_NOTES.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() =>
                    setNote((prev) => (prev ? `${prev}, ${chip}` : chip))
                  }
                  className="press-tactile min-h-8 rounded-full border border-[#E3DED5] bg-[#FAF7F2] px-3 text-[11px] font-semibold text-[#525E57] hover:bg-[#EAF2EC] hover:text-[#232A26]"
                >
                  + {chip}
                </button>
              ))}
            </div>
            <input
              id="service-call-note"
              type="text"
              maxLength={160}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Butuh 2 sendok dan 1 sedotan"
              className="mt-2 min-h-11 w-full rounded-[12px] border border-[#E3DED5] bg-white px-3.5 text-sm text-[#232A26]"
            />
          </div>

          {errorMsg ? (
            <p role="alert" className="text-sm font-medium text-[#A6281F]">
              {errorMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={sending}
            className="press-tactile min-h-12 w-full rounded-full bg-[#356854] px-4 py-3 text-sm font-semibold text-white hover:bg-[#295242] disabled:opacity-60"
          >
            {sending ? "Mengirim ke staf..." : "Kirim Permintaan ke Staf"}
          </button>
        </form>
      )}
    </ModalDialog>
  );
}
