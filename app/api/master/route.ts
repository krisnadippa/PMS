import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { UnitStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDb();
  return NextResponse.json(
    {
      properties: db.properties,
      units: db.units,
      pics: db.pics,
    },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
  );
}

export async function POST(req: Request) {
  const body = await req.json();
  if (body.kind === "pic") {
    const code = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();
    if (!code || !name) {
      return NextResponse.json(
        { error: "Kode PIC dan nama PIC wajib diisi." },
        { status: 400 }
      );
    }
    const db = await readDb();
    if (db.pics.some((p) => p.code.toUpperCase() === code)) {
      return NextResponse.json(
        { error: `PIC dengan kode "${code}" sudah terdaftar.` },
        { status: 409 }
      );
    }
    const newPic = { code, name: name.startsWith(code) ? name : `${code} - ${name}` };
    db.pics.push(newPic);
    await writeDb(db);
    return NextResponse.json({ pic: newPic }, { status: 201 });
  }

  if (body.kind === "property") {
    const code = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();
    const ownerName = String(body.ownerName || "").trim();
    const alamat = String(body.alamat || "").trim();
    const noRekening = String(body.noRekening || "").trim();
    if (!code || !name) {
      return NextResponse.json(
        { error: "Kode properti dan nama properti wajib diisi." },
        { status: 400 }
      );
    }
    const db = await readDb();
    if (db.properties.some((p) => p.code.toUpperCase() === code)) {
      return NextResponse.json(
        { error: `Properti dengan kode "${code}" sudah terdaftar.` },
        { status: 409 }
      );
    }
    const newProp = {
      code,
      name: name.startsWith(code) ? name : `${code} - ${name}`,
      ownerName,
      alamat,
      noRekening,
    };
    db.properties.push(newProp);
    await writeDb(db);
    return NextResponse.json({ property: newProp }, { status: 201 });
  }

  const {
    propertyCode,
    unitNumber,
    type,
    status,
    kondisi,
    luas,
    ipl,
    ownerName,
    ownerContact,
    ownerEmail,
    ownerRekening,
    ownerKerjasamaMulai,
    ownerKerjasamaSelesai,
  } = body as {
    propertyCode: string;
    unitNumber: string;
    type: "Studio" | "1 BR" | "2 BR";
    status?: UnitStatus;
    kondisi?: "Furnished" | "Unfurnished" | "Semi Furnished";
    luas?: string;
    ipl?: number;
    ownerName?: string;
    ownerContact?: string;
    ownerEmail?: string;
    ownerRekening?: string;
    ownerKerjasamaMulai?: string;
    ownerKerjasamaSelesai?: string;
  };

  if (!propertyCode || !unitNumber?.trim()) {
    return NextResponse.json(
      { error: "Kode properti dan nomor unit wajib diisi." },
      { status: 400 }
    );
  }

  const db = await readDb();
  const exists = db.units.some(
    (u) =>
      u.propertyCode === propertyCode &&
      u.unitNumber.toLowerCase() === unitNumber.trim().toLowerCase()
  );
  if (exists) {
    return NextResponse.json(
      { error: `Unit ${unitNumber.trim()} sudah terdaftar di properti ${propertyCode}.` },
      { status: 409 }
    );
  }

  const propOwner =
    db.properties.find((p) => p.code.toUpperCase() === propertyCode.toUpperCase())?.ownerName || "";
  const newUnit = {
    id: `u-${Date.now()}`,
    propertyCode,
    unitNumber: unitNumber.trim(),
    type: type || "1 BR",
    status: status || "Available",
    kondisi: kondisi || "Furnished",
    luas: luas?.trim() || "",
    ipl: Number(ipl || 0),
    ownerName: ownerName?.trim() || propOwner,
    ownerContact: ownerContact?.trim() || "",
    ownerEmail: ownerEmail?.trim() || "",
    ownerRekening: ownerRekening?.trim() || "",
    ownerKerjasamaMulai: ownerKerjasamaMulai?.trim() || "",
    ownerKerjasamaSelesai: ownerKerjasamaSelesai?.trim() || "",
  };
  db.units.push(newUnit);
  await writeDb(db);
  return NextResponse.json({ unit: newUnit }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  if (body.kind === "pic") {
    const code = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();
    const db = await readDb();
    const idx = db.pics.findIndex((p) => p.code.toUpperCase() === code);
    if (idx === -1) {
      return NextResponse.json({ error: "Data PIC tidak ditemukan." }, { status: 404 });
    }
    if (!name) {
      return NextResponse.json({ error: "Nama PIC wajib diisi." }, { status: 400 });
    }
    db.pics[idx] = { code: db.pics[idx].code, name };
    await writeDb(db);
    return NextResponse.json({ pic: db.pics[idx] });
  }

  if (body.kind === "property") {
    const code = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();
    const ownerName = body.ownerName !== undefined ? String(body.ownerName).trim() : undefined;
    const alamat = body.alamat !== undefined ? String(body.alamat).trim() : undefined;
    const noRekening = body.noRekening !== undefined ? String(body.noRekening).trim() : undefined;
    const db = await readDb();
    const idx = db.properties.findIndex((p) => p.code.toUpperCase() === code);
    if (idx === -1) {
      return NextResponse.json({ error: "Data properti tidak ditemukan." }, { status: 404 });
    }
    if (!name) {
      return NextResponse.json({ error: "Nama properti wajib diisi." }, { status: 400 });
    }
    db.properties[idx] = {
      ...db.properties[idx],
      code: db.properties[idx].code,
      name,
      ...(ownerName !== undefined ? { ownerName } : {}),
      ...(alamat !== undefined ? { alamat } : {}),
      ...(noRekening !== undefined ? { noRekening } : {}),
    };
    await writeDb(db);
    return NextResponse.json({ property: db.properties[idx] });
  }

  const {
    id,
    propertyCode,
    unitNumber,
    type,
    status,
    kondisi,
    luas,
    ipl,
    ownerName,
    ownerContact,
    ownerEmail,
    ownerRekening,
    ownerKerjasamaMulai,
    ownerKerjasamaSelesai,
  } = body as {
    id: string;
    propertyCode?: string;
    unitNumber?: string;
    type?: "Studio" | "1 BR" | "2 BR";
    status?: UnitStatus;
    kondisi?: "Furnished" | "Unfurnished" | "Semi Furnished";
    luas?: string;
    ipl?: number;
    ownerName?: string;
    ownerContact?: string;
    ownerEmail?: string;
    ownerRekening?: string;
    ownerKerjasamaMulai?: string;
    ownerKerjasamaSelesai?: string;
  };
  const db = await readDb();
  const idx = db.units.findIndex((u) => u.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Data unit tidak ditemukan." }, { status: 404 });
  }
  db.units[idx] = {
    ...db.units[idx],
    ...(propertyCode ? { propertyCode } : {}),
    ...(unitNumber?.trim() ? { unitNumber: unitNumber.trim() } : {}),
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    ...(kondisi ? { kondisi } : {}),
    ...(luas !== undefined ? { luas: luas.trim() } : {}),
    ...(ipl !== undefined ? { ipl: Number(ipl || 0) } : {}),
    ...(ownerName !== undefined ? { ownerName: ownerName.trim() } : {}),
    ...(ownerContact !== undefined ? { ownerContact: ownerContact.trim() } : {}),
    ...(ownerEmail !== undefined ? { ownerEmail: ownerEmail.trim() } : {}),
    ...(ownerRekening !== undefined ? { ownerRekening: ownerRekening.trim() } : {}),
    ...(ownerKerjasamaMulai !== undefined ? { ownerKerjasamaMulai: ownerKerjasamaMulai.trim() } : {}),
    ...(ownerKerjasamaSelesai !== undefined ? { ownerKerjasamaSelesai: ownerKerjasamaSelesai.trim() } : {}),
  };
  await writeDb(db);
  return NextResponse.json({ unit: db.units[idx] });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind");
  if (kind === "pic") {
    const code = searchParams.get("code")?.toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Kode PIC tidak valid." }, { status: 400 });
    }
    const db = await readDb();
    const idx = db.pics.findIndex((p) => p.code.toUpperCase() === code);
    if (idx === -1) {
      return NextResponse.json({ error: "Data PIC tidak ditemukan." }, { status: 404 });
    }
    db.pics.splice(idx, 1);
    await writeDb(db);
    return NextResponse.json({ ok: true });
  }

  if (kind === "property") {
    const code = searchParams.get("code")?.toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Kode properti tidak valid." }, { status: 400 });
    }
    const db = await readDb();
    if (db.units.some((u) => u.propertyCode.toUpperCase() === code)) {
      return NextResponse.json(
        { error: `Properti ${code} masih memiliki unit terdaftar. Hapus unitnya terlebih dahulu.` },
        { status: 409 }
      );
    }
    const idx = db.properties.findIndex((p) => p.code.toUpperCase() === code);
    if (idx === -1) {
      return NextResponse.json({ error: "Data properti tidak ditemukan." }, { status: 404 });
    }
    db.properties.splice(idx, 1);
    await writeDb(db);
    return NextResponse.json({ ok: true });
  }

  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID unit tidak valid." }, { status: 400 });
  }
  const db = await readDb();
  const idx = db.units.findIndex((u) => u.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Data unit tidak ditemukan." }, { status: 404 });
  }
  db.units.splice(idx, 1);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
