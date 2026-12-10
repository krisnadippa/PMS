export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { DoneUnitEntry, ShowUnitRequest } from "@/lib/types";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const db = await readDb();

  let list = [...db.showUnits];
  if (status) {
    list = list.filter((item) => item.status === status);
  }

  // Antrian sesuai waktu (tanggalShowUnit + jamShowUnit ascending)
  list.sort((a, b) => {
    const dtA = `${a.tanggalShowUnit}T${a.jamShowUnit || "00:00"}`;
    const dtB = `${b.tanggalShowUnit}T${b.jamShowUnit || "00:00"}`;
    return dtA.localeCompare(dtB);
  });

  return NextResponse.json({ showUnits: list });
}

export async function POST(req: Request) {
  const body = await req.json();
  const {
    nama,
    noWhatsapp,
    tanggalShowUnit,
    jamShowUnit,
    rencanaCheckIn,
    referral,
    namaReferral,
    kodeProperty,
    kodePic,
    typeUnitDiminati,
    rangeBudget,
    catatanAwal,
  } = body as Partial<ShowUnitRequest>;

  if (!nama?.trim() || !noWhatsapp?.trim() || !tanggalShowUnit || !jamShowUnit || !kodeProperty || !kodePic) {
    return NextResponse.json({ error: "Field bertanda * wajib diisi." }, { status: 400 });
  }

  const db = await readDb();
  const now = new Date().toISOString();
  const created: ShowUnitRequest = {
    id: `su-${Date.now()}`,
    nama: nama.trim(),
    noWhatsapp: noWhatsapp.trim(),
    tanggalShowUnit,
    jamShowUnit,
    rencanaCheckIn: rencanaCheckIn || "",
    referral: referral || "",
    namaReferral: namaReferral?.trim() || "",
    kodeProperty,
    kodePic,
    typeUnitDiminati: typeUnitDiminati || "",
    rangeBudget: rangeBudget?.trim() || "",
    catatanAwal: (catatanAwal || "").slice(0, 300),
    status: "Pending",
    createdAt: now,
    updatedAt: now,
  };

  db.showUnits.push(created);
  await writeDb(db);
  return NextResponse.json({ showUnit: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const { id, action, data, doneUnits } = body as {
    id: string;
    action: "update" | "cancel" | "done";
    data?: Partial<ShowUnitRequest>;
    doneUnits?: DoneUnitEntry[];
  };

  const db = await readDb();
  const idx = db.showUnits.findIndex((item) => item.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Data show unit tidak ditemukan." }, { status: 404 });
  }

  const current = db.showUnits[idx];
  const now = new Date().toISOString();

  if (action === "cancel") {
    // Soft delete: terhapus dari listing aktif (Pending), tetap tersimpan di database show unit
    db.showUnits[idx] = { ...current, status: "Cancelled", updatedAt: now };
  } else if (action === "done") {
    const validUnits = (doneUnits || []).filter((u) => u.unitNumber && u.photos.some(Boolean));
    if (validUnits.length === 0) {
      return NextResponse.json(
        { error: "Wajib pilih No. Unit dan upload minimal 1 foto di masing-masing unit." },
        { status: 400 }
      );
    }
    db.showUnits[idx] = {
      ...current,
      status: "Done",
      doneUnits: validUnits,
      updatedAt: now,
    };
  } else {
    db.showUnits[idx] = {
      ...current,
      ...data,
      catatanAwal: (data?.catatanAwal ?? current.catatanAwal ?? "").slice(0, 300),
      updatedAt: now,
    };
  }

  await writeDb(db);
  return NextResponse.json({ showUnit: db.showUnits[idx] });
}
