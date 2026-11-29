export function formatDotNumber(value: string | number): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function parseDotNumber(value: string | number): number {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

export function formatRp(value: string | number): string {
  const num = typeof value === "number" ? value : parseDotNumber(value);
  return `Rp ${num.toLocaleString("id-ID")}`;
}
