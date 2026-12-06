"use client";
import React, { useState } from "react";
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
  const [tab, setTab] = useState<"overview" | "cs-tr">("overview");
  const [periodeLabel, setPeriodeLabel] = useState("01 - 30 NOV 2026");
  const [filterProp, setFilterProp] = useState<string>("ALL");

  const propCodes = Array.from(new Set(units.map((u) => u.propertyCode))).sort();
  const fUnits = filterProp === "ALL" ? units : units.filter((u) => u.propertyCode === filterProp);
  const fShowUnits = filterProp === "ALL" ? showUnits : showUnits.filter((s) => s.kodeProperty === filterProp);
  const fAdmissions = filterProp === "ALL" ? admissions : admissions.filter((a) => a.kodeProperty === filterProp);
  const fTickets = filterProp === "ALL" ? tickets : tickets.filter((t) => t.kodeProperty === filterProp);
  const fReceivables = filterProp === "ALL" ? receivables : receivables.filter((r) => r.kodeProperty === filterProp);
  const fSettlements = filterProp === "ALL" ? settlements : settlements.filter((s) => s.kodeProperty === filterProp);

  const totalMaintenanceCost = fTickets.reduce((s, t) => s + t.totalBiaya, 0);
  const totalUnpaidReceivables = fReceivables
    .filter((r) => r.status === "Unpaid (Piutang)")
    .reduce((s, r) => s + r.nominal, 0);
  const totalTransferred = fSettlements.reduce((s, x) => s + x.netTransfer, 0);
  const totalDeductedInSettlement = fSettlements.reduce(
    (s, x) => s + x.potonganMaintenance + x.potonganAdditional,
    0
  );
  const lowStockCount = logistics.filter((l) => l.stock <= l.minStock).length;

  // CS TR calculations
  const pendingTickets = fTickets.filter(
    (t) => t.statusKerja !== "Done" && t.statusKerja !== "Cancelled"
  );
  const doneTickets = fTickets.filter((t) => t.statusKerja === "Done");
  const internalDone = doneTickets.filter((t) => t.kodeVendor !== "Ext");
  const vendorDone = doneTickets.filter((t) => t.kodeVendor === "Ext");

  const totalShowUnit = fShowUnits.length;
  const totalDeal = fShowUnits.filter((s) => s.status === "Done").length;
  const dealPct = totalShowUnit > 0 ? Math.round((totalDeal / totalShowUnit) * 100) : 0;

  const paidByTenant = doneTickets
    .filter((t) => t.chargeTo === "Tenant")
    .reduce((s, t) => s + t.totalBiaya, 0);
  const paidByOwner = doneTickets
    .filter((t) => t.chargeTo === "Owner")
    .reduce((s, t) => s + t.totalBiaya, 0);
  const paidByFhl = doneTickets
    .filter((t) => t.chargeTo === "Internal FHL")
    .reduce((s, t) => s + t.totalBiaya, 0);

  const handlePrintCsTr = () => {
    const win = window.open("", "_blank", "width=980,height=1000");
    if (!win) return;
    win.document.open();
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>LAPORAN CS TR</title>
      <style>
        @page { size: A4; margin: 14mm; }
        body { font-family: Arial, sans-serif; font-size: 9.5pt; color: #111; }
        .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #111; padding-bottom: 8px; margin-bottom: 10px; }
        .hdr img { width: 52px; height: 52px; border-radius: 50%; object-fit: cover; }
        .sec { background: #1e3a5f; color: #fff; font-weight: bold; padding: 4px 8px; margin: 12px 0 6px 0; font-size: 9.5pt; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 8.5pt; }
        th, td { border: 1px solid #444; padding: 4px 6px; text-align: left; }
        th { background: #f3f4f6; }
        .sigs { display: flex; justify-content: space-between; margin-top: 26px; text-align: center; }
        @media print { .no-print { display: none; } }
      </style></head><body>
      <div class="no-print" style="background:#3F3F3F;color:#fff;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <span>Preview Laporan Bulanan CS Tenant Relation</span>
        <button onclick="window.print()" style="background:#F5B014;border:none;padding:6px 14px;border-radius:6px;font-weight:bold;cursor:pointer;">Cetak / Simpan PDF</button>
      </div>
      <div class="hdr">
        <div>
          <div style="font-size:13pt;font-weight:bold;">LAPORAN BULANAN</div>
          <div>CS TENANT RELATION - FAMILIEN HAUS LIVING</div>
          <div style="font-size:8.5pt;color:#444;">Periode: ${periodeLabel}</div>
        </div>
        <img src="/logo-familien.jpg" alt="Logo" />
      </div>
      <div class="sec">A. RINGKASAN</div>
      <table>
        <tr><td>Total Keluhan Aktif</td><td>${pendingTickets.length} Kasus</td><td>Total Show Unit</td><td>${totalShowUnit} Calon Tenant</td></tr>
        <tr><td>Total Keluhan Selesai</td><td>${doneTickets.length} Kasus</td><td>Total Deal Show Unit</td><td>${totalDeal} Calon Tenant (${dealPct}%)</td></tr>
      </table>
      <div class="sec">B. COMPLAIN / REQUEST MASIH AKTIF / PENDING</div>
      <table>
        <thead><tr><th>No</th><th>Properti</th><th>Kategori</th><th>Masalah</th><th>Status</th></tr></thead>
        <tbody>
          ${
            pendingTickets.length === 0
              ? '<tr><td colspan="5" style="text-align:center;">Tidak ada keluhan pending.</td></tr>'
              : pendingTickets
                  .map(
                    (t, i) =>
                      `<tr><td>${i + 1}</td><td>${t.kodeProperty} ${t.nomorUnit}</td><td>${t.kategori}</td><td>${t.deskripsi}</td><td>${t.statusKerja || "Pending"}</td></tr>`
                  )
                  .join("")
          }
        </tbody>
      </table>
      <div class="sec">C. COMPLAIN SELESAI (INTERNAL & VENDOR)</div>
      <table>
        <thead><tr><th>No</th><th>Properti</th><th>Tipe</th><th>Pekerjaan</th><th>Biaya</th><th>Paid By</th></tr></thead>
        <tbody>
          ${
            doneTickets.length === 0
              ? '<tr><td colspan="6" style="text-align:center;">Belum ada pekerjaan selesai.</td></tr>'
              : doneTickets
                  .map(
                    (t, i) =>
                      `<tr><td>${i + 1}</td><td>${t.kodeProperty} ${t.nomorUnit}</td><td>${t.kodeVendor === "Ext" ? "Vendor" : "Internal"}</td><td>${t.deskripsi}</td><td>${formatRp(t.totalBiaya)}</td><td>${t.chargeTo}</td></tr>`
                  )
                  .join("")
          }
        </tbody>
      </table>
      <div class="sec">D. SHOW UNIT</div>
      <table>
        <thead><tr><th>No</th><th>Tanggal</th><th>Nama CT</th><th>Source</th><th>Properti</th><th>Status</th></tr></thead>
        <tbody>
          ${
            showUnits.length === 0
              ? '<tr><td colspan="6" style="text-align:center;">Belum ada data show unit.</td></tr>'
              : showUnits
                  .map(
                    (s, i) =>
                      `<tr><td>${i + 1}</td><td>${s.tanggalShowUnit}</td><td>${s.nama}</td><td>${s.referral || "-"}</td><td>${s.kodeProperty}</td><td>${s.status}</td></tr>`
                  )
                  .join("")
          }
        </tbody>
      </table>
      <div class="sigs">
        <div><div>Dibuat Oleh</div><br/><br/><div><strong>CS Tenant Relation</strong></div></div>
        <div><div>Supervisor Check</div><br/><br/><div><strong>Operasional Supervisor</strong></div></div>
      </div>
    </body></html>`);
    win.document.close();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-gray-900">
            Report — Ringkasan Operasional & Laporan Bulanan CS TR
          </h2>
          <p className="text-xs text-gray-500">
            Rekap otomatis dari modul Show Unit, Admission, Request & Maintenance, dan Finance.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("overview")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "overview" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Ringkasan & Tiering
          </button>
          <button
            type="button"
            onClick={() => setTab("cs-tr")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "cs-tr" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Laporan Bulanan CS TR
          </button>
          <select
            value={filterProp}
            onChange={(e) => setFilterProp(e.target.value)}
            className="h-8 px-3 rounded-xl bg-[#F2F2F2] border border-gray-200 text-xs font-bold text-gray-800 cursor-pointer"
          >
            <option value="ALL">Semua Properti ({units.length} Unit)</option>
            {propCodes.map((code) => (
              <option key={code} value={code}>
                Properti {code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {tab === "cs-tr" ? (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-600">Periode:</span>
              <input
                type="text"
                value={periodeLabel}
                onChange={(e) => setPeriodeLabel(e.target.value)}
                className="h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              />
            </div>
            <button
              type="button"
              onClick={handlePrintCsTr}
              className="px-5 py-2 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
            >
              Cetak / Simpan PDF Laporan CS TR
            </button>
          </div>

          {/* A. RINGKASAN */}
          <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2">
            <h3 className="text-xs font-extrabold uppercase bg-[#1E3A5F] text-white px-3 py-1.5 rounded-lg">
              A. Ringkasan
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div className="bg-gray-50 p-3 rounded-xl border">
                <p className="text-gray-500">Keluhan Aktif / Pending</p>
                <p className="text-lg font-extrabold text-amber-600">{pendingTickets.length} Kasus</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl border">
                <p className="text-gray-500">Keluhan Selesai</p>
                <p className="text-lg font-extrabold text-emerald-700">{doneTickets.length} Kasus</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl border">
                <p className="text-gray-500">Total Show Unit</p>
                <p className="text-lg font-extrabold text-gray-900">{totalShowUnit} Calon</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl border">
                <p className="text-gray-500">Deal Show Unit</p>
                <p className="text-lg font-extrabold text-blue-700">
                  {totalDeal} ({dealPct}%)
                </p>
              </div>
            </div>
          </div>

          {/* B. COMPLAIN / REQUEST MASIH AKTIF / PENDING */}
          <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2 overflow-x-auto">
            <h3 className="text-xs font-extrabold uppercase bg-[#1E3A5F] text-white px-3 py-1.5 rounded-lg">
              B. Complain / Request Masih Aktif / Pending ({pendingTickets.length})
            </h3>
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b text-gray-600">
                <tr>
                  <th className="p-2 font-bold">No</th>
                  <th className="p-2 font-bold">Properti</th>
                  <th className="p-2 font-bold">Kategori</th>
                  <th className="p-2 font-bold">Masalah</th>
                  <th className="p-2 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pendingTickets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-gray-400">
                      Tidak ada keluhan pending.
                    </td>
                  </tr>
                ) : (
                  pendingTickets.map((t, idx) => (
                    <tr key={t.id}>
                      <td className="p-2 font-bold">{idx + 1}</td>
                      <td className="p-2 font-bold">
                        {t.kodeProperty} {t.nomorUnit}
                      </td>
                      <td className="p-2">{t.kategori}</td>
                      <td className="p-2">{t.deskripsi}</td>
                      <td className="p-2 font-bold text-amber-700">{t.statusKerja || "Pending"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* C. COMPLAIN SELESAI (INTERNAL & VENDOR) */}
          <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3 overflow-x-auto">
            <h3 className="text-xs font-extrabold uppercase bg-[#1E3A5F] text-white px-3 py-1.5 rounded-lg">
              C. Complain Selesai — Internal ({internalDone.length}) & Vendor ({vendorDone.length})
            </h3>
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b text-gray-600">
                <tr>
                  <th className="p-2 font-bold">No</th>
                  <th className="p-2 font-bold">Properti</th>
                  <th className="p-2 font-bold">Pelaksana</th>
                  <th className="p-2 font-bold">Pekerjaan</th>
                  <th className="p-2 font-bold">Harga Inv</th>
                  <th className="p-2 font-bold">Paid By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {doneTickets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-gray-400">
                      Belum ada pekerjaan selesai.
                    </td>
                  </tr>
                ) : (
                  doneTickets.map((t, idx) => (
                    <tr key={t.id}>
                      <td className="p-2 font-bold">{idx + 1}</td>
                      <td className="p-2 font-bold">
                        {t.kodeProperty} {t.nomorUnit}
                      </td>
                      <td className="p-2">
                        {t.kodeVendor === "Ext" ? "Vendor" : "Team Internal"}
                      </td>
                      <td className="p-2">{t.deskripsi}</td>
                      <td className="p-2 font-bold">{formatRp(t.totalBiaya)}</td>
                      <td className="p-2 font-semibold">{t.chargeTo}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <div className="flex flex-wrap gap-4 text-xs pt-2 border-t border-gray-100">
              <span>
                Paid by Tenant: <strong>{formatRp(paidByTenant)}</strong>
              </span>
              <span>
                Paid by Owner: <strong>{formatRp(paidByOwner)}</strong>
              </span>
              <span>
                Paid by FHL: <strong>{formatRp(paidByFhl)}</strong>
              </span>
            </div>
          </div>

          {/* D. SHOW UNIT */}
          <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2 overflow-x-auto">
            <h3 className="text-xs font-extrabold uppercase bg-[#1E3A5F] text-white px-3 py-1.5 rounded-lg">
              D. Show Unit ({totalShowUnit} Calon Tenant • Deal {dealPct}%)
            </h3>
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b text-gray-600">
                <tr>
                  <th className="p-2 font-bold">No</th>
                  <th className="p-2 font-bold">Tanggal</th>
                  <th className="p-2 font-bold">Nama CT</th>
                  <th className="p-2 font-bold">Source</th>
                  <th className="p-2 font-bold">Properti</th>
                  <th className="p-2 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {showUnits.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-gray-400">
                      Belum ada data Show Unit.
                    </td>
                  </tr>
                ) : (
                  showUnits.map((s, idx) => (
                    <tr key={s.id}>
                      <td className="p-2 font-bold">{idx + 1}</td>
                      <td className="p-2">{s.tanggalShowUnit}</td>
                      <td className="p-2 font-bold">{s.nama}</td>
                      <td className="p-2">{s.referral || "-"}</td>
                      <td className="p-2 font-semibold">{s.kodeProperty}</td>
                      <td className="p-2 font-bold">{s.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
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
        </>
      )}
    </div>
  );
}
