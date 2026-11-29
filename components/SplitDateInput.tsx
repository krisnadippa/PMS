"use client";
import React from "react";

interface SplitDateInputProps {
  value: string; // YYYY-MM-DD or ""
  onChange: (val: string) => void;
  disabled?: boolean;
}

export function SplitDateInput({ value, onChange, disabled }: SplitDateInputProps) {
  const parts = value ? value.split("-") : ["", "", ""];
  const yyyy = parts[0] || "";
  const yy = yyyy.length === 4 ? yyyy.slice(2, 4) : "";
  const mm = parts[1] || "";
  const dd = parts[2] || "";

  const update = (newDd: string, newMm: string, newYy: string) => {
    const cleanDd = newDd.replace(/\D/g, "").slice(0, 2);
    const cleanMm = newMm.replace(/\D/g, "").slice(0, 2);
    const cleanYy = newYy.replace(/\D/g, "").slice(0, 2);
    if (!cleanDd && !cleanMm && !cleanYy) {
      onChange("");
      return;
    }
    const fullYear = cleanYy ? `20${cleanYy.padStart(2, "0")}` : "2026";
    onChange(`${fullYear}-${cleanMm.padStart(2, "0")}-${cleanDd.padStart(2, "0")}`);
  };

  const boxClass =
    "w-9 h-8 rounded-md bg-[#F2F2F2] border border-gray-200 text-center text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F5B014] disabled:opacity-60";

  return (
    <div className="flex items-center gap-1">
      <input
        type="text"
        inputMode="numeric"
        placeholder="DD"
        maxLength={2}
        disabled={disabled}
        value={dd}
        onChange={(e) => update(e.target.value, mm, yy)}
        className={boxClass}
      />
      <span className="text-gray-500 text-xs font-bold">-</span>
      <input
        type="text"
        inputMode="numeric"
        placeholder="MM"
        maxLength={2}
        disabled={disabled}
        value={mm}
        onChange={(e) => update(dd, e.target.value, yy)}
        className={boxClass}
      />
      <span className="text-gray-500 text-xs font-bold">-</span>
      <span className="text-xs font-semibold text-gray-700">20</span>
      <input
        type="text"
        inputMode="numeric"
        placeholder="YY"
        maxLength={2}
        disabled={disabled}
        value={yy}
        onChange={(e) => update(dd, mm, e.target.value)}
        className={boxClass}
      />
    </div>
  );
}

interface SplitTimeInputProps {
  value: string; // HH:mm or ""
  onChange: (val: string) => void;
  disabled?: boolean;
}

export function SplitTimeInput({ value, onChange, disabled }: SplitTimeInputProps) {
  const parts = value ? value.split(":") : ["", ""];
  const hh = parts[0] || "";
  const mm = parts[1] || "";

  const update = (newHh: string, newMm: string) => {
    const cleanHh = newHh.replace(/\D/g, "").slice(0, 2);
    const cleanMm = newMm.replace(/\D/g, "").slice(0, 2);
    if (!cleanHh && !cleanMm) {
      onChange("");
      return;
    }
    onChange(`${cleanHh.padStart(2, "0")}:${cleanMm.padStart(2, "0")}`);
  };

  const boxClass =
    "w-9 h-8 rounded-md bg-[#F2F2F2] border border-gray-200 text-center text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F5B014] disabled:opacity-60";

  return (
    <div className="flex items-center gap-1">
      <input
        type="text"
        inputMode="numeric"
        placeholder="HH"
        maxLength={2}
        disabled={disabled}
        value={hh}
        onChange={(e) => update(e.target.value, mm)}
        className={boxClass}
      />
      <span className="text-gray-500 text-xs font-bold">:</span>
      <input
        type="text"
        inputMode="numeric"
        placeholder="MM"
        maxLength={2}
        disabled={disabled}
        value={mm}
        onChange={(e) => update(hh, e.target.value)}
        className={boxClass}
      />
      <span className="text-xs font-bold text-gray-700 ml-0.5">WIB</span>
    </div>
  );
}
