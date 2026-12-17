"use client";
import React, { useMemo, useState } from "react";
import {
  OwnerAdmission,
  OwnerSurvey,
  PicMaster,
  PropertyMaster,
} from "@/lib/types";
import { SplitDateInput, SplitTimeInput } from "./SplitDateInput";
import { compressAndUploadImage, uploadAnyFile } from "@/lib/image-upload";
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
      .filter((s) => s.status === "Pending")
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
          photos,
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

  const handlePhotoUpload = async (slotIdx: number, file: File | undefined) => {
    if (!file || file.size > 10 * 1024 * 1024) return;
    try {
      const url = await compressAndUploadImage(file, "familienhaus/owner-survey");
      setPhotos((prev) => prev.map((p, i) => (i === slotIdx ? url : p)));
    } catch {
      // ignore upload error
    }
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
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectEdit(s)}
                        className="px-3.5 py-1.5 rounded-full bg-[#FFD66B] hover:bg-[#F5B014] border border-[#E0A100] text-xs font-bold text-gray-900 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Yakin batal/cancel jadwal survey ${s.namaOwner} (${s.kodeProperty} ${s.nomorUnit})?`)) {
                            updateStatus(s.id, "Cancelled");
                          }
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#FF7B7B] hover:bg-[#F25C5C] border border-[#D94343] text-xs font-bold text-gray-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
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
                      className="relative h-24 rounded-xl overflow-hidden border border-gray-300 cursor-pointer bg-white group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo} alt="Survey" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        title="Hapus Foto"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPhotos((prev) => prev.map((p, i) => (i === pIdx ? null : p)));
                        }}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold flex items-center justify-center shadow cursor-pointer"
                      >
                        ×
                      </button>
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
  const [email, setEmail] = useState("");
  const [noKtp, setNoKtp] = useState("");
  const [bankName, setBankName] = useState("BCA");
  const [noRekening, setNoRekening] = useState("");
  const [namaPemilikRekening, setNamaPemilikRekening] = useState("");
  const [kodeProperty, setKodeProperty] = useState(properties[0]?.code || "PRS");
  const [nomorUnit, setNomorUnit] = useState("");
  const [typeUnit, setTypeUnit] = useState<"Studio" | "1 BR" | "2 BR">("1 BR");
  const [kondisi, setKondisi] = useState<"Furnished" | "Unfurnished" | "Semi Furnished">("Furnished");
  const [luas, setLuas] = useState("");
  const [ipl, setIpl] = useState("");
  const [jenisKerjasama, setJenisKerjasama] = useState("Bagi Hasil");
  const [managementFeePct, setManagementFeePct] = useState("20");
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalSelesai, setTanggalSelesai] = useState("");
  const [ktpPhoto, setKtpPhoto] = useState<string | null>(null);
  const [pksFile, setPksFile] = useState<string | null>(null);
  const [pksFileName, setPksFileName] = useState("");
  const [unitPhotos, setUnitPhotos] = useState<(string | null)[]>([null, null, null]);
  const [savingOwner, setSavingOwner] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleDownloadPks = () => {
    const win = window.open("", "_blank", "width=820,height=920");
    if (!win) return;
    win.document.open();
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>PKS Owner - ${namaOwner || "Owner"}</title>
      <style>
        @page { size: A4; margin: 18mm; }
        body { font-family: Arial, sans-serif; font-size: 10.5pt; color: #111; line-height: 1.5; }
        .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #111; padding-bottom: 10px; margin-bottom: 16px; }
        .hdr img { width: 54px; height: 54px; border-radius: 50%; object-fit: cover; }
        h2 { text-align: center; font-size: 13pt; margin: 12px 0; text-decoration: underline; }
        table { width: 100%; border-collapse: collapse; margin: 12px 0; }
        td { padding: 5px 8px; border: 1px solid #ccc; }
        .sigs { display: flex; justify-content: space-between; margin-top: 48px; text-align: center; }
        @media print { .no-print { display: none; } }
      </style></head><body>
      <div class="no-print" style="background:#1e293b;color:#fff;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <span>Preview Perjanjian Kerja Sama (PKS) Owner</span>
        <button onclick="window.print()" style="background:#F5B014;border:none;padding:6px 14px;border-radius:6px;font-weight:bold;cursor:pointer;">Cetak / Simpan PDF</button>
      </div>
      <div class="hdr">
        <div>
          <div style="font-size:13pt;font-weight:bold;">FAMILIEN HAUS LIVING</div>
          <div style="font-size:9pt;color:#555;">Property Management &amp; Living Services</div>
        </div>
        <img src="/logo-familien.jpg" alt="Logo" />
      </div>
      <h2>PERJANJIAN KERJA SAMA (PKS) PENGELOLAAN UNIT</h2>
      <p>Pada hari ini, dibuat Perjanjian Kerja Sama pengelolaan unit antara <strong>Familien Haus Living</strong> dengan Pemilik Unit:</p>
      <table>
        <tr><td width="35%"><strong>Nama Pemilik (PPJB)</strong></td><td>${namaOwner || "-"}</td></tr>
        <tr><td><strong>No. KTP / Identitas</strong></td><td>${noKtp || "-"}</td></tr>
        <tr><td><strong>Email Owner</strong></td><td>${email || "-"}</td></tr>
        <tr><td><strong>No. WhatsApp</strong></td><td>${noWhatsapp || "-"}</td></tr>
        <tr><td><strong>Properti / Unit</strong></td><td>${kodeProperty} - ${nomorUnit || "-"} (${typeUnit})</td></tr>
        <tr><td><strong>Luas & Kondisi Unit</strong></td><td>${luas || "-"} (${kondisi})</td></tr>
        <tr><td><strong>Nilai IPL Bulanan</strong></td><td>${ipl ? `Rp ${Number(ipl.replace(/\\D/g, "")).toLocaleString("id-ID")}` : "-"}</td></tr>
        <tr><td><strong>Periode Kerjasama</strong></td><td>${tanggalMulai || "-"} s/d ${tanggalSelesai || "-"}</td></tr>
        <tr><td><strong>Jenis Kerjasama & Fee</strong></td><td>${jenisKerjasama || "Bagi Hasil"} ${managementFeePct || 20}% dari Pendapatan Sewa Bruto</td></tr>
        <tr><td><strong>Rekening Transfer</strong></td><td>${bankName} - ${noRekening || "-"} (a.n. ${namaPemilikRekening || namaOwner || "-"})</td></tr>
      </table>
      <p>Pemilik Unit menyerahkan pengelolaan sewa dan perawatan unit tersebut kepada Familien Haus Living sesuai ketentuan pembagian hasil (DSP) dan potongan biaya operasional yang disepakati.</p>
      <div class="sigs">
        <div><p>Pihak Pertama (Pengelola)</p><br/><br/><br/><p><strong>Familien Haus Living</strong></p></div>
        <div><p>Pihak Kedua (Pemilik Unit)</p><br/><br/><br/><p><strong>${namaOwner || "Pemilik Unit"}</strong></p></div>
      </div>
      </body></html>`);
    win.document.close();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaOwner.trim() || !nomorUnit.trim() || savingOwner) return;
    setSavingOwner(true);
    try {
    const res = await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "owner-admission-create",
        namaOwner,
        noWhatsapp,
        email,
        noKtp,
        bankName,
        noRekening,
        namaPemilikRekening: namaPemilikRekening || namaOwner,
        kodeProperty,
        nomorUnit,
        typeUnit,
        kondisi,
        luas,
        ipl: Number(String(ipl).replace(/\D/g, "")) || 0,
        jenisKerjasama: `${jenisKerjasama} ${managementFeePct || 20}%`,
        managementFeePct: Number(managementFeePct || 20),
        tanggalMulai,
        tanggalSelesai,
        ktpPhoto,
        pksFile,
        pksFileName,
        unitPhotos,
      }),
    });
    if (res.ok) {
      await onRefresh();
      setNamaOwner("");
      setEmail("");
      setNomorUnit("");
      setNoRekening("");
      setNamaPemilikRekening("");
      setLuas("");
      setIpl("");
      setTanggalMulai("");
      setTanggalSelesai("");
      setKtpPhoto(null);
      setPksFile(null);
      setPksFileName("");
      setUnitPhotos([null, null, null]);
      setFeedback(
        "Owner & Unit berhasil didaftarkan! Data otomatis tersimpan ke Database Unit dan Finance Settlement."
      );
    }
    } finally {
      setSavingOwner(false);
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
              <label className={labelCls}>Email Owner</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@email.com"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Nama Pemilik Rekening</label>
              <input
                type="text"
                value={namaPemilikRekening}
                onChange={(e) => setNamaPemilikRekening(e.target.value)}
                placeholder="Jika sama dengan Nama Owner, kosongkan"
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

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Kondisi Unit</label>
              <select
                value={kondisi}
                onChange={(e) =>
                  setKondisi(e.target.value as "Furnished" | "Unfurnished" | "Semi Furnished")
                }
                className={inputCls}
              >
                <option value="Furnished">Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
                <option value="Semi Furnished">Semi Furnished</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Luas Properti</label>
              <input
                type="text"
                value={luas}
                onChange={(e) => setLuas(e.target.value)}
                placeholder="Contoh: 32 m2"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Nilai IPL (Rp)</label>
              <input
                type="text"
                value={ipl}
                onChange={(e) => setIpl(e.target.value)}
                placeholder="377.625"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>Jenis Kerjasama</label>
              <input
                type="text"
                value={jenisKerjasama}
                onChange={(e) => setJenisKerjasama(e.target.value)}
                placeholder="Bagi Hasil"
                className={inputCls}
              />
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
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>Mulai Kerjasama</label>
              <SplitDateInput
                value={tanggalMulai}
                onChange={setTanggalMulai}
              />
            </div>
            <div>
              <label className={labelCls}>Selesai Kerjasama</label>
              <SplitDateInput
                value={tanggalSelesai}
                onChange={setTanggalSelesai}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingOwner}
            className="w-full py-2.5 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer disabled:opacity-60"
          >
            {savingOwner ? "Menyimpan..." : "Simpan Admission Owner"}
          </button>
        </form>

        {/* RIGHT COLUMN: 3-Step Document Flow (Matching Tenant Admission) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-5 space-y-5">
          {/* Step 1: Upload KTP Owner */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#E1EBF6] text-[#2F5B88] font-bold text-xs flex items-center justify-center">
                1
              </span>
              <h3 className="text-sm font-extrabold text-gray-900">Upload KTP Owner</h3>
            </div>
            {ktpPhoto ? (
              <div className="relative h-32 w-full sm:w-64 rounded-2xl overflow-hidden border border-gray-200 bg-gray-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ktpPhoto} alt="KTP Owner" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setKtpPhoto(null)}
                  className="absolute top-2 right-2 px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            ) : (
              <label className="w-full sm:w-64 h-28 rounded-2xl border-2 border-dashed border-gray-300 hover:border-[#F5B014] bg-[#F7F7F8] flex flex-col items-center justify-center cursor-pointer text-center">
                <span className="text-xs font-bold text-gray-600">Upload Foto KTP Owner</span>
                <span className="text-[10px] text-gray-400">Otomatis dikompresi ke Cloudinary</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const url = await compressAndUploadImage(file, "familienhaus/owner-ktp");
                      setKtpPhoto(url);
                    } catch {
                      setFeedback("Gagal upload foto KTP.");
                    }
                  }}
                />
              </label>
            )}
          </div>

          {/* Step 2: Download Document Kontrak (PKS) */}
          <div className="pt-3 border-t border-gray-100 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#E1EBF6] text-[#2F5B88] font-bold text-xs flex items-center justify-center">
                2
              </span>
              <h3 className="text-sm font-extrabold text-gray-900">
                Download Document Kontrak (Perjanjian Kerja Sama / PKS)
              </h3>
            </div>
            <button
              type="button"
              onClick={handleDownloadPks}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#F2F2F2] hover:bg-gray-200 border border-gray-300 text-xs font-extrabold text-gray-900 cursor-pointer flex items-center gap-2"
            >
              <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-extrabold">
                PDF
              </span>
              Download / Cetak Kontrak PKS Owner
            </button>
          </div>

          {/* Step 3: Upload PKS & Dokumentasi Awal / Kondisi Unit */}
          <div className="pt-3 border-t border-gray-100 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#E1EBF6] text-[#2F5B88] font-bold text-xs flex items-center justify-center">
                3
              </span>
              <h3 className="text-sm font-extrabold text-gray-900">
                Upload PKS &amp; Dokumentasi Awal / Kondisi Unit
              </h3>
            </div>

            <div className="bg-[#F7F7F8] rounded-2xl p-3.5 border border-gray-200 space-y-2">
              <p className="text-xs font-bold text-gray-800">Upload PKS Signed (PDF / Foto)</p>
              <label className="w-full h-20 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#F5B014] bg-white flex flex-col items-center justify-center cursor-pointer px-3">
                <span className="text-xs font-bold text-gray-700 truncate max-w-full">
                  {pksFileName ? `✓ ${pksFileName}` : "Upload File PKS"}
                </span>
                <span className="text-[10px] text-gray-400">Max 10 MB</span>
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const url = await uploadAnyFile(file, "familienhaus/owner-pks");
                      setPksFile(url);
                      setPksFileName(file.name);
                    } catch {
                      setFeedback("Gagal upload file PKS ke Cloudinary.");
                    }
                  }}
                />
              </label>
              {pksFile && (
                <div className="flex gap-2">
                  <a
                    href={pksFile}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1 rounded-lg bg-white border border-gray-300 text-[11px] font-bold text-gray-800"
                  >
                    View PKS
                  </a>
                  <a
                    href={pksFile}
                    download={pksFileName || "PKS-Owner"}
                    className="px-3 py-1 rounded-lg bg-[#65C484] text-[11px] font-bold text-gray-900"
                  >
                    Download PKS
                  </a>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-gray-800">
                Dokumentasi Awal / Kondisi Unit (3 Foto)
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {unitPhotos.map((src, idx) =>
                  src ? (
                    <div
                      key={idx}
                      className="relative h-24 rounded-xl overflow-hidden border border-gray-200 bg-gray-50"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`Unit ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setUnitPhotos((prev) => prev.map((p, i) => (i === idx ? null : p)))
                        }
                        className="absolute top-1 right-1 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <label
                      key={idx}
                      className="h-24 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#F5B014] bg-[#F7F7F8] flex flex-col items-center justify-center cursor-pointer text-center"
                    >
                      <span className="text-[11px] font-bold text-gray-600">Upload Foto</span>
                      <span className="text-[10px] text-gray-400">Unit #{idx + 1}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await compressAndUploadImage(file, "familienhaus/owner-unit");
                          setUnitPhotos((prev) => prev.map((p, i) => (i === idx ? url : p)));
                        }}
                      />
                    </label>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
