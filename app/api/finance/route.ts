export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { DepositAdjustment, OwnerSettlement } from "@/lib/types";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    receivables: db.receivables,
    settlements: db.settlements,
    depositAdjustments: db.depositAdjustments,
    invoices: db.invoices,
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  const db = await readDb();

  // Proses Final Settlement & Transfer ke Pemilik Unit (otomatis memotong piutang Maintenance & Additional)
  if (body.kind === "process-settlement") {
    const {
      periode,
      ownerName,
      kodeProperty,
      nomorUnit,
      bankInfo,
      pendapatanBruto,
      managementFee,
      receivableIds,
    } = body as {
      periode: string;
      ownerName: string;
      kodeProperty: string;
      nomorUnit: string;
      bankInfo: string;
      pendapatanBruto: number;
      managementFee: number;
      receivableIds: string[];
    };

    const selectedReceivables = db.receivables.filter((r) =>
      (receivableIds || []).includes(r.id)
    );
    const potonganMaintenance = selectedReceivables
      .filter((r) => r.sumber === "Maintenance & Logistic")
      .reduce((s, r) => s + r.nominal, 0);
    const potonganAdditional = selectedReceivables
      .filter((r) => r.sumber !== "Maintenance & Logistic")
      .reduce((s, r) => s + r.nominal, 0);

    const netTransfer = Math.max(
      0,
      Number(pendapatanBruto) -
        Number(managementFee) -
        potonganMaintenance -
        potonganAdditional
    );

    const settlement: OwnerSettlement = {
      id: `settle-${Date.now()}`,
      tanggalTransfer: new Date().toISOString().slice(0, 10),
      periode,
      ownerName,
      kodeProperty,
      nomorUnit,
      bankInfo,
      pendapatanBruto: Number(pendapatanBruto),
      managementFee: Number(managementFee),
      potonganMaintenance,
      potonganAdditional,
      netTransfer,
      deductedReceivableIds: selectedReceivables.map((r) => r.id),
      status: "Transferred",
    };

    // Tandai semua piutang terpilih sebagai Deducted in Settlement & tandai tiket maintenance sudah terpotong
    for (const r of db.receivables) {
      if (settlement.deductedReceivableIds.includes(r.id)) {
        r.status = "Deducted in Settlement";
        r.settlementId = settlement.id;
        if (r.sumber === "Maintenance & Logistic") {
          const mt = db.maintenanceTickets.find((m) => m.id === r.refId);
          if (mt) mt.settledInTransferId = settlement.id;
        }
      }
    }

    db.settlements.unshift(settlement);
    await writeDb(db);
    return NextResponse.json({ settlement }, { status: 201 });
  }

  // Update / Refund Deposit
  if (body.kind === "deposit-update") {
    const adj: DepositAdjustment = {
      admissionId: body.admissionId,
      potonganKerusakan: Number(body.potonganKerusakan || 0),
      catatanPotongan: body.catatanPotongan || "",
      statusRefund: body.statusRefund || "Held",
      bankAccount: body.bankAccount || "",
      nameAccount: body.nameAccount || "",
      checkOutDate: body.checkOutDate || "",
      tanggalRefund:
        body.statusRefund === "Done" || body.statusRefund === "Refunded"
          ? new Date().toISOString().slice(0, 10)
          : undefined,
    };
    const idx = db.depositAdjustments.findIndex((d) => d.admissionId === adj.admissionId);
    if (idx !== -1) {
      db.depositAdjustments[idx] = adj;
    } else {
      db.depositAdjustments.push(adj);
    }
    await writeDb(db);
    return NextResponse.json({ depositAdjustment: adj });
  }

  if (body.kind === "invoice-save") {
    const inv = body.invoice;
    const idx = db.invoices.findIndex((i) => i.id === inv.id);
    if (idx !== -1) {
      db.invoices[idx] = { ...db.invoices[idx], ...inv };
      await writeDb(db);
      return NextResponse.json({ invoice: db.invoices[idx] });
    }
    const created = {
      ...inv,
      id: `inv-${Date.now()}`,
      nomorInvoice:
        inv.nomorInvoice ||
        `${inv.typeInvoice === "CSO" ? "DSP" : "BOK"}${String(db.invoices.length + 1).padStart(5, "0")}`,
    };
    db.invoices.unshift(created);
    await writeDb(db);
    return NextResponse.json({ invoice: created }, { status: 201 });
  }

  return NextResponse.json({ error: "Invalid finance action" }, { status: 400 });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const db = await readDb();
  if (body.kind === "mark-paid") {
    const idx = db.receivables.findIndex((r) => r.id === body.id);
    if (idx !== -1) {
      db.receivables[idx].status = "Paid";
      await writeDb(db);
      return NextResponse.json({ receivable: db.receivables[idx] });
    }
  }
  if (body.kind === "update-settlement") {
    const idx = db.settlements.findIndex((s) => s.id === body.id);
    if (idx === -1) {
      return NextResponse.json({ error: "Data settlement tidak ditemukan." }, { status: 404 });
    }
    const existing = db.settlements[idx];
    db.settlements[idx] = {
      ...existing,
      tanggalTransfer: body.tanggalTransfer ?? existing.tanggalTransfer,
      periode: body.periode ?? existing.periode,
      bankInfo: body.bankInfo ?? existing.bankInfo,
      buktiTransfer: body.buktiTransfer !== undefined ? body.buktiTransfer : existing.buktiTransfer,
      catatanTransfer: body.catatanTransfer !== undefined ? body.catatanTransfer : existing.catatanTransfer,
    };
    await writeDb(db);
    return NextResponse.json({ settlement: db.settlements[idx] });
  }
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
