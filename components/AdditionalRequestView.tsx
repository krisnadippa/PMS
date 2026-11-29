"use client";
import React, { useState } from "react";
import {
  AdditionalRequest,
  ChargeTarget,
  ParkingMember,
  PropertyMaster,
  UnitMaster,
} from "@/lib/types";
import { formatDotNumber, parseDotNumber } from "@/lib/currency";

interface AdditionalRequestViewProps {
  requests: AdditionalRequest[];
  parkingMembers: ParkingMember[];
  properties: PropertyMaster[];
  units: UnitMaster[];
  onRefresh: () => Promise<void>;
}

const formatRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export function AdditionalRequestView({
  requests,
  parkingMembers,
  properties,
  units,
  onRefresh,
}: AdditionalRequestViewProps) {
  const [tab, setTab] = useState<"requests" | "parking">("requests");
  const [pmUnit, setPmUnit] = useState("");
  const [pmPlat, setPmPlat] = useState("");
  const [pmJenis, setPmJenis] = useState<"MOTOR" | "CAR">("MOTOR");
  const [pmNama, setPmNama] = useState("");
  const [pmEmail, setPmEmail] = useState("");
  const [pmJumlah, setPmJumlah] = useState("175.000");
  const [kodeProperty, setKodeProperty] = useState(properties[0]?.code || "PRS");
  const [nomorUnit, setNomorUnit] = useState("");
  const [namaPemohon, setNamaPemohon] = useState("");
  const [jenisRequest, setJenisRequest] = useState("Extra Access Card");
  const [keterangan, setKeterangan] = useState("");
  const [biaya, setBiaya] = useState("150.000");
  const [chargeTo, setChargeTo] = useState<ChargeTarget>("Tenant");
  const [feedback, setFeedback] = useState("");

  const propertyUnits = units.filter((u) => !kodeProperty || u.propertyCode === kodeProperty);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaPemohon.trim()) return;
    const res = await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "additional-create",
        tanggal: new Date().toISOString().slice(0, 10),
        kodeProperty,
        nomorUnit: nomorUnit || "-",
        namaPemohon,
        jenisRequest,
        keterangan,
        biaya: parseDotNumber(biaya),
        chargeTo,
      }),
    });
    if (res.ok) {
      await onRefresh();
      setNamaPemohon("");
      setKeterangan("");
      setFeedback("Request tambahan tersimpan & otomatis masuk ke Piutang Finance.");
    }
  };

  const handleCreateParking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pmUnit.trim() || !pmPlat.trim() || !pmNama.trim()) return;
    const jml = parseDotNumber(pmJumlah);
    const res = await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "parking-create",
        noUnit: pmUnit,
        plat: pmPlat,
        jenisKendaraan: pmJenis,
        nama: pmNama,
        email: pmEmail,
        jumlah: jml,
        trfGradeo: Math.max(0, jml - 40000),
      }),
    });
    if (res.ok) {
      setPmUnit("");
      setPmPlat("");
      setPmNama("");
      setPmEmail("");
      await onRefresh();
      setFeedback("Member Parkir berhasil didaftarkan.");
    }
  };

  const inputCls =
    "w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold text-gray-800";
  const labelCls = "block text-[11px] font-bold text-gray-800 mb-1";

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-extrabold text-gray-900">
          Additional & Request / Member Parkir
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("requests")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "requests" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Additional Request ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("parking")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "parking" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Member Parkir ({parkingMembers.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
          {feedback}
        </div>
      )}

      {tab === "parking" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleCreateParking}
            className="lg:col-span-4 bg-white rounded-3xl border border-gray-200 p-5 space-y-2.5"
          >
            <h3 className="text-sm font-extrabold text-gray-900 text-center">
              Daftar Member Parkir
            </h3>
            <div>
              <label className={labelCls}>No. Unit *</label>
              <input
                type="text"
                required
                value={pmUnit}
                onChange={(e) => setPmUnit(e.target.value)}
                placeholder="2/C12/16"
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Plat Nomor *</label>
                <input
                  type="text"
                  required
                  value={pmPlat}
                  onChange={(e) => setPmPlat(e.target.value)}
                  placeholder="AD 5809 WU"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Jenis</label>
                <select
                  value={pmJenis}
                  onChange={(e) => setPmJenis(e.target.value as "MOTOR" | "CAR")}
                  className={inputCls}
                >
                  <option value="MOTOR">MOTOR</option>
                  <option value="CAR">CAR</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>Nama *</label>
              <input
                type="text"
                required
                value={pmNama}
                onChange={(e) => setPmNama(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input
                type="email"
                value={pmEmail}
                onChange={(e) => setPmEmail(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Jumlah (Rp)</label>
              <input
                type="text"
                inputMode="numeric"
                value={pmJumlah}
                onChange={(e) => setPmJumlah(formatDotNumber(e.target.value))}
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
            >
              Simpan Member Parkir
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-200 p-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b text-gray-600">
                <tr>
                  <th className="p-2.5 font-bold">No. Unit</th>
                  <th className="p-2.5 font-bold">Plat</th>
                  <th className="p-2.5 font-bold">Jenis</th>
                  <th className="p-2.5 font-bold">Nama</th>
                  <th className="p-2.5 font-bold">Jumlah</th>
                  <th className="p-2.5 font-bold">TRF GRADEO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {parkingMembers.map((pm) => (
                  <tr key={pm.id}>
                    <td className="p-2.5 font-bold">{pm.noUnit}</td>
                    <td className="p-2.5 font-mono">{pm.plat}</td>
                    <td className="p-2.5">{pm.jenisKendaraan}</td>
                    <td className="p-2.5 font-semibold">
                      {pm.nama}
                      <div className="text-[10px] text-gray-400">{pm.email}</div>
                    </td>
                    <td className="p-2.5 font-bold">{formatRp(pm.jumlah)}</td>
                    <td className="p-2.5 font-semibold text-emerald-700">
                      {formatRp(pm.trfGradeo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-3xl border border-gray-200 p-5 space-y-3"
        >
          <h2 className="text-base font-extrabold text-gray-900 text-center">
            Additional & Request
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>Kode Property</label>
              <select
                value={kodeProperty}
                onChange={(e) => setKodeProperty(e.target.value)}
                className={inputCls}
              >
                {properties.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>No. Unit</label>
              <select
                value={nomorUnit}
                onChange={(e) => setNomorUnit(e.target.value)}
                className={inputCls}
              >
                <option value="">Pilih Unit</option>
                {propertyUnits.map((u) => (
                  <option key={u.id} value={u.unitNumber}>
                    {u.unitNumber}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Nama Pemohon *</label>
            <input
              type="text"
              required
              value={namaPemohon}
              onChange={(e) => setNamaPemohon(e.target.value)}
              placeholder="Nama Tenant / Owner"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>Jenis Request</label>
              <select
                value={jenisRequest}
                onChange={(e) => setJenisRequest(e.target.value)}
                className={inputCls}
              >
                <option value="Extra Access Card">Extra Access Card</option>
                <option value="Deep Cleaning">Deep Cleaning</option>
                <option value="Laundry">Laundry</option>
                <option value="Parkir Bulanan">Parkir Bulanan</option>
                <option value="Tambah Furniture">Tambah Furniture</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Tagih Ke (Finance)</label>
              <select
                value={chargeTo}
                onChange={(e) => setChargeTo(e.target.value as ChargeTarget)}
                className={inputCls}
              >
                <option value="Tenant">Tenant</option>
                <option value="Owner">Owner (Potong Settlement)</option>
                <option value="Internal FHL">Internal FHL</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Biaya (Rp)</label>
            <input
              type="text"
              inputMode="numeric"
              value={biaya}
              onChange={(e) => setBiaya(formatDotNumber(e.target.value))}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Keterangan</label>
            <textarea
              rows={2}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Detail tambahan..."
              className="w-full p-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
          >
            Submit Request
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-gray-900">
            Daftar Additional & Request
          </h3>
          <div className="space-y-2.5">
            {requests.map((r) => (
              <div
                key={r.id}
                className="bg-[#F7F7F8] rounded-2xl p-3.5 border border-gray-200 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-gray-900">{r.jenisRequest}</span>
                    <span className="text-[11px] font-semibold text-gray-500">
                      ({r.kodeProperty} • {r.nomorUnit})
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-600 mt-0.5">
                    Pemohon: <strong>{r.namaPemohon}</strong> — {r.keterangan || "-"}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-extrabold text-gray-900">{formatRp(r.biaya)}</p>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                    Charge: {r.chargeTo}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
