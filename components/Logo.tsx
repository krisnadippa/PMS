import React from "react";

export function FamilienLogo({
  size = 112,
  compact = false,
}: {
  size?: number;
  compact?: boolean;
}) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/logo-familien.jpg"
      alt="FAMILIEN HAUS LIVING"
      style={{ width: size, height: size }}
      className={`${
        compact ? "rounded-full ring-1 ring-white/25" : "rounded-full shadow-sm"
      } object-cover select-none shrink-0`}
    />
  );
}
