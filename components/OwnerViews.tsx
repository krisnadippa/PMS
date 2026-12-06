"use client";
import React, { useMemo, useState } from "react";
import {
  OwnerAdmission,
  OwnerSurvey,
  PicMaster,
  PropertyMaster,
} from "@/lib/types";
import { SplitDateInput, SplitTimeInput } from "./SplitDateInput";
import { ImageLightbox } from "./ImageLightbox";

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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [namaOwner, setNamaOwner] = useState("");
  const [noWhatsapp, setNoWhatsapp] = useState("");
  const [kodeProperty, setKodeProperty] = useState(properties[0]?.code || "PRS");
  const [nomorUnit, setNomorUnit] = useState("");
  const [tanggalSurvey, setTanggalSurvey] = useState("");
  const [jamSurvey, setJamSurvey] = useState("");
  const [picSurvey, setPicSurvey] = useState(pics[0]?.code || "MAP");
  const [catatanStandardisasi, setCatatanStandardisasi] = useState("");
  const [photos, setPhotos] = useState<(string | null)[]>([null, null, null, null]);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const pendingList = useMemo(() => {
    return surveys
      .filter((s) => s.status === "Pending" || s.status === "Cancelled")
      .sort((a, b) =>
        `${a.tanggalSurvey}T${a.jamSurvey}`.localeCompare(`${b.tanggalSurvey}T${b.jamSurvey}`)
      );
  }, [surveys]);

  const resetForm = () => {
    setSelectedId(null);
    setNamaOwner("");
    setNoWhatsapp("");
    setKodeProperty(properties[0]?.code || "PRS");
    setNomorUnit("");
    setTanggalSurvey("");
    setJamSurvey("");
    setPicSurvey(pics[0]?.code || "MAP");
    setCatatanStandardisasi("");
    setPhotos([null, null, null, null]);
  };

  const handleSelectEdit = (s: OwnerSurvey) => {
    setSelectedId(s.id);
    setNamaOwner(s.namaOwner);
    setNoWhatsapp(s.noWhatsapp);
    setKodeProperty(s.kodeProperty);
    setNomorUnit(s.nomorUnit);
    setTanggalSurvey(s.tanggalSurvey);
    setJamSurvey(s.jamSurvey);
    setPicSurvey(s.picSurvey);
    setCatatanStandardisasi(s.catatanStandardisasi);
    setPhotos(s.photos || [null, null, null, null]);
  };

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
    resetForm();
    await onRefresh();
  };

  const handleUpdateSurvey = async () => {
    if (!selectedId) return;
    await fetch("/api/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "owner-survey-update",
        id: selectedId,
        data: {
          namaOwner,
          noWhatsapp,
          kodeProperty,
          nomorUnit,
          tanggalSurvey,
          jamSurvey,
          picSurvey,
          catatanStandardisasi,
        },
      }),
    });
    resetForm();
    await onRefresh();
  };

  const updateStatus = async (id: string, status: "Done" | "Cancelled") => {
    await fetch("/api/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "owner-survey-status",
        id,
        status,
        photos: status === "Done" ? photos : undefined,
      }),
    });
    resetForm();
    await onRefresh();
  };

  const handlePhotoUpload = (slotIdx: number, file: File | undefined) => {
    if (!file || file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPhotos((prev) => prev.map((p, i) => (i === slotIdx ? (reader.result as string) : p)));
    };
    reader.readAsDataURL(file);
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
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-gray-900 text-center flex-1">
            {selectedId ? "Survey Unit Owner" : "Request Survey Owner"}
          </h2>
          {selectedId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-[11px] font-semibold text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              + Baru
            </button>
          )}
        </div>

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
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={noWhatsapp}
              onChange={(e) => setNoWhatsapp(e.target.value)}
              placeholder="08xxx"
              className={inputCls}
            />
            <a
              href={`https://wa.me/${noWhatsapp.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-lg bg-[#25D366] text-white flex items-center justify-center shrink-0"
              title="Chat WhatsApp"
            >
              WA
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>Kode Property *</label>
            <input
              type="text"
              required
              placeholder="Contoh: PRS / Apartemen Baru"
              value={kodeProperty}
              onChange={(e) => setKodeProperty(e.target.value.toUpperCase())}
              className={inputCls}
            />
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
            maxLength={300}
            value={catatanStandardisasi}
            onChange={(e) => setCatatanStandardisasi(e.target.value)}
            placeholder="Kebutuhan standardisasi sebelum dipasarkan..."
            className="w-full p-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
          />
        </div>

        <div className="pt-2 flex items-center gap-3">
          {!selectedId ? (
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
            >
              Submit Jadwal Survey
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleUpdateSurvey}
                className="flex-1 py-2 rounded-xl bg-[#FFD66B] hover:bg-[#F5B014] border border-[#E0A100] text-xs font-bold text-gray-900 cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => updateStatus(selectedId, "Cancelled")}
                className="flex-1 py-2 rounded-xl bg-[#FF7B7B] hover:bg-[#F25C5C] border border-[#D94343] text-xs font-bold text-gray-900 cursor-pointer"
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </form>

      {/* RIGHT COLUMN: Daftar Antrian OR Done Survey Unit Owner */}
      <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-5 space-y-3">
        {!selectedId ? (
          <>
            <h3 className="text-base font-extrabold text-gray-900 text-center">
              Daftar Antrian Survey Owner
            </h3>
            <div className="space-y-3">
              {pendingList.length === 0 ? (
                <p className="text-center text-xs text-gray-400 py-10">
                  Belum ada antrian Survey Owner.
                </p>
              ) : (
                pendingList.map((s, idx) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-3 bg-[#F2F2F2] rounded-xl p-3 border border-gray-200"
                  >
                    <div className="w-8 h-8 rounded-md bg-[#E1EBF6] text-[#2F5B88] font-bold text-sm flex items-center justify-center shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex-1 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                      <div>
                        <p className="text-[10px] text-gray-500">Owner</p>
                        <p className="font-bold text-gray-900 truncate">{s.namaOwner}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">Property</p>
                        <p className="font-bold text-gray-900">
                          {s.kodeProperty} {s.nomorUnit}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">Tgl. Survey</p>
                        <p className="font-bold text-gray-900">{s.tanggalSurvey}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">Jam</p>
                        <p className="font-bold text-gray-900">{s.jamSurvey}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">PIC</p>
                        <p className="font-bold text-gray-900">{s.picSurvey}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectEdit(s)}
                      className="px-4 py-1.5 rounded-full bg-[#FFD66B] hover:bg-[#F5B014] border border-[#E0A100] text-xs font-bold text-gray-900 cursor-pointer shrink-0"
                    >
                      Edit
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          <>
            <h3 className="text-base font-extrabold text-gray-900 text-center">
              Done Survey Unit Owner
            </h3>
            <div className="bg-[#F2F2F2] rounded-2xl p-4 border border-gray-200 space-y-3">
              <div className="flex justify-between text-xs font-bold text-gray-800">
                <span>
                  Owner: {namaOwner} ({kodeProperty} • {nomorUnit})
                </span>
                <span>
                  {tanggalSurvey} {jamSurvey} • PIC {picSurvey}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {photos.map((photo, pIdx) =>
                  photo ? (
                    <div
                      key={pIdx}
                      onClick={() => setLightboxSrc(photo)}
                      className="h-24 rounded-xl overflow-hidden border border-gray-300 cursor-pointer bg-white"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo} alt="Survey" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <label
                      key={pIdx}
                      className="h-24 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#F5B014] bg-gray-100 flex flex-col items-center justify-center cursor-pointer text-center"
                    >
                      <span className="text-[11px] font-bold text-gray-500">Upload</span>
                      <span className="text-[10px] text-gray-400">Max 2 MB</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePhotoUpload(pIdx, e.target.files?.[0])}
                      />
                    </label>
                  )
                )}
              </div>
              <p className="text-center text-[10px] italic text-gray-500">Click To Enlarge</p>
            </div>
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={!photos.some(Boolean)}
                onClick={() => updateStatus(selectedId, "Done")}
                className={`px-12 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  photos.some(Boolean)
                    ? "bg-[#65C484] hover:bg-[#52B572] text-gray-900 border-[#4A9F65]"
                    : "bg-gray-200 text-gray-500 border-gray-300 cursor-not-allowed"
                }`}
              >
                Submit
              </button>
            </div>
          </>
        )}
      </div>

      <ImageLightbox
        src={lightboxSrc}
        title="Dokumentasi Survey Unit Owner"
        onClose={() => setLightboxSrc(null)}
      />
    </div>
  );
}

interface OwnerAdmissionViewProps {
  ownerAdmissions: OwnerAdmission[];
  properties: PropertyMaster[];
  surveys?: OwnerSurvey[];
  onRefresh: () => Promise<void>;
}

export function OwnerAdmissionView({
  ownerAdmissions,
  properties,
  surveys = [],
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
          {surveys.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => {
                const sv = surveys.find((s) => s.id === e.target.value);
                if (!sv) return;
                setNamaOwner(sv.namaOwner || "");
                setNoWhatsapp(sv.noWhatsapp || "");
                setKodeProperty(sv.kodeProperty || properties[0]?.code || "PRS");
                setNomorUnit(sv.nomorUnit || "");
                setFeedback(`Data dari Survey Owner "${sv.namaOwner}" (${sv.kodeProperty} - ${sv.nomorUnit}) dimuat.`);
                e.target.value = "";
              }}
              className="w-full h-9 px-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 cursor-pointer"
            >
              <option value="">Ambil dari Survey Unit Owner...</option>
              {surveys.map((sv) => (
                <option key={sv.id} value={sv.id}>
                  {sv.namaOwner} ({sv.kodeProperty} - {sv.nomorUnit} | {sv.tanggalSurvey})
                </option>
              ))}
            </select>
          )}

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
