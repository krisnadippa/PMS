export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await readDb();
  let inv = db.invoices.find((i) => i.id === id || i.nomorInvoice === id);
  let adm = inv
    ? db.admissions.find(
        (a) =>
          a.kodeProperty.trim().toLowerCase() === inv!.kodeProperty.trim().toLowerCase() &&
          a.nomorProperty.trim().toLowerCase() === inv!.nomorProperty.trim().toLowerCase()
      )
    : undefined;

  if (!inv) {
    adm = db.admissions.find((a) => a.id === id);
    if (adm) {
      const parseDigits = (val?: string) => Number(String(val || "0").replace(/\D/g, "")) || 0;
      const sewa = parseDigits(adm.hargaSewa);
      const d1 = parseDigits(adm.depositSewa);
      const d2 = parseDigits(adm.depositSewaTermin2);
      inv = {
        id: adm.id,
        tanggalInvoice: adm.createdAt?.slice(0, 10) || new Date().toISOString().slice(0, 10),
        kodeProperty: adm.kodeProperty,
        nomorProperty: adm.nomorProperty,
        typeInvoice: "CSI",
        nomorInvoice: `BOK-${adm.kodeProperty}-${adm.nomorProperty}`,
        status: "Open",
        jatuhTempo: adm.tanggalSelesaiKontrak || adm.tanggalCheckIn,
        jumlahTagihan: sewa + d1 + d2,
        sisaTagihan: sewa + d1 + d2,
        biayaSewa: sewa,
        jumlahPeriode: 1,
        depositTerm1: d1,
        depositTerm2: d2,
      };
    }
  }

  if (!inv) {
    return NextResponse.json({ error: "Invoice tidak ditemukan." }, { status: 404 });
  }
  const prop = db.properties.find((p) => p.code === inv!.kodeProperty);

  return NextResponse.json(
    {
      invoice: inv,
      tenant: adm
        ? {
            nama: adm.nama,
            noWhatsapp: adm.noWhatsapp,
            email: adm.email || "",
          }
        : null,
      propertyName: prop?.name || inv.kodeProperty,
    },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
  );
}
