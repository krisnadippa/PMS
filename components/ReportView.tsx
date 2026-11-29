"use client";
import React from "react";
import {
  FinanceReceivable,
  LogisticsItem,
  MaintenanceTicket,
  OwnerSettlement,
  ShowUnitRequest,
  TenantAdmission,
  UnitMaster,
} from "@/lib/types";

interface ReportViewProps {
  units: UnitMaster[];
  showUnits: ShowUnitRequest[];
  admissions: TenantAdmission[];
  tickets: MaintenanceTicket[];
  logistics: LogisticsItem[];
  receivables: FinanceReceivable[];
  settlements: OwnerSettlement[];
}

const formatRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export function ReportView({
  units,
  showUnits,
  admissions,
  tickets,
  logistics,
  receivables,
  settlements,
}: ReportViewProps) {
  const totalMaintenanceCost = tickets.reduce((s, t) => s + t.totalBiaya, 0);
  const totalUnpaidReceivables = receivables
    .filter((r) => r.status === "Unpaid (Piutang)")
    .reduce((s, r) => s + r.nominal, 0);
  const totalTransferred = settlements.reduce((s, x) => s + x.netTransfer, 0);
  const totalDeductedInSettlement = settlements.reduce(
    (s, x) => s + x.potonganMaintenance + x.potonganAdditional,
    0
  );
  const lowStockCount = logistics.filter((l) => l.stock <= l.minStock).length;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 border border-gray-200">
        <h2 className="text-base font-extrabold text-gray-900">
          Report — Ringkasan Operasional & Keuangan Terintegrasi
        </h2>
        <p className="text-xs text-gray-500">
          Rekap otomatis dari modul Show Unit, Admission, Maintenance & Logistic, dan Finance Settlement.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-200">
          <p className="text-xs text-gray-500 font-semibold">Total Biaya Maintenance</p>
          <p className="text-lg font-extrabold text-gray-900 mt-1">
            {formatRp(totalMaintenanceCost)}
          </p>
          <p className="text-[11px] text-gray-400">{tickets.length} Work Order tercatat</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200">
          <p className="text-xs text-gray-500 font-semibold">Piutang Belum Tertagih</p>
          <p className="text-lg font-extrabold text-red-600 mt-1">
            {formatRp(totalUnpaidReceivables)}
          </p>
          <p className="text-[11px] text-gray-400">Menunggu pelunasan / potong settlement</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200">
          <p className="text-xs text-gray-500 font-semibold">Total Net Transfer Owner</p>
          <p className="text-lg font-extrabold text-emerald-700 mt-1">
            {formatRp(totalTransferred)}
          </p>
          <p className="text-[11px] text-gray-400">
            Terpotong biaya: {formatRp(totalDeductedInSettlement)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200">
          <p className="text-xs text-gray-500 font-semibold">Stok Gudang Menipis</p>
          <p className="text-lg font-extrabold text-amber-600 mt-1">{lowStockCount} Item</p>
          <p className="text-[11px] text-gray-400">Dari total {logistics.length} SKU material</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-gray-200 space-y-2 text-xs">
          <h3 className="text-sm font-extrabold text-gray-900">Ringkasan Unit & Okupansi</h3>
          <div className="flex justify-between py-1.5 border-b border-gray-100">
            <span>Total Unit Terdaftar</span>
            <strong>{units.length}</strong>
          </div>
          <div className="flex justify-between py-1.5 border-b border-gray-100">
            <span>Unit Active (Tersewa)</span>
            <strong>{units.filter((u) => u.status === "Active").length}</strong>
          </div>
          <div className="flex justify-between py-1.5 border-b border-gray-100">
            <span>Unit Available (Siap Dipasarkan)</span>
            <strong>{units.filter((u) => u.status === "Available").length}</strong>
          </div>
          <div className="flex justify-between py-1.5">
            <span>Total Tenant Admission</span>
            <strong>{admissions.length}</strong>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-200 space-y-2 text-xs">
          <h3 className="text-sm font-extrabold text-gray-900">Ringkasan Show Unit</h3>
          <div className="flex justify-between py-1.5 border-b border-gray-100">
            <span>Antrian Aktif (Pending)</span>
            <strong>{showUnits.filter((s) => s.status === "Pending").length}</strong>
          </div>
          <div className="flex justify-between py-1.5 border-b border-gray-100">
            <span>Show Unit Selesai (Done)</span>
            <strong className="text-emerald-700">
              {showUnits.filter((s) => s.status === "Done").length}
            </strong>
          </div>
          <div className="flex justify-between py-1.5">
            <span>Show Unit Dibatalkan (Cancelled - tersimpan di DB)</span>
            <strong className="text-red-600">
              {showUnits.filter((s) => s.status === "Cancelled").length}
            </strong>
          </div>
        </div>
      </div>

      {/* Tabel Revenue Tiering (dari sheet TABEL REVENUE) */}
      <div className="bg-white rounded-2xl p-5 border border-gray-200 space-y-3">
        <h3 className="text-sm font-extrabold text-gray-900">
          List Revenue Unit (Tiering Bagi Hasil)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            { title: "Revenue > 30%", cls: "bg-emerald-50 border-emerald-200 text-emerald-900", items: ["PRS 1/C20/S (58%)", "KNG TROPICAL (40%)", "KNG SKY (40%)"] },
            { title: "Revenue 20%", cls: "bg-amber-50 border-amber-200 text-amber-900", items: ["PRS 2/C05/16 (29%)", "PRS 3/A09/10 (26%)", "PRS 3/B05/08 (25%)"] },
            { title: "Revenue 10%", cls: "bg-orange-50 border-orange-200 text-orange-900", items: ["PRS 3/A21/02 (18%)", "PRS 3/B02/11 (17%)", "PRS 2/A10/06 (17%)"] },
            { title: "Revenue < 10%", cls: "bg-red-50 border-red-200 text-red-900", items: ["PRS 1/B20/09 (9%)", "PRS 1/C21/03 (0%)", "PRS 3/B08/10 (0%)"] },
          ].map((tier) => (
            <div key={tier.title} className={`rounded-xl p-3 border ${tier.cls} space-y-1.5`}>
              <p className="font-extrabold">{tier.title}</p>
              <ul className="space-y-1 text-[11px] font-medium">
                {tier.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
