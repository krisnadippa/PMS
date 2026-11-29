import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { UnitStatus } from "@/lib/types";

export async function GET() {
  const db = readDb();
  return NextResponse.json({
    properties: db.properties,
    units: db.units,
    pics: db.pics,
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  const { propertyCode, unitNumber, type, status } = body as {
    propertyCode: string;
    unitNumber: string;
    type: "Studio" | "1 BR" | "2 BR";
    status?: UnitStatus;
  };

  if (!propertyCode || !unitNumber?.trim()) {
    return NextResponse.json({ error: "Kode property dan nomor unit wajib diisi." }, { status: 400 });
  }

  const db = readDb();
  const newUnit = {
    id: `u-${Date.now()}`,
    propertyCode,
    unitNumber: unitNumber.trim(),
    type: type || "Studio",
    status: status || ("Available" as UnitStatus),
  };
  db.units.push(newUnit);
  writeDb(db);
  return NextResponse.json({ unit: newUnit }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const { id, status } = body as { id: string; status: UnitStatus };
  const db = readDb();
  const idx = db.units.findIndex((u) => u.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Unit tidak ditemukan." }, { status: 404 });
  }
  db.units[idx].status = status;
  writeDb(db);
  return NextResponse.json({ unit: db.units[idx] });
}
