"use client";

import { useEffect, useId, useRef } from "react";
import { CloseIcon } from "@/components/icons/KalaIcons";

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    const handleClose = () => {
      el.returnValue = "";
      onClose();
    };

    el.addEventListener("close", handleClose);

    // Light-dismiss fallback for browsers lacking HTMLDialogElement.closedBy (Safari).
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const needsFallback =
      typeof HTMLDialogElement !== "undefined" &&
      !("closedBy" in HTMLDialogElement.prototype);

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        el.close();
      }
      pressedOutside = false;
    };

    if (needsFallback) {
      el.addEventListener("pointerdown", onPointerDown);
      el.addEventListener("pointerup", onPointerUp);
    }

    return () => {
      el.removeEventListener("close", handleClose);
      if (needsFallback) {
        el.removeEventListener("pointerdown", onPointerDown);
        el.removeEventListener("pointerup", onPointerUp);
      }
    };
  }, [onClose]);

  const dialogExtraProps = { closedby: "any" } as Record<string, string>;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="kala-dialog"
      {...dialogExtraProps}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#E2D7C8] px-5 py-4">
        <div className="min-w-0">
          <h1
            id={titleId}
            className="font-display text-xl font-semibold leading-tight text-[#1E1611]"
          >
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-1 text-sm text-[#5C4D42]">{subtitle}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Tutup dialog"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[#E2D7C8] bg-white text-[#1E1611] transition-colors hover:bg-[#EFE8DC] active:bg-[#E2D7C8]"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

      {footer ? (
        <div className="border-t border-[#E2D7C8] bg-[#FAF6F0] px-5 py-3.5">
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}
