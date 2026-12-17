export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { TenantAdmission } from "@/lib/types";

function computeDueDate(checkIn?: string, masaSewa?: string, selesaiKontrak?: string): string {
  if (selesaiKontrak && /^\d{4}-\d{2}-\d{2}$/.test(selesaiKontrak)) {
    return selesaiKontrak;
  }
  const baseStr = checkIn && /^\d{4}-\d{2}-\d{2}$/.test(checkIn) ? checkIn : new Date().toISOString().slice(0, 10);
  const d = new Date(`${baseStr}T00:00:00`);
  const lower = (masaSewa || "").toLowerCase();
  const numMatch = lower.match(/\d+/);
  const qty = numMatch ? Number(numMatch[0]) : 1;
  if (lower.includes("tahun")) {
    d.setMonth(d.getMonth() + qty * 12);
  } else if (lower.includes("minggu")) {
    d.setDate(d.getDate() + qty * 7);
  } else if (lower.includes("hari")) {
    d.setDate(d.getDate() + qty);
  } else {
    d.setMonth(d.getMonth() + qty);
  }
  return d.toISOString().slice(0, 10);
}

export async function GET() {
  const db = await readDb();
  const list = [...db.admissions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ admissions: list });
}

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<TenantAdmission>;

  if (
    !body.nama?.trim() ||
    !body.noWhatsapp?.trim() ||
    !body.noId?.trim() ||
    !body.alamat?.trim() ||
    !body.tanggalCheckIn ||
    !body.kodeProperty ||
    !body.nomorProperty ||
    !body.tanggalMulaiKontrak ||
    !body.tanggalSelesaiKontrak ||
    !body.hargaSewa
  ) {
    return NextResponse.json({ error: "Semua field bertanda * wajib diisi." }, { status: 400 });
  }

  const db = await readDb();
  const now = new Date().toISOString();

  if (body.id) {
    const idx = db.admissions.findIndex((a) => a.id === body.id);
    if (idx !== -1) {
      const updated = {
        ...db.admissions[idx],
        ...body,
        updatedAt: now,
      } as TenantAdmission;
      const autoContract =
        updated.contractNumber?.trim() ||
        `KTR/${updated.kodeProperty}/${String(idx + 1).padStart(4, "0")}`;
      updated.contractNumber = autoContract;
      db.admissions[idx] = updated;

      const computedDue = computeDueDate(
        updated.tanggalCheckIn,
        updated.masaSewa,
        updated.tanggalSelesaiKontrak
      );
      const invIdx = db.invoices.findIndex(
        (inv) =>
          inv.kodeProperty === updated.kodeProperty &&
          inv.nomorProperty === updated.nomorProperty &&
          inv.typeInvoice === "CSI"
      );
      if (invIdx !== -1) {
        db.invoices[invIdx] = {
          ...db.invoices[invIdx],
          jatuhTempo: computedDue,
        };
      } else {
        const parseDigits = (val?: string) => Number(String(val || "0").replace(/\D/g, "")) || 0;
        const sewaAmount = parseDigits(updated.hargaSewa);
        db.invoices.unshift({
          id: `inv-${Date.now()}`,
          typeInvoice: "CSI",
          nomorInvoice: `BOK${String(db.invoices.length + 1).padStart(5, "0")}`,
          tanggalInvoice: now.slice(0, 10),
          jatuhTempo: computedDue,
          kodeProperty: updated.kodeProperty,
          nomorProperty: updated.nomorProperty,
          jumlahTagihan: sewaAmount,
          sisaTagihan: sewaAmount,
          biayaSewa: sewaAmount,
          depositTerm1: parseDigits(updated.depositSewa),
          tglDepositTerm1: updated.tanggalDeposit || "",
          depositTerm2: parseDigits(updated.depositSewaTermin2),
          tglDepositTerm2: updated.tanggalDepositTermin2 || "",
          status: "Open",
        });
      }

      await writeDb(db);
      return NextResponse.json({ admission: updated });
    }
  }

  const created: TenantAdmission = {
    id: `adm-${Date.now()}`,
    nama: body.nama.trim(),
    noWhatsapp: body.noWhatsapp.trim(),
    idType: body.idType || "KTP",
    noId: body.noId.trim(),
    email: body.email || "",
    alamat: body.alamat.trim(),
    rekeningPenghuni: body.rekeningPenghuni?.trim() || "",
    kontakDarurat: body.kontakDarurat?.trim() || "",
    tanggalShowUnit: body.tanggalShowUnit || "",
    tanggalCheckIn: body.tanggalCheckIn,
    referral: body.referral || "",
    namaReferral: body.namaReferral || "",
    kodePic: body.kodePic || "",
    kodeProperty: body.kodeProperty,
    nomorProperty: body.nomorProperty,
    tanggalMulaiKontrak: body.tanggalMulaiKontrak,
    tanggalSelesaiKontrak: body.tanggalSelesaiKontrak,
    masaSewa: body.masaSewa || "1",
    periodePembayaran: body.periodePembayaran || "1",
    iplOption: body.iplOption || "Dibayar Tenant",
    hargaSewa: body.hargaSewa,
    depositSewa: body.depositSewa || "0",
    tanggalDeposit: body.tanggalDeposit || body.tanggalCheckIn,
    depositSewaTermin2: body.depositSewaTermin2 || "0",
    tanggalDepositTermin2: body.tanggalDepositTermin2 || body.tanggalCheckIn,
    ktpPhoto: body.ktpPhoto || null,
    handoverPhotos: body.handoverPhotos || [null, null, null],
    contractNumber:
      body.contractNumber?.trim() ||
      `KTR/${body.kodeProperty || "FHL"}/${String(db.admissions.length + 1).padStart(4, "0")}`,
    signedContractFile: body.signedContractFile || null,
    signedContractName: body.signedContractName || null,
    createdAt: now,
    updatedAt: now,
  };

  db.admissions.push(created);

  // Auto-create initial Invoice in Finance -> Invoice Tracking
  const parseDigits = (val?: string) => Number(String(val || "0").replace(/\D/g, "")) || 0;
  const sewaAmount = parseDigits(created.hargaSewa);
  db.invoices.unshift({
    id: `inv-${Date.now()}`,
    typeInvoice: "CSI",
    nomorInvoice: `BOK${String(db.invoices.length + 1).padStart(5, "0")}`,
    tanggalInvoice: now.slice(0, 10),
    jatuhTempo: computeDueDate(
      created.tanggalCheckIn,
      created.masaSewa,
      created.tanggalSelesaiKontrak
    ),
    kodeProperty: created.kodeProperty,
    nomorProperty: created.nomorProperty,
    jumlahTagihan: sewaAmount,
    sisaTagihan: sewaAmount,
    biayaSewa: sewaAmount,
    depositTerm1: parseDigits(created.depositSewa),
    tglDepositTerm1: created.tanggalDeposit || "",
    depositTerm2: parseDigits(created.depositSewaTermin2),
    tglDepositTerm2: created.tanggalDepositTermin2 || "",
    status: "Open",
  });

  // Update unit status to Active in local database
  const unitIdx = db.units.findIndex(
    (u) => u.propertyCode === created.kodeProperty && u.unitNumber === created.nomorProperty
  );
  if (unitIdx !== -1) {
    db.units[unitIdx].status = "Active";
  }

  await writeDb(db);
  return NextResponse.json({ admission: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as Partial<TenantAdmission> & { id?: string };
  if (!body?.id) {
    return NextResponse.json({ error: "ID admission wajib disertakan." }, { status: 400 });
  }
  if (body.nama !== undefined && !String(body.nama).trim()) {
    return NextResponse.json({ error: "Nama penghuni wajib diisi." }, { status: 400 });
  }
  const db = await readDb();
  const idx = db.admissions.findIndex((a) => a.id === body.id);
  if (idx === -1) {
    return NextResponse.json({ error: "Data admission tidak ditemukan." }, { status: 404 });
  }

  const { id: _ignoreId, ...updates } = body;
  void _ignoreId;
  db.admissions[idx] = {
    ...db.admissions[idx],
    ...updates,
    id: db.admissions[idx].id,
    updatedAt: new Date().toISOString(),
  };
  await writeDb(db);
  return NextResponse.json({ admission: db.admissions[idx] });
}
