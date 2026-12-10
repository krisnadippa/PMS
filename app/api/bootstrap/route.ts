export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  return NextResponse.json(
    {
      properties: db.properties,
      units: db.units,
      pics: db.pics,
      showUnits: [...db.showUnits].sort((a, b) =>
        `${a.tanggalShowUnit}T${a.jamShowUnit}`.localeCompare(
          `${b.tanggalShowUnit}T${b.jamShowUnit}`
        )
      ),
      admissions: [...db.admissions].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      ),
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
      receivables: db.receivables,
      settlements: db.settlements,
      depositAdjustments: db.depositAdjustments,
      invoices: db.invoices,
    },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
  );
}
