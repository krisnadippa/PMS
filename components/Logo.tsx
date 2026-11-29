import React from "react";

export function FamilienLogo({
  size = 112,
  compact = false,
}: {
  size?: number;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-xl bg-[#F5B014] flex items-center justify-center shadow-sm select-none shrink-0 ring-1 ring-white/20"
      >
        <svg
          width={Math.round(size * 0.62)}
          height={Math.round(size * 0.52)}
          viewBox="0 0 64 52"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M8 24L32 5L56 24V46H42V28H34V46H16V24H8Z" fill="#FFFFFF" />
          <rect x="22" y="18" width="5" height="5" fill="#F5B014" />
          <rect x="22" y="26" width="5" height="5" fill="#F5B014" />
          <rect x="37" y="18" width="5" height="5" fill="#F5B014" />
          <rect x="44" y="32" width="4" height="4" fill="#F5B014" />
          <rect x="44" y="38" width="4" height="4" fill="#F5B014" />
        </svg>
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full bg-[#F5B014] flex flex-col items-center justify-center shadow-sm select-none shrink-0"
    >
      <svg
        width={size * 0.44}
        height={size * 0.36}
        viewBox="0 0 64 52"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-0.5"
      >
        <path d="M8 24L32 5L56 24V46H42V28H34V46H16V24H8Z" fill="#FFFFFF" />
        <rect x="22" y="18" width="5" height="5" fill="#F5B014" />
        <rect x="22" y="26" width="5" height="5" fill="#F5B014" />
        <rect x="37" y="18" width="5" height="5" fill="#F5B014" />
        <rect x="44" y="32" width="4" height="4" fill="#F5B014" />
        <rect x="44" y="38" width="4" height="4" fill="#F5B014" />
      </svg>
      <span
        style={{ fontSize: Math.max(9, size * 0.115) }}
        className="font-extrabold tracking-[0.14em] text-[#2B2B2B] leading-none"
      >
        FAMILIEN
      </span>
      <span
        style={{ fontSize: Math.max(5.5, size * 0.058) }}
        className="font-semibold tracking-[0.22em] text-[#2B2B2B] mt-0.5 leading-none"
      >
        HAUS LIVING
      </span>
    </div>
  );
}
