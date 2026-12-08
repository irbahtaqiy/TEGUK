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
                  <span>{SERVICE_REQUEST_LABEL[reqType]}</span>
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
            <input
              id="service-call-note"
              type="text"
              maxLength={160}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Butuh 2 sendok dan 1 sedotan"
              className="mt-1.5 min-h-11 w-full rounded-[12px] border border-[#E3DED5] bg-white px-3.5 text-sm text-[#232A26]"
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
