"use client";
import React, { useState } from "react";

export interface PopupState {
  open: boolean;
  type: "success" | "error" | "warning" | "info";
  title: string;
  message: string;
}

interface PopupFeedbackProps {
  popup: PopupState | null;
  onClose: () => void;
}

export function PopupFeedback({ popup, onClose }: PopupFeedbackProps) {
  if (!popup || !popup.open) return null;

  const config = {
    success: {
      ring: "bg-emerald-50 text-emerald-600 border-emerald-200",
      btn: "bg-[#65C484] hover:bg-[#52B572] text-gray-900 border-[#4A9F65]",
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      ),
    },
    error: {
      ring: "bg-red-50 text-red-600 border-red-200",
      btn: "bg-[#FF7B7B] hover:bg-[#F25C5C] text-gray-900 border-[#D94343]",
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      ),
    },
    warning: {
      ring: "bg-amber-50 text-amber-600 border-amber-200",
      btn: "bg-[#FFD66B] hover:bg-[#F5B014] text-gray-900 border-[#E0A100]",
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
    },
    info: {
      ring: "bg-blue-50 text-blue-600 border-blue-200",
      btn: "bg-[#F5B014] hover:bg-[#E09F0D] text-gray-900 border-[#D99B10]",
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
      ),
    },
  }[popup.type];

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 text-center space-y-4 animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`w-14 h-14 mx-auto rounded-2xl border flex items-center justify-center ${config.ring}`}
        >
          {config.icon}
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-extrabold text-gray-900">{popup.title}</h3>
          <p className="text-xs text-gray-600 leading-relaxed">{popup.message}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={`w-full py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${config.btn}`}
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Ya, Lanjutkan",
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleConfirm = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[105] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 text-center space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`w-12 h-12 mx-auto rounded-2xl border flex items-center justify-center ${
            danger
              ? "bg-red-50 text-red-600 border-red-200"
              : "bg-amber-50 text-amber-600 border-amber-200"
          }`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-extrabold text-gray-900">{title}</h3>
          <p className="text-xs text-gray-600 leading-relaxed">{message}</p>
        </div>
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="flex-1 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleConfirm}
            className={`flex-1 py-2 rounded-xl border text-xs font-bold text-gray-900 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
              danger
                ? "bg-[#FF7B7B] hover:bg-[#F25C5C] border-[#D94343]"
                : "bg-[#65C484] hover:bg-[#52B572] border-[#4A9F65]"
            }`}
          >
            {loading ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
