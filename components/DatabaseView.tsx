"use client";
import React, { useState } from "react";
import {
  PropertyMaster,
  ShowUnitRequest,
  TenantAdmission,
  UnitMaster,
  UnitStatus,
} from "@/lib/types";

interface DatabaseViewProps {
  properties: PropertyMaster[];
  units: UnitMaster[];
  showUnits: ShowUnitRequest[];
  admissions: TenantAdmission[];
  onRefresh: () => Promise<void>;
}

export function DatabaseView({
  properties,
  units,
  showUnits,
  admissions,
  onRefresh,
}: DatabaseViewProps) {
  const [tab, setTab] = useState<"show-units" | "units" | "admissions">("show-units");
  const [newProp, setNewProp] = useState(properties[0]?.code || "PRS");
  const [newUnitNo, setNewUnitNo] = useState("");
  const [newUnitType, setNewUnitType] = useState<"Studio" | "1 BR" | "2 BR">("Studio");

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUnitNo.trim()) return;
    await fetch("/api/master", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        propertyCode: newProp,
        unitNumber: newUnitNo,
        type: newUnitType,
        status: "Available",
      }),
    });
    setNewUnitNo("");
    await onRefresh();
  };

  const handleUnitStatusChange = async (id: string, status: UnitStatus) => {
    await fetch("/api/master", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-extrabold text-gray-900">Database Master & Riwayat</h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("show-units")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "show-units" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Database Show Unit ({showUnits.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("units")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "units" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Master Unit ({units.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("admissions")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "admissions" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Tenant Admission ({admissions.length})
          </button>
        </div>
      </div>

      {tab === "show-units" && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
              <tr>
                <th className="p-3 font-bold">Nama</th>
                <th className="p-3 font-bold">WhatsApp</th>
                <th className="p-3 font-bold">Property</th>
                <th className="p-3 font-bold">Tgl & Jam S.U</th>
                <th className="p-3 font-bold">PIC</th>
                <th className="p-3 font-bold">Status</th>
                <th className="p-3 font-bold">Unit Ditunjukkan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {showUnits.map((su) => (
                <tr key={su.id}>
                  <td className="p-3 font-bold text-gray-900">{su.nama}</td>
                  <td className="p-3 text-gray-600">{su.noWhatsapp}</td>
                  <td className="p-3 font-semibold">{su.kodeProperty}</td>
                  <td className="p-3">
                    {su.tanggalShowUnit} {su.jamShowUnit}
                  </td>
                  <td className="p-3 font-semibold">{su.kodePic}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        su.status === "Done"
                          ? "bg-emerald-50 text-emerald-700"
                          : su.status === "Cancelled"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {su.status}
                    </span>
                  </td>
                  <td className="p-3 text-gray-600">
                    {su.doneUnits?.map((d) => d.unitNumber).join(", ") || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "units" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddUnit}
            className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-end gap-3"
          >
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Property</label>
              <select
                value={newProp}
                onChange={(e) => setNewProp(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              >
                {properties.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">No. Unit</label>
              <input
                type="text"
                value={newUnitNo}
                onChange={(e) => setNewUnitNo(e.target.value)}
                placeholder="Contoh: 1/C05/02"
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Tipe</label>
              <select
                value={newUnitType}
                onChange={(e) => setNewUnitType(e.target.value as "Studio" | "1 BR" | "2 BR")}
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              >
                <option value="Studio">Studio</option>
                <option value="1 BR">1 BR</option>
                <option value="2 BR">2 BR</option>
              </select>
            </div>
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-[#F5B014] text-xs font-bold text-gray-900 cursor-pointer"
            >
              + Tambah Unit
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <tr>
                  <th className="p-3 font-bold">Property</th>
                  <th className="p-3 font-bold">No. Unit</th>
                  <th className="p-3 font-bold">Tipe</th>
                  <th className="p-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {units.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3 font-bold">{u.propertyCode}</td>
                    <td className="p-3 font-bold text-gray-900">{u.unitNumber}</td>
                    <td className="p-3">{u.type}</td>
                    <td className="p-3">
                      <select
                        value={u.status}
                        onChange={(e) =>
                          handleUnitStatusChange(u.id, e.target.value as UnitStatus)
                        }
                        className="h-7 px-2 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                      >
                        <option value="Available">Available</option>
                        <option value="Active">Active</option>
                        <option value="Booking">Booking</option>
                        <option value="Standardisasi">Standardisasi</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "admissions" && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
              <tr>
                <th className="p-3 font-bold">Nama Tenant</th>
                <th className="p-3 font-bold">Property / Unit</th>
                <th className="p-3 font-bold">No. Kontrak</th>
                <th className="p-3 font-bold">Periode Kontrak</th>
                <th className="p-3 font-bold">Harga Sewa</th>
                <th className="p-3 font-bold">Signed Contract</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {admissions.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 font-bold text-gray-900">{a.nama}</td>
                  <td className="p-3 font-semibold">
                    {a.kodeProperty} - {a.nomorProperty}
                  </td>
                  <td className="p-3">SPS - {a.contractNumber || "-"}</td>
                  <td className="p-3">
                    {a.tanggalMulaiKontrak} s/d {a.tanggalSelesaiKontrak}
                  </td>
                  <td className="p-3 font-bold">Rp {a.hargaSewa}</td>
                  <td className="p-3">
                    {a.signedContractFile ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                        Uploaded
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold">
                        Pending
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
