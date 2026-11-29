import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { TenantAdmission } from "@/lib/types";

export async function GET() {
  const db = readDb();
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

  const db = readDb();
  const now = new Date().toISOString();

  if (body.id) {
    const idx = db.admissions.findIndex((a) => a.id === body.id);
    if (idx !== -1) {
      db.admissions[idx] = {
        ...db.admissions[idx],
        ...body,
        updatedAt: now,
      } as TenantAdmission;
      writeDb(db);
      return NextResponse.json({ admission: db.admissions[idx] });
    }
  }

  const created: TenantAdmission = {
    id: `adm-${Date.now()}`,
    nama: body.nama.trim(),
    noWhatsapp: body.noWhatsapp.trim(),
    idType: body.idType || "KTP",
    noId: body.noId.trim(),
    alamat: body.alamat.trim(),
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
    hargaSewa: body.hargaSewa,
    depositSewa: body.depositSewa || "0",
    tanggalDeposit: body.tanggalDeposit || body.tanggalCheckIn,
    depositSewaTermin2: body.depositSewaTermin2 || "0",
    tanggalDepositTermin2: body.tanggalDepositTermin2 || body.tanggalCheckIn,
    ktpPhoto: body.ktpPhoto || null,
    handoverPhotos: body.handoverPhotos || [null, null, null],
    contractNumber: body.contractNumber || "",
    signedContractFile: body.signedContractFile || null,
    signedContractName: body.signedContractName || null,
    createdAt: now,
    updatedAt: now,
  };

  db.admissions.push(created);

  // Update unit status to Active in local database
  const unitIdx = db.units.findIndex(
    (u) => u.propertyCode === created.kodeProperty && u.unitNumber === created.nomorProperty
  );
  if (unitIdx !== -1) {
    db.units[unitIdx].status = "Active";
  }

  writeDb(db);
  return NextResponse.json({ admission: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as Partial<TenantAdmission> & { id: string };
  const db = readDb();
  const idx = db.admissions.findIndex((a) => a.id === body.id);
  if (idx === -1) {
    return NextResponse.json({ error: "Data admission tidak ditemukan." }, { status: 404 });
  }

  db.admissions[idx] = {
    ...db.admissions[idx],
    ...body,
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  return NextResponse.json({ admission: db.admissions[idx] });
}
