export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import {
  AdditionalRequest,
  ChargeTarget,
  MaintenanceMaterialUsage,
  MaintenanceTicket,
  OwnerAdmission,
  OwnerSurvey,
  TicketStatus,
} from "@/lib/types";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    logistics: db.logistics,
    maintenanceTickets: db.maintenanceTickets,
    additionalRequests: db.additionalRequests,
    ownerSurveys: db.ownerSurveys,
    ownerAdmissions: db.ownerAdmissions,
    vendors: db.vendors,
    stockPurchases: db.stockPurchases,
    vendorPayments: db.vendorPayments,
    parkingMembers: db.parkingMembers,
    dailyTasks: db.dailyTasks,
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  const db = await readDb();
  const now = new Date().toISOString();

  if (body.kind === "logistics-restock") {
    const { itemId, addQty } = body as { itemId: string; addQty: number };
    const idx = db.logistics.findIndex((l) => l.id === itemId);
    if (idx === -1) return NextResponse.json({ error: "Item tidak ditemukan" }, { status: 404 });
    db.logistics[idx].stock += Number(addQty || 0);
    await writeDb(db);
    return NextResponse.json({ item: db.logistics[idx] });
  }

  if (body.kind === "logistics-create") {
    const { sku, name, category, stock, minStock, unit, unitPrice } = body;
    const item = {
      id: `log-${Date.now()}`,
      sku: sku || `MAT-${Date.now().toString().slice(-4)}`,
      name,
      category: category || "Lainnya",
      stock: Number(stock || 0),
      minStock: Number(minStock || 2),
      unit: unit || "pcs",
      unitPrice: Number(unitPrice || 0),
    };
    db.logistics.push(item);
    await writeDb(db);
    return NextResponse.json({ item }, { status: 201 });
  }

  if (body.kind === "maintenance-tahap2-photo") {
    const { id, slotIndex, dataUrl } = body as {
      id: string;
      slotIndex: number;
      dataUrl: string | null;
    };
    const idx = db.maintenanceTickets.findIndex((t) => t.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Work Order tidak ditemukan." }, { status: 404 });
    }
    const current = db.maintenanceTickets[idx].tahap2Photos || [null, null, null, null];
    const next = [...current];
    next[slotIndex] = dataUrl;
    db.maintenanceTickets[idx] = {
      ...db.maintenanceTickets[idx],
      tahap2Photos: next,
    };
    await writeDb(db);
    return NextResponse.json({ ticket: db.maintenanceTickets[idx] });
  }

  if (body.kind === "maintenance-tahap1") {
    const { id, photos } = body as { id: string; photos: string[] };
    const idx = db.maintenanceTickets.findIndex((t) => t.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Work Order tidak ditemukan." }, { status: 404 });
    }
    if (!photos || photos.length === 0) {
      return NextResponse.json(
        { error: "Upload minimal 1 foto hasil pengecekan Tahap 1." },
        { status: 400 }
      );
    }
    db.maintenanceTickets[idx] = {
      ...db.maintenanceTickets[idx],
      tahap1Done: true,
      tahap1Photos: photos,
      status: "In Progress",
      statusKerja: "On Track",
    };
    const woNo = db.maintenanceTickets[idx].ticketNo;
    const dtIdx = db.dailyTasks.findIndex((d) => d.deskripsi?.includes(woNo));
    if (dtIdx !== -1) {
      db.dailyTasks[dtIdx].status = "On Progress";
    }
    await writeDb(db);
    return NextResponse.json({ ticket: db.maintenanceTickets[idx] });
  }

  if (body.kind === "maintenance-create") {
    const {
      tanggal,
      kodeProperty,
      nomorUnit,
      pelapor,
      kategori,
      deskripsi,
      picTeknisi,
      materials,
      biayaJasa,
      chargeTo,
      status,
      jamMulai,
      jamSelesai,
      kodeKerja,
      kodeVendor,
      qty,
      satuan,
      hargaSatuan,
      biayaAdmin,
      statusKerja,
      statusBayar,
      kodePembayaran,
      catatanPekerjaan,
    } = body as {
      tanggal: string;
      kodeProperty: string;
      nomorUnit: string;
      pelapor: string;
      kategori: MaintenanceTicket["kategori"];
      deskripsi: string;
      picTeknisi: string;
      materials: { itemId: string; qty: number }[];
      biayaJasa: number;
      chargeTo: ChargeTarget;
      status: TicketStatus;
      jamMulai?: string;
      jamSelesai?: string;
      kodeKerja?: "Teknis" | "Log";
      kodeVendor?: "Int" | "Ext";
      qty?: number;
      satuan?: string;
      hargaSatuan?: number;
      biayaAdmin?: number;
      statusKerja?: MaintenanceTicket["statusKerja"];
      statusBayar?: "Unpaid" | "Paid";
      kodePembayaran?: string;
      catatanPekerjaan?: string;
    };

    const usedMaterials: MaintenanceMaterialUsage[] = [];
    for (const m of materials || []) {
      if (!m.itemId || m.qty <= 0) continue;
      const logIdx = db.logistics.findIndex((l) => l.id === m.itemId);
      if (logIdx !== -1) {
        const logItem = db.logistics[logIdx];
        const qty = Math.min(Number(m.qty), logItem.stock);
        db.logistics[logIdx].stock = Math.max(0, logItem.stock - qty);
        usedMaterials.push({
          itemId: logItem.id,
          itemName: logItem.name,
          qty,
          unitPrice: logItem.unitPrice,
          subtotal: qty * logItem.unitPrice,
        });
      }
    }

    const materialTotal = usedMaterials.reduce((sum, m) => sum + m.subtotal, 0);
    const jasa = Number(biayaJasa || 0);
    const admin = Number(biayaAdmin || 0);
    const unitQty = Number(qty || 1);
    const unitPrice = Number(hargaSatuan || 0);
    const totalBiaya =
      materialTotal + jasa + (unitPrice > 0 ? unitPrice * unitQty + admin : 0);

    const ticket: MaintenanceTicket = {
      id: `mt-${Date.now()}`,
      ticketNo: `WO-2026-${String(db.maintenanceTickets.length + 1).padStart(3, "0")}`,
      tanggal: tanggal || now.slice(0, 10),
      kodeProperty,
      nomorUnit,
      pelapor,
      kategori,
      deskripsi,
      picTeknisi,
      materials: usedMaterials,
      biayaJasa: jasa,
      totalBiaya,
      chargeTo,
      status: status || "Done",
      postedToFinance: false,
      settledInTransferId: null,
      createdAt: now,
      jamMulai: jamMulai || "10:00",
      jamSelesai: jamSelesai || "11:00",
      kodeKerja: kodeKerja || "Teknis",
      kodeVendor: kodeVendor || "Int",
      qty: unitQty,
      satuan: satuan || "Unit",
      hargaSatuan: unitPrice,
      biayaAdmin: admin,
      statusKerja: statusKerja || "On Track",
      statusBayar: statusBayar || "Unpaid",
      kodePembayaran: kodePembayaran || "",
      catatanPekerjaan: catatanPekerjaan || "",
      photos: [null, null, null, null],
    };

    // Auto-post ke Finance Piutang/Potongan jika Done & dibebankan ke Owner atau Tenant
    if (ticket.status === "Done" && ticket.chargeTo !== "Internal FHL" && ticket.totalBiaya > 0) {
      const unitInfo = db.units.find(
        (u) => u.propertyCode === kodeProperty && u.unitNumber === nomorUnit
      );
      const ownerName = unitInfo?.ownerName || "Pemilik Unit";
      const pihakTertagih =
        ticket.chargeTo === "Owner" ? ownerName : pelapor || "Tenant";

      const matSummary = usedMaterials.map((m) => `${m.itemName} (${m.qty})`).join(", ");
      db.receivables.push({
        id: `fin-${Date.now()}`,
        tanggal: ticket.tanggal,
        sumber: "Maintenance & Logistic",
        refId: ticket.id,
        kodeProperty,
        nomorUnit,
        pihakTertagih,
        chargeTo: ticket.chargeTo,
        deskripsi: `${ticket.ticketNo}: ${matSummary || "Perbaikan"}${jasa > 0 ? " + Jasa" : ""}`,
        nominal: ticket.totalBiaya,
        status: "Unpaid (Piutang)",
        settlementId: null,
      });
      ticket.postedToFinance = true;
    }

    db.maintenanceTickets.unshift(ticket);
    db.dailyTasks.unshift({
      id: `dt-${Date.now()}`,
      tanggal: ticket.tanggal,
      hari: new Date(`${ticket.tanggal}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long" }),
      jam: ticket.jamMulai || "09:00",
      pic: ticket.picTeknisi || "Teknisi",
      divisi: "Maintenance",
      pekerjaan: ticket.kategori || "Maintenance",
      unitProject: `${ticket.kodeProperty} ${ticket.nomorUnit}`,
      deskripsi: `[${ticket.ticketNo}] ${ticket.deskripsi}`,
      linkUpdate: "",
      status: "Pending",
    });
    await writeDb(db);
    return NextResponse.json({ ticket }, { status: 201 });
  }

  if (body.kind === "additional-create") {
    const { tanggal, kodeProperty, nomorUnit, namaPemohon, jenisRequest, keterangan, biaya, chargeTo } =
      body as Partial<AdditionalRequest>;
    const reqItem: AdditionalRequest = {
      id: `add-${Date.now()}`,
      tanggal: tanggal || now.slice(0, 10),
      kodeProperty: kodeProperty || "PRS",
      nomorUnit: nomorUnit || "-",
      namaPemohon: namaPemohon || "-",
      jenisRequest: jenisRequest || "Lainnya",
      keterangan: keterangan || "",
      biaya: Number(biaya || 0),
      chargeTo: chargeTo || "Tenant",
      status: "Approved",
      postedToFinance: false,
      createdAt: now,
    };

    if (reqItem.chargeTo !== "Internal FHL" && reqItem.biaya > 0) {
      db.receivables.push({
        id: `fin-${Date.now()}`,
        tanggal: reqItem.tanggal,
        sumber: "Additional & Request",
        refId: reqItem.id,
        kodeProperty: reqItem.kodeProperty,
        nomorUnit: reqItem.nomorUnit,
        pihakTertagih: reqItem.namaPemohon,
        chargeTo: reqItem.chargeTo,
        deskripsi: `${reqItem.jenisRequest}: ${reqItem.keterangan}`,
        nominal: reqItem.biaya,
        status: "Unpaid (Piutang)",
        settlementId: null,
      });
      reqItem.postedToFinance = true;
    }

    db.additionalRequests.unshift(reqItem);
    await writeDb(db);
    return NextResponse.json({ additionalRequest: reqItem }, { status: 201 });
  }

  if (body.kind === "owner-survey-create") {
    const survey: OwnerSurvey = {
      id: `os-${Date.now()}`,
      namaOwner: body.namaOwner,
      noWhatsapp: body.noWhatsapp,
      kodeProperty: body.kodeProperty,
      nomorUnit: body.nomorUnit,
      tanggalSurvey: body.tanggalSurvey,
      jamSurvey: body.jamSurvey,
      picSurvey: body.picSurvey,
      catatanStandardisasi: body.catatanStandardisasi || "",
      status: "Pending",
    };
    db.ownerSurveys.unshift(survey);
    await writeDb(db);
    return NextResponse.json({ survey }, { status: 201 });
  }

  if (body.kind === "owner-admission-create") {
    const adm: OwnerAdmission = {
      id: `oa-${Date.now()}`,
      namaOwner: body.namaOwner,
      noWhatsapp: body.noWhatsapp,
      email: body.email || "",
      noKtp: body.noKtp,
      bankName: body.bankName,
      noRekening: body.noRekening,
      namaPemilikRekening: body.namaPemilikRekening || body.namaOwner,
      kodeProperty: body.kodeProperty,
      nomorUnit: body.nomorUnit,
      typeUnit: body.typeUnit || "Studio",
      kondisi: body.kondisi || "Furnished",
      luas: body.luas || "",
      ipl: Number(String(body.ipl || "0").replace(/\D/g, "")) || 0,
      jenisKerjasama: body.jenisKerjasama || `Bagi Hasil ${Number(body.managementFeePct || 10)}%`,
      managementFeePct: Number(body.managementFeePct || 10),
      tanggalMulai: body.tanggalMulai || now.slice(0, 10),
      tanggalSelesai: body.tanggalSelesai || "",
      ktpPhoto: body.ktpPhoto || null,
      pksFile: body.pksFile || null,
      pksFileName: body.pksFileName || "",
      unitPhotos: body.unitPhotos || [null, null, null],
      createdAt: now,
    };
    db.ownerAdmissions.unshift(adm);

    // Sync unit ke Database Unit
    const existingUnitIdx = db.units.findIndex(
      (u) =>
        u.propertyCode.trim().toUpperCase() === adm.kodeProperty.trim().toUpperCase() &&
        u.unitNumber.trim().toLowerCase() === adm.nomorUnit.trim().toLowerCase()
    );
    if (existingUnitIdx !== -1) {
      db.units[existingUnitIdx] = {
        ...db.units[existingUnitIdx],
        ownerName: adm.namaOwner,
        ownerContact: adm.noWhatsapp,
        ownerEmail: adm.email || db.units[existingUnitIdx].ownerEmail || "",
        ownerRekening: `${adm.bankName} ${adm.noRekening}`.trim(),
        namaPemilikRekening: adm.namaPemilikRekening || adm.namaOwner,
        ownerKerjasamaMulai: adm.tanggalMulai,
        ownerKerjasamaSelesai: adm.tanggalSelesai || "",
        type: adm.typeUnit,
        kondisi: adm.kondisi || db.units[existingUnitIdx].kondisi,
        luas: adm.luas || db.units[existingUnitIdx].luas,
        ipl: adm.ipl || db.units[existingUnitIdx].ipl,
      };
    } else {
      db.units.push({
        id: `u-${Date.now()}`,
        propertyCode: adm.kodeProperty,
        unitNumber: adm.nomorUnit,
        type: adm.typeUnit,
        status: "Available",
        kondisi: adm.kondisi || "Furnished",
        luas: adm.luas || "",
        ipl: adm.ipl || 0,
        ownerName: adm.namaOwner,
        ownerContact: adm.noWhatsapp,
        ownerEmail: adm.email || "",
        ownerRekening: `${adm.bankName} ${adm.noRekening}`.trim(),
        namaPemilikRekening: adm.namaPemilikRekening || adm.namaOwner,
        ownerKerjasamaMulai: adm.tanggalMulai,
        ownerKerjasamaSelesai: adm.tanggalSelesai || "",
      });
    }

    await writeDb(db);
    return NextResponse.json({ ownerAdmission: adm }, { status: 201 });
  }

  if (body.kind === "vendor-create") {
    const vendor = {
      id: `vnd-${Date.now()}`,
      supplierName: body.supplierName,
      contactPerson: body.contactPerson || "",
      phone: body.phone || "",
      email: body.email || "",
      address: body.address || "",
      notes: body.notes || "",
    };
    db.vendors.unshift(vendor);
    await writeDb(db);
    return NextResponse.json({ vendor }, { status: 201 });
  }

  if (body.kind === "stock-purchase") {
    const { tanggal, supplierId, itemId, qty, hargaBeliSatuan } = body;
    const sup = db.vendors.find((v) => v.id === supplierId);
    const logIdx = db.logistics.findIndex((l) => l.id === itemId);
    if (logIdx === -1) {
      return NextResponse.json({ error: "Material tidak ditemukan" }, { status: 404 });
    }
    const q = Number(qty || 1);
    const price = Number(hargaBeliSatuan || db.logistics[logIdx].unitPrice);
    db.logistics[logIdx].stock += q;

    const purchase = {
      id: `sp-${Date.now()}`,
      tanggal: tanggal || now.slice(0, 10),
      supplierId: sup?.id || "",
      supplierName: sup?.supplierName || "Supplier",
      itemId: db.logistics[logIdx].id,
      itemName: db.logistics[logIdx].name,
      qty: q,
      hargaBeliSatuan: price,
      total: q * price,
    };
    db.stockPurchases.unshift(purchase);
    await writeDb(db);
    return NextResponse.json({ purchase }, { status: 201 });
  }

  if (body.kind === "vendor-payment-create") {
    const q = Number(body.qty || 1);
    const price = Number(body.hargaSatuan || 0);
    const vp = {
      id: `vp-${Date.now()}`,
      namaVendor: body.namaVendor,
      pic: body.pic || "",
      tanggal: body.tanggal || now.slice(0, 10),
      nomorUnit: body.nomorUnit,
      jenisPerbaikan: body.jenisPerbaikan,
      qty: q,
      satuan: body.satuan || "Unit",
      hargaSatuan: price,
      total: q * price,
      status: "Unpaid" as const,
    };
    db.vendorPayments.unshift(vp);
    await writeDb(db);
    return NextResponse.json({ vendorPayment: vp }, { status: 201 });
  }

  if (body.kind === "parking-create") {
    const pm = {
      id: `pm-${Date.now()}`,
      noUnit: body.noUnit,
      plat: body.plat,
      jenisKendaraan: body.jenisKendaraan || "MOTOR",
      status: "Familien Haus Living" as const,
      nama: body.nama,
      email: body.email || "",
      bayarVia: body.bayarVia || "QRIS",
      jumlah: Number(body.jumlah || 175000),
      trfGradeo: Number(body.trfGradeo || 135000),
    };
    db.parkingMembers.unshift(pm);
    await writeDb(db);
    return NextResponse.json({ parkingMember: pm }, { status: 201 });
  }

  if (body.kind === "daily-task-create") {
    const dt = {
      id: `dt-${Date.now()}`,
      tanggal: body.tanggal || now.slice(0, 10),
      hari: body.hari || "Hari Ini",
      divisi: body.divisi || "Operasional",
      pic: body.pic || "MAP",
      unitProject: body.unitProject || "-",
      pekerjaan: body.pekerjaan,
      deskripsi: body.deskripsi || "",
      jam: body.jam || "09:00 WIB",
      status: "On Progress" as const,
      linkUpdate: body.linkUpdate || "",
    };
    db.dailyTasks.unshift(dt);
    await writeDb(db);
    return NextResponse.json({ dailyTask: dt }, { status: 201 });
  }

  return NextResponse.json({ error: "Invalid operation kind" }, { status: 400 });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const db = await readDb();

  if (body.kind === "owner-survey-status") {
    const idx = db.ownerSurveys.findIndex((s) => s.id === body.id);
    if (idx !== -1) {
      db.ownerSurveys[idx].status = body.status;
      if (body.photos) {
        db.ownerSurveys[idx].photos = body.photos;
      }
      await writeDb(db);
      return NextResponse.json({ survey: db.ownerSurveys[idx] });
    }
  }

  if (body.kind === "owner-survey-update") {
    const idx = db.ownerSurveys.findIndex((s) => s.id === body.id);
    if (idx !== -1) {
      db.ownerSurveys[idx] = {
        ...db.ownerSurveys[idx],
        ...body.data,
      };
      await writeDb(db);
      return NextResponse.json({ survey: db.ownerSurveys[idx] });
    }
  }

  if (body.kind === "maintenance-update") {
    const idx = db.maintenanceTickets.findIndex((t) => t.id === body.id);
    if (idx !== -1) {
      db.maintenanceTickets[idx] = {
        ...db.maintenanceTickets[idx],
        ...body.data,
      };
      await writeDb(db);
      return NextResponse.json({ ticket: db.maintenanceTickets[idx] });
    }
  }

  if (body.kind === "maintenance-cancel") {
    const idx = db.maintenanceTickets.findIndex((t) => t.id === body.id);
    if (idx !== -1) {
      db.maintenanceTickets[idx].statusKerja = "Cancelled";
      await writeDb(db);
      return NextResponse.json({ ticket: db.maintenanceTickets[idx] });
    }
  }

  if (body.kind === "vendor-payment-paid") {
    const idx = db.vendorPayments.findIndex((v) => v.id === body.id);
    if (idx !== -1) {
      db.vendorPayments[idx].status = "Paid";
      await writeDb(db);
      return NextResponse.json({ vendorPayment: db.vendorPayments[idx] });
    }
  }

  if (body.kind === "daily-task-done") {
    const idx = db.dailyTasks.findIndex((d) => d.id === body.id);
    if (idx !== -1) {
      db.dailyTasks[idx].status = "Done";
      await writeDb(db);
      return NextResponse.json({ dailyTask: db.dailyTasks[idx] });
    }
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
