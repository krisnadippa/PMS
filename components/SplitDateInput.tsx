"use client";
import React from "react";

interface SplitDateInputProps {
  value: string; // YYYY-MM-DD or ""
  onChange: (val: string) => void;
  disabled?: boolean;
}

export function SplitDateInput({ value, onChange, disabled }: SplitDateInputProps) {
  const safeValue = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";

  return (
    <input
      type="date"
      disabled={disabled}
      value={safeValue}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => {
        try {
          (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
        } catch {
          // Ignore if browser blocks showPicker
        }
      }}
      className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F5B014] focus:bg-white transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
    />
  );
}

interface SplitTimeInputProps {
  value: string; // HH:mm or ""
  onChange: (val: string) => void;
  disabled?: boolean;
}

export function SplitTimeInput({ value, onChange, disabled }: SplitTimeInputProps) {
  const safeValue = /^\d{2}:\d{2}$/.test(value) ? value : "";

  return (
    <div className="flex items-center gap-2">
      <input
        type="time"
        disabled={disabled}
        value={safeValue}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          try {
            (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
          } catch {
            // Ignore if browser blocks showPicker
          }
        }}
        className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F5B014] focus:bg-white transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      />
      <span className="text-xs font-bold text-gray-700 shrink-0">WIB</span>
    </div>
  );
}
