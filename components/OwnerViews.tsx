"use client";
import React, { useState } from "react";
import {
  OwnerAdmission,
  OwnerSurvey,
  PicMaster,
  PropertyMaster,
} from "@/lib/types";
import { SplitDateInput, SplitTimeInput } from "./SplitDateInput";

interface OwnerSurveyViewProps {
  surveys: OwnerSurvey[];
  properties: PropertyMaster[];
  pics: PicMaster[];
  onRefresh: () => Promise<void>;
}

export function OwnerSurveyView({
  surveys,
  properties,
  pics,
  onRefresh,
}: OwnerSurveyViewProps) {
  const [namaOwner, setNamaOwner] = useState("");
  const [noWhatsapp, setNoWhatsapp] = useState("");
  const [kodeProperty, setKodeProperty] = useState(properties[0]?.code || "PRS");
  const [nomorUnit, setNomorUnit] = useState("");
  const [tanggalSurvey, setTanggalSurvey] = useState("");
  const [jamSurvey, setJamSurvey] = useState("");
  const [picSurvey, setPicSurvey] = useState(pics[0]?.code || "MAP");
  const [catatanStandardisasi, setCatatanStandardisasi] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaOwner.trim() || !nomorUnit.trim()) return;
    await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "owner-survey-create",
        namaOwner,
        noWhatsapp,
        kodeProperty,
        nomorUnit,
        tanggalSurvey,
        jamSurvey,
        picSurvey,
        catatanStandardisasi,
      }),
    });
    setNamaOwner("");
    setNoWhatsapp("");
    setNomorUnit("");
    setCatatanStandardisasi("");
    await onRefresh();
  };

  const updateStatus = async (id: string, status: "Done" | "Cancelled") => {
    await fetch("/api/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "owner-survey-status", id, status }),
    });
    await onRefresh();
  };

  const inputCls =
    "w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold text-gray-800";
  const labelCls = "block text-[11px] font-bold text-gray-800 mb-1";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white rounded-3xl border border-gray-200 p-5 space-y-3"
      >
        <h2 className="text-base font-extrabold text-gray-900 text-center">
          Survey Unit Owner
        </h2>

        <div>
          <label className={labelCls}>Nama Pemilik Unit *</label>
          <input
            type="text"
            required
            value={namaOwner}
            onChange={(e) => setNamaOwner(e.target.value)}
            placeholder="Ketik Nama Owner"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>No WhatsApp</label>
          <input
            type="text"
            value={noWhatsapp}
            onChange={(e) => setNoWhatsapp(e.target.value)}
            placeholder="08xxx"
            className={inputCls}
          />
        </div>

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
            <label className={labelCls}>No. Unit *</label>
            <input
              type="text"
              required
              value={nomorUnit}
              onChange={(e) => setNomorUnit(e.target.value)}
              placeholder="Contoh: 2/C19/08"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>Tanggal Survey</label>
            <SplitDateInput value={tanggalSurvey} onChange={setTanggalSurvey} />
          </div>
          <div>
            <label className={labelCls}>Jam Survey</label>
            <SplitTimeInput value={jamSurvey} onChange={setJamSurvey} />
          </div>
        </div>

        <div>
          <label className={labelCls}>PIC Survey</label>
          <select
            value={picSurvey}
            onChange={(e) => setPicSurvey(e.target.value)}
            className={inputCls}
          >
            {pics.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelCls}>Catatan Standardisasi Unit</label>
          <textarea
            rows={2}
            value={catatanStandardisasi}
            onChange={(e) => setCatatanStandardisasi(e.target.value)}
            placeholder="Kebutuhan standardisasi sebelum dipasarkan..."
            className="w-full p-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
          />
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
        >
          Submit Jadwal Survey
        </button>
      </form>

      <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-5 space-y-3">
        <h3 className="text-sm font-extrabold text-gray-900">
          Daftar Antrian Survey Unit Owner
        </h3>
        <div className="space-y-2.5">
          {surveys.map((s) => (
            <div
              key={s.id}
              className="bg-[#F7F7F8] rounded-2xl p-3.5 border border-gray-200 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-extrabold text-gray-900">
                  {s.namaOwner} — {s.kodeProperty} • {s.nomorUnit}
                </p>
                <p className="text-[11px] text-gray-500">
                  {s.tanggalSurvey} {s.jamSurvey} • PIC: {s.picSurvey}
                </p>
                <p className="text-[11px] text-gray-600 mt-1">{s.catatanStandardisasi}</p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    s.status === "Done"
                      ? "bg-emerald-100 text-emerald-800"
                      : s.status === "Cancelled"
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {s.status}
                </span>
                {s.status === "Pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateStatus(s.id, "Done")}
                      className="px-2.5 py-1 rounded-lg bg-[#65C484] text-[10px] font-bold cursor-pointer"
                    >
                      Selesai
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(s.id, "Cancelled")}
                      className="px-2.5 py-1 rounded-lg bg-[#FF7B7B] text-[10px] font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface OwnerAdmissionViewProps {
  ownerAdmissions: OwnerAdmission[];
  properties: PropertyMaster[];
  onRefresh: () => Promise<void>;
}

export function OwnerAdmissionView({
  ownerAdmissions,
  properties,
  onRefresh,
}: OwnerAdmissionViewProps) {
  const [namaOwner, setNamaOwner] = useState("");
  const [noWhatsapp, setNoWhatsapp] = useState("");
  const [noKtp, setNoKtp] = useState("");
  const [bankName, setBankName] = useState("BCA");
  const [noRekening, setNoRekening] = useState("");
  const [kodeProperty, setKodeProperty] = useState(properties[0]?.code || "PRS");
  const [nomorUnit, setNomorUnit] = useState("");
  const [typeUnit, setTypeUnit] = useState<"Studio" | "1 BR" | "2 BR">("1 BR");
  const [managementFeePct, setManagementFeePct] = useState("10");
  const [feedback, setFeedback] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaOwner.trim() || !nomorUnit.trim()) return;
    const res = await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "owner-admission-create",
        namaOwner,
        noWhatsapp,
        noKtp,
        bankName,
        noRekening,
        kodeProperty,
        nomorUnit,
        typeUnit,
        managementFeePct: Number(managementFeePct || 10),
      }),
    });
    if (res.ok) {
      await onRefresh();
      setNamaOwner("");
      setNomorUnit("");
      setNoRekening("");
      setFeedback(
        "Owner & Unit berhasil didaftarkan! Data rekening & unit otomatis tersinkron ke Finance Settlement dan Master Unit."
      );
    }
  };

  const inputCls =
    "w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold text-gray-800";
  const labelCls = "block text-[11px] font-bold text-gray-800 mb-1";

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-3xl border border-gray-200 p-5 space-y-3"
        >
          <h2 className="text-base font-extrabold text-gray-900 text-center">
            Admission Owner
          </h2>

          <div>
            <label className={labelCls}>Nama Pemilik Unit *</label>
            <input
              type="text"
              required
              value={namaOwner}
              onChange={(e) => setNamaOwner(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>No WhatsApp</label>
              <input
                type="text"
                value={noWhatsapp}
                onChange={(e) => setNoWhatsapp(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>No KTP</label>
              <input
                type="text"
                value={noKtp}
                onChange={(e) => setNoKtp(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>Bank (Untuk Transfer Final)</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>No. Rekening *</label>
              <input
                type="text"
                required
                value={noRekening}
                onChange={(e) => setNoRekening(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Property</label>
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
              <label className={labelCls}>No. Unit *</label>
              <input
                type="text"
                required
                value={nomorUnit}
                onChange={(e) => setNomorUnit(e.target.value)}
                placeholder="1/B02/01"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tipe</label>
              <select
                value={typeUnit}
                onChange={(e) => setTypeUnit(e.target.value as "Studio" | "1 BR" | "2 BR")}
                className={inputCls}
              >
                <option value="Studio">Studio</option>
                <option value="1 BR">1 BR</option>
                <option value="2 BR">2 BR</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Management Fee FHL (%)</label>
            <input
              type="number"
              value={managementFeePct}
              onChange={(e) => setManagementFeePct(e.target.value)}
              className={inputCls}
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
          >
            Simpan Admission Owner
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-gray-900">
            Daftar Owner & Unit Terdaftar
          </h3>
          <div className="space-y-2.5">
            {ownerAdmissions.map((o) => (
              <div
                key={o.id}
                className="bg-[#F7F7F8] rounded-2xl p-3.5 border border-gray-200 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-extrabold text-gray-900">{o.namaOwner}</p>
                  <p className="text-[11px] text-gray-600">
                    Unit: <strong>{o.kodeProperty} • {o.nomorUnit}</strong> ({o.typeUnit}) • Fee:{" "}
                    {o.managementFeePct}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-800">{o.bankName}</p>
                  <p className="text-[11px] text-gray-500">{o.noRekening}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
