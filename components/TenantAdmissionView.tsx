"use client";
import React, { useState } from "react";
import { PropertyMaster, ShowUnitRequest, TenantAdmission, UnitMaster } from "@/lib/types";
import { SplitDateInput } from "./SplitDateInput";
import { ImageLightbox } from "./ImageLightbox";
import {
  openOfficialContractPrint,
  openOfficialOccupancyPrint,
} from "@/lib/official-documents";
import { PopupState } from "./PopupFeedback";
import { formatDotNumber } from "@/lib/currency";
import { compressAndUploadImage, uploadAnyFile } from "@/lib/image-upload";

interface TenantAdmissionViewProps {
  admissions: TenantAdmission[];
  properties: PropertyMaster[];
  units: UnitMaster[];
  showUnits?: ShowUnitRequest[];
  onRefresh: () => Promise<void>;
  onNotify: (p: Omit<PopupState, "open">) => void;
  onSuccessRedirect?: () => void;
}

export function TenantAdmissionView({
  admissions,
  properties,
  units,
  showUnits = [],
  onRefresh,
  onNotify,
  onSuccessRedirect,
}: TenantAdmissionViewProps) {
  const initial = undefined as TenantAdmission | undefined;
  const [activeId, setActiveId] = useState<string>("");
  const [isEditing, setIsEditing] = useState(true);

  const [nama, setNama] = useState(initial?.nama || "");
  const [noWhatsapp, setNoWhatsapp] = useState(initial?.noWhatsapp || "");
  const [email, setEmail] = useState(initial?.email || "");
  const [tanpaTermin2, setTanpaTermin2] = useState(false);
  const [idType, setIdType] = useState<"KTP" | "Passport">(initial?.idType || "KTP");
  const [noId, setNoId] = useState(initial?.noId || "");
  const [alamat, setAlamat] = useState(initial?.alamat || "");
  const [tanggalShowUnit, setTanggalShowUnit] = useState(initial?.tanggalShowUnit || "");
  const [tanggalCheckIn, setTanggalCheckIn] = useState(initial?.tanggalCheckIn || "");
  const [referral, setReferral] = useState(initial?.referral || "");
  const [namaReferral, setNamaReferral] = useState(initial?.namaReferral || "");
  const [kodePic, setKodePic] = useState(initial?.kodePic || "");
  const [kodeProperty, setKodeProperty] = useState(initial?.kodeProperty || "PRS");
  const [nomorProperty, setNomorProperty] = useState(initial?.nomorProperty || "");
  const [tanggalMulaiKontrak, setTanggalMulaiKontrak] = useState(initial?.tanggalMulaiKontrak || "");
  const [tanggalSelesaiKontrak, setTanggalSelesaiKontrak] = useState(initial?.tanggalSelesaiKontrak || "");
  const [masaSewa, setMasaSewa] = useState(initial?.masaSewa || "3");
  const [periodePembayaran, setPeriodePembayaran] = useState(initial?.periodePembayaran || "1");
  const [hargaSewa, setHargaSewa] = useState(initial?.hargaSewa || "");
  const [depositSewa, setDepositSewa] = useState(initial?.depositSewa || "");
  const [tanggalDeposit, setTanggalDeposit] = useState(initial?.tanggalDeposit || "");
  const [depositSewaTermin2, setDepositSewaTermin2] = useState(initial?.depositSewaTermin2 || "");
  const [tanggalDepositTermin2, setTanggalDepositTermin2] = useState(initial?.tanggalDepositTermin2 || "");

  // Documents
  const [ktpPhoto, setKtpPhoto] = useState<string | null>(initial?.ktpPhoto || null);
  const [handoverPhotos, setHandoverPhotos] = useState<(string | null)[]>(
    initial?.handoverPhotos || [null, null, null]
  );
  const [contractNumber, setContractNumber] = useState(initial?.contractNumber || "");
  const [signedContractFile, setSignedContractFile] = useState<string | null>(
    initial?.signedContractFile || null
  );
  const [signedContractName, setSignedContractName] = useState<string | null>(
    initial?.signedContractName || null
  );

  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [viewDocModal, setViewDocModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadRecord = (rec: TenantAdmission) => {
    setActiveId(rec.id);
    setNama(rec.nama);
    setNoWhatsapp(rec.noWhatsapp);
    setEmail(rec.email || "");
    setTanpaTermin2(!rec.depositSewaTermin2);
    setIdType(rec.idType);
    setNoId(rec.noId);
    setAlamat(rec.alamat);
    setTanggalShowUnit(rec.tanggalShowUnit || "");
    setTanggalCheckIn(rec.tanggalCheckIn);
    setReferral(rec.referral || "");
    setNamaReferral(rec.namaReferral || "");
    setKodePic(rec.kodePic || "");
    setKodeProperty(rec.kodeProperty);
    setNomorProperty(rec.nomorProperty);
    setTanggalMulaiKontrak(rec.tanggalMulaiKontrak);
    setTanggalSelesaiKontrak(rec.tanggalSelesaiKontrak);
    setMasaSewa(rec.masaSewa);
    setPeriodePembayaran(rec.periodePembayaran);
    setHargaSewa(rec.hargaSewa);
    setDepositSewa(rec.depositSewa);
    setTanggalDeposit(rec.tanggalDeposit);
    setDepositSewaTermin2(rec.depositSewaTermin2);
    setTanggalDepositTermin2(rec.tanggalDepositTermin2);
    setKtpPhoto(rec.ktpPhoto || null);
    setHandoverPhotos(rec.handoverPhotos || [null, null, null]);
    setContractNumber(rec.contractNumber || "");
    setSignedContractFile(rec.signedContractFile || null);
    setSignedContractName(rec.signedContractName || null);
  };

  const handleNewAdmission = () => {
    setActiveId("");
    setIsEditing(true);
    setNama("");
    setNoWhatsapp("");
    setEmail("");
    setTanpaTermin2(false);
    setIdType("KTP");
    setNoId("");
    setAlamat("");
    setTanggalShowUnit("");
    setTanggalCheckIn("");
    setReferral("Agen");
    setNamaReferral("");
    setKodePic("");
    setKodeProperty("PRS");
    setNomorProperty("");
    setTanggalMulaiKontrak("");
    setTanggalSelesaiKontrak("");
    setMasaSewa("3");
    setPeriodePembayaran("1");
    setHargaSewa("");
    setDepositSewa("");
    setTanggalDeposit("");
    setDepositSewaTermin2("");
    setTanggalDepositTermin2("");
    setKtpPhoto(null);
    setHandoverPhotos([null, null, null]);
    setContractNumber("");
    setSignedContractFile(null);
    setSignedContractName(null);
  };

  const readFileMax2Mb = async (file: File | undefined, cb: (dataUrl: string, name: string) => void) => {
    if (!file) return;
    if (file.type.startsWith("image/")) {
      if (file.size > 10 * 1024 * 1024) {
        onNotify({ type: "error", title: "File Terlalu Besar", message: "Ukuran gambar maksimal 10 MB." });
        return;
      }
      try {
        const url = await compressAndUploadImage(file, "familienhaus/tenant-admission");
        cb(url, file.name);
      } catch {
        onNotify({ type: "error", title: "Gagal Upload", message: "Gagal mengunggah foto ke Cloudinary." });
      }
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      onNotify({ type: "error", title: "File Terlalu Besar", message: "Ukuran file maksimal 10 MB." });
      return;
    }
    try {
      const url = await uploadAnyFile(file, "familienhaus/tenant-admission");
      cb(url, file.name);
    } catch {
      onNotify({ type: "error", title: "Gagal Upload", message: "Gagal mengunggah file ke Cloudinary." });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeId || undefined,
          nama,
          noWhatsapp,
          email,
          idType,
          noId,
          alamat,
          tanggalShowUnit,
          tanggalCheckIn,
          referral,
          namaReferral,
          kodePic,
          kodeProperty,
          nomorProperty,
          tanggalMulaiKontrak,
          tanggalSelesaiKontrak,
          masaSewa,
          periodePembayaran,
          hargaSewa,
          depositSewa,
          tanggalDeposit,
          depositSewaTermin2,
          tanggalDepositTermin2,
          ktpPhoto,
          handoverPhotos,
          contractNumber,
          signedContractFile,
          signedContractName,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ type: "error", title: "Gagal Menyimpan", message: json.error || "Gagal menyimpan admission." });
      } else {
        setActiveId(json.admission.id);
        await onRefresh();
        onNotify({
          type: "success",
          title: "Berhasil Disimpan",
          message: "Data Tenant Admission & dokumen berhasil disimpan.",
        });
        onSuccessRedirect?.();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadContract = () => {
    const propName =
      properties.find((p) => p.code === kodeProperty)?.name || "Apartemen Pancoran Riverside";
    openOfficialContractPrint({
      contractNumber,
      nama,
      idType,
      noId,
      alamat,
      namaApartemen: propName,
      nomorProperty,
      tanggalMulai: tanggalMulaiKontrak,
      tanggalSelesai: tanggalSelesaiKontrak,
      masaSewa,
      periodePembayaran,
      hargaSewa,
      depositSewa,
      tanggalDeposit,
      depositSewaTermin2,
      tanggalDepositTermin2,
      tanggalCheckIn,
    });
  };

  const handleDownloadOccupancyPermit = () => {
    const propName =
      properties.find((p) => p.code === kodeProperty)?.name || "Apartemen Pancoran Riverside";
    openOfficialOccupancyPrint({
      contractNumber,
      nama,
      idType,
      noId,
      alamat,
      namaApartemen: propName,
      nomorProperty,
      tanggalMulai: tanggalMulaiKontrak,
      tanggalSelesai: tanggalSelesaiKontrak,
      masaSewa,
      periodePembayaran,
      hargaSewa,
      depositSewa,
      tanggalDeposit,
      depositSewaTermin2,
      tanggalDepositTermin2,
      tanggalCheckIn,
    });
  };

  const handleDownloadSignedContract = () => {
    if (!signedContractFile) {
      onNotify({
        type: "warning",
        title: "Dokumen Belum Ada",
        message: "Belum ada file Contract Signed & Duty Stamped yang diupload pada Step 3.",
      });
      return;
    }
    const a = document.createElement("a");
    a.href = signedContractFile;
    a.download = signedContractName || `Signed-Contract-${nama || "Tenant"}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const propertyUnits = units.filter((u) => !kodeProperty || u.propertyCode === kodeProperty);

  const inputCls =
    "w-full h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F5B014]";
  const labelCls = "block text-[11px] font-bold text-gray-800 mb-1";

  return (
    <div className="space-y-4">
      {/* Record selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-2.5 rounded-2xl border border-gray-200">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-600">Data Tenant:</span>
          <select
            value={activeId}
            onChange={(e) => {
              if (!e.target.value) {
                handleNewAdmission();
                return;
              }
              const found = admissions.find((a) => a.id === e.target.value);
              if (found) loadRecord(found);
            }}
            className="h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold text-gray-800"
          >
            <option value="">-- Pilih Data Tenant --</option>
            {admissions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nama} ({a.kodeProperty} - {a.nomorProperty})
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showUnits.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => {
                const su = showUnits.find((s) => s.id === e.target.value);
                if (!su) return;
                handleNewAdmission();
                setNama(su.nama || "");
                setNoWhatsapp(su.noWhatsapp || "");
                setKodeProperty(su.kodeProperty || "PRS");
                setNomorProperty(su.doneUnits?.[0]?.unitNumber || "");
                setTanggalShowUnit(su.tanggalShowUnit || "");
                setTanggalCheckIn(su.rencanaCheckIn || "");
                setReferral(su.referral || "");
                setNamaReferral(su.namaReferral || "");
                setKodePic(su.kodePic || "");
                onNotify({
                  type: "success",
                  title: "Data Show Unit Diambil",
                  message: `Data calon penghuni "${su.nama}" (${su.kodeProperty}) siap dilengkapi.`,
                });
                e.target.value = "";
              }}
              className="h-8 px-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 cursor-pointer"
            >
              <option value="">Ambil dari Show Unit...</option>
              {showUnits.map((su) => (
                <option key={su.id} value={su.id}>
                  {su.nama} ({su.kodeProperty} | {su.tanggalShowUnit})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleNewAdmission}
            className="px-3.5 py-1.5 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] text-xs font-bold text-gray-900 cursor-pointer"
          >
            + Admission Baru
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Admission Tenant Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white rounded-3xl border border-gray-200 shadow-xs p-5 space-y-2.5"
        >
          <h2 className="text-base font-extrabold text-gray-900 text-center mb-1">
            Admission Tenant
          </h2>

          <div>
            <label className={labelCls}>
              Nama <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              disabled={!isEditing}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Email Tenant</label>
            <input
              type="email"
              placeholder="tenant@email.com"
              disabled={!isEditing}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>
                No WhatsApp <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={!isEditing}
                value={noWhatsapp}
                onChange={(e) => setNoWhatsapp(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-bold text-gray-800">
                  No ID <span className="text-red-500">*</span> :
                </span>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={idType === "KTP"}
                      onChange={() => setIdType("KTP")}
                    />
                    KTP
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={idType === "Passport"}
                      onChange={() => setIdType("Passport")}
                    />
                    Passport
                  </label>
                </div>
              </div>
              <input
                type="text"
                required
                disabled={!isEditing}
                value={noId}
                onChange={(e) => setNoId(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>
              Alamat <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={2}
              required
              disabled={!isEditing}
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              className="w-full p-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F5B014]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Tanggal Show Unit</label>
              <SplitDateInput
                value={tanggalShowUnit}
                onChange={setTanggalShowUnit}
                disabled={!isEditing}
              />
            </div>
            <div>
              <label className={labelCls}>
                Tanggal Check-in <span className="text-red-500">*</span>
              </label>
              <SplitDateInput
                value={tanggalCheckIn}
                onChange={setTanggalCheckIn}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Referral</label>
              <select
                disabled={!isEditing}
                value={referral}
                onChange={(e) => setReferral(e.target.value)}
                className={inputCls}
              >
                <option value="Agen">Agen</option>
                <option value="Security">Security</option>
                <option value="Juru Parkir">Juru Parkir</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Nama Referral</label>
              <input
                type="text"
                disabled={!isEditing}
                value={namaReferral}
                onChange={(e) => setNamaReferral(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Kode PIC Show Unit</label>
              <input
                type="text"
                disabled={!isEditing}
                value={kodePic}
                onChange={(e) => setKodePic(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>
                Kode Property <span className="text-red-500">*</span>
              </label>
              <select
                disabled={!isEditing}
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
              <label className={labelCls}>
                Nomor Property <span className="text-red-500">*</span>
              </label>
              <select
                disabled={!isEditing}
                value={nomorProperty}
                onChange={(e) => setNomorProperty(e.target.value)}
                className={inputCls}
              >
                <option value="">Pilih Nomor Unit</option>
                {propertyUnits.map((u) => (
                  <option key={u.id} value={u.unitNumber}>
                    {u.unitNumber}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>
                Tanggal Mulai Kontrak <span className="text-red-500">*</span>
              </label>
              <SplitDateInput
                value={tanggalMulaiKontrak}
                onChange={setTanggalMulaiKontrak}
                disabled={!isEditing}
              />
            </div>
            <div>
              <label className={labelCls}>
                Tanggal Selesai Kontrak <span className="text-red-500">*</span>
              </label>
              <SplitDateInput
                value={tanggalSelesaiKontrak}
                onChange={setTanggalSelesaiKontrak}
                disabled={!isEditing}
              />
            </div>
            <div>
              <label className={labelCls}>
                Masa Sewa <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  disabled={!isEditing}
                  value={masaSewa}
                  onChange={(e) => setMasaSewa(e.target.value)}
                  className="w-12 h-8 rounded-md bg-[#F2F2F2] border border-gray-200 text-center text-xs font-bold"
                />
                <span className="text-xs font-bold text-gray-800">Bulan</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>
                Periode Pembayaran <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
                <span>Per</span>
                <select
                  disabled={!isEditing}
                  value={periodePembayaran}
                  onChange={(e) => setPeriodePembayaran(e.target.value)}
                  className="w-14 h-8 rounded-md bg-[#F2F2F2] border border-gray-200 text-center text-xs font-bold"
                >
                  <option value="1">1</option>
                  <option value="3">3</option>
                  <option value="6">6</option>
                  <option value="12">12</option>
                </select>
                <span>Bulan</span>
              </div>
            </div>
            <div>
              <label className={labelCls}>
                Harga Sewa <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-gray-800">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  disabled={!isEditing}
                  value={hargaSewa}
                  onChange={(e) => setHargaSewa(formatDotNumber(e.target.value))}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>
                Deposit Sewa <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-gray-800">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={!isEditing}
                  value={depositSewa}
                  onChange={(e) => setDepositSewa(formatDotNumber(e.target.value))}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>
                Tanggal Deposit <span className="text-red-500">*</span>
              </label>
              <SplitDateInput
                value={tanggalDeposit}
                onChange={setTanggalDeposit}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                disabled={!isEditing}
                checked={tanpaTermin2}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setTanpaTermin2(checked);
                  if (checked) {
                    setDepositSewaTermin2("");
                    setTanggalDepositTermin2("");
                  }
                }}
              />
              Pembayaran Deposit Tanpa Termin ke-2 (Lunas di Awal)
            </label>
          </div>

          {!tanpaTermin2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>
                Deposit Sewa Termin 2
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-gray-800">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={!isEditing}
                  value={depositSewaTermin2}
                  onChange={(e) => setDepositSewaTermin2(formatDotNumber(e.target.value))}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>
                Tanggal Deposit Termin 2
              </label>
              <SplitDateInput
                value={tanggalDepositTermin2}
                onChange={setTanggalDepositTermin2}
                disabled={!isEditing}
              />
            </div>
          </div>
          )}

          <div className="pt-3 flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="flex-1 py-2 rounded-xl bg-[#FFD66B] hover:bg-[#F5B014] border border-[#E0A100] text-xs font-bold text-gray-900 cursor-pointer"
            >
              Edit
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
            >
              {saving ? "Menyimpan..." : "Submit"}
            </button>
          </div>
        </form>

        {/* RIGHT COLUMN: 4-Step Document Workflow */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-gray-200 shadow-xs p-5 space-y-5">
          {/* Step 1: Upload Document */}
          <div>
            <div className="flex items-center justify-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-[#E1EBF6] text-[#2F5B88] font-bold text-xs flex items-center justify-center">
                1
              </span>
              <h3 className="text-sm font-extrabold text-gray-900">Upload Document</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              {/* Upload KTP */}
              <div className="sm:col-span-4 bg-[#F2F2F2] rounded-2xl p-3 border border-gray-200 flex flex-col items-center justify-between">
                <div className="text-center mb-2">
                  <p className="text-[11px] font-semibold text-gray-600">Upload</p>
                  <p className="text-xs font-bold text-gray-900">KTP</p>
                </div>

                {ktpPhoto ? (
                  <div
                    onClick={() => setLightboxSrc(ktpPhoto)}
                    className="w-full h-24 rounded-xl overflow-hidden border border-gray-300 cursor-pointer bg-white"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ktpPhoto} alt="KTP" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <label className="w-full h-24 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#F5B014] bg-gray-100 flex flex-col items-center justify-center cursor-pointer">
                    <span className="text-[11px] font-bold text-gray-500">Upload</span>
                    <span className="text-[10px] text-gray-400">Max 2 MB</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        readFileMax2Mb(e.target.files?.[0], (url) => setKtpPhoto(url))
                      }
                    />
                  </label>
                )}
                <span className="text-[10px] italic text-gray-500 mt-1.5">Click To Enlarge</span>
              </div>

              {/* Upload Kondisi Unit & Serah Terima Kunci / Akses */}
              <div className="sm:col-span-8 bg-[#F2F2F2] rounded-2xl p-3 border border-gray-200 flex flex-col justify-between">
                <div className="text-center mb-2">
                  <p className="text-[11px] font-semibold text-gray-600">Upload</p>
                  <p className="text-xs font-bold text-gray-900">
                    Kondisi Unit & Serah Terima Kunci / Akses
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {handoverPhotos.map((photo, idx) =>
                    photo ? (
                      <div
                        key={idx}
                        onClick={() => setLightboxSrc(photo)}
                        className="h-24 rounded-xl overflow-hidden border border-gray-300 cursor-pointer bg-white"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo}
                          alt={`Handover ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <label
                        key={idx}
                        className="h-24 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#F5B014] bg-gray-100 flex flex-col items-center justify-center cursor-pointer text-center"
                      >
                        <span className="text-[11px] font-bold text-gray-500">Upload</span>
                        <span className="text-[10px] text-gray-400">Max 2 MB</span>
                        <input
                          type="file"
                          accept="image/*,video/*"
                          className="hidden"
                          onChange={(e) =>
                            readFileMax2Mb(e.target.files?.[0], (url) =>
                              setHandoverPhotos((prev) =>
                                prev.map((p, i) => (i === idx ? url : p))
                              )
                            )
                          }
                        />
                      </label>
                    )
                  )}
                </div>
                <span className="text-[10px] italic text-gray-500 mt-1.5 text-center">
                  Click To Enlarge
                </span>
              </div>
            </div>
          </div>

          {/* Step 2: Download Document */}
          <div className="pt-2 border-t border-gray-100">
            <div className="flex items-center justify-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-[#E1EBF6] text-[#2F5B88] font-bold text-xs flex items-center justify-center">
                2
              </span>
              <h3 className="text-sm font-extrabold text-gray-900">Download Document</h3>
            </div>

            <div className="flex items-center justify-center gap-2 mb-4">
              <span className="text-xs font-bold text-gray-800">Contract Number : SPS -</span>
              <input
                type="text"
                value={contractNumber}
                onChange={(e) => setContractNumber(e.target.value)}
                placeholder="001/FHL/VII/2026"
                className="w-44 h-8 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold text-gray-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={handleDownloadContract}
                className="bg-[#F2F2F2] hover:bg-gray-200/80 rounded-2xl p-3 border border-gray-200 flex flex-col items-center text-center cursor-pointer transition"
              >
                <span className="text-[11px] font-semibold text-gray-600">Download</span>
                <span className="text-xs font-bold text-gray-900 mb-2">Contract Agreement</span>
                <div className="w-12 h-14 rounded-lg bg-white border border-gray-300 flex flex-col items-center justify-center shadow-xs mb-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-extrabold">
                    PDF
                  </span>
                  <span className="text-red-600 text-sm font-bold leading-none mt-1">↓</span>
                </div>
                <span className="text-[10px] italic text-gray-500">Tenant Signature Required</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadOccupancyPermit}
                className="bg-[#F2F2F2] hover:bg-gray-200/80 rounded-2xl p-3 border border-gray-200 flex flex-col items-center text-center cursor-pointer transition"
              >
                <span className="text-[11px] font-semibold text-gray-600">Download</span>
                <span className="text-xs font-bold text-gray-900 mb-2">Occupancy Permit</span>
                <div className="w-12 h-14 rounded-lg bg-white border border-gray-300 flex flex-col items-center justify-center shadow-xs mb-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-extrabold">
                    PDF
                  </span>
                  <span className="text-red-600 text-sm font-bold leading-none mt-1">↓</span>
                </div>
                <span className="text-[10px] italic text-gray-500">Submit To Management</span>
              </button>
            </div>
          </div>

          {/* Step 3 & Step 4 */}
          <div className="pt-2 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-12 gap-4">
            {/* Step 3: Upload Document (with built-in View & Download) */}
            <div className="sm:col-span-12">
              <div className="flex items-center justify-center gap-2 mb-2.5">
                <span className="w-6 h-6 rounded-md bg-[#E1EBF6] text-[#2F5B88] font-bold text-xs flex items-center justify-center">
                  3
                </span>
                <h3 className="text-xs font-extrabold text-gray-900">
                  Upload Document & Kondisi Unit & Serah Terima Kunci / Akses
                </h3>
              </div>

              <div className="bg-[#F2F2F2] rounded-2xl p-4 border border-gray-200 flex flex-col items-center text-center space-y-3">
                <div className="w-full">
                  <span className="text-[11px] font-bold text-gray-900 block mb-2">
                    Contract Signed & Duty Stamped
                  </span>
                  <label className="w-full h-24 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#F5B014] bg-gray-100 flex flex-col items-center justify-center cursor-pointer px-2">
                    <span className="text-[11px] font-bold text-gray-600 truncate max-w-full">
                      {signedContractName ? "✓ Terupload" : "Upload"}
                    </span>
                    <span className="text-[10px] text-gray-400 truncate max-w-full">
                      {signedContractName || "Max 2 MB"}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      className="hidden"
                      onChange={(e) =>
                        readFileMax2Mb(e.target.files?.[0], (url, fName) => {
                          setSignedContractFile(url);
                          setSignedContractName(fName);
                        })
                      }
                    />
                  </label>
                </div>

                {signedContractFile && (
                  <div className="flex items-center gap-2 w-full">
                    <button
                      type="button"
                      onClick={() => setViewDocModal(true)}
                      className="flex-1 py-2 rounded-xl bg-white hover:bg-gray-100 border border-gray-300 text-xs font-bold text-gray-800 cursor-pointer"
                    >
                      View File
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSignedContract}
                      className="flex-1 py-2 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
                    >
                      Download File
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ImageLightbox
        src={lightboxSrc}
        title="Preview Dokumen Admission"
        onClose={() => setLightboxSrc(null)}
      />

      {viewDocModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setViewDocModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-900">
                Contract Agreement (Signed and Duty Stamped)
              </h3>
              <button
                type="button"
                onClick={() => setViewDocModal(false)}
                className="w-7 h-7 rounded-full bg-gray-100 font-bold text-gray-600"
              >
                ×
              </button>
            </div>
            {signedContractFile ? (
              signedContractFile.startsWith("data:application/pdf") ? (
                <iframe
                  src={signedContractFile}
                  className="w-full h-[65vh] rounded-xl border"
                  title="Signed Contract PDF"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={signedContractFile}
                  alt="Signed Contract"
                  className="max-h-[65vh] mx-auto rounded-xl object-contain"
                />
              )
            ) : (
              <p className="text-xs text-gray-500 py-10 text-center">
                Belum ada file yang diupload pada Step 3 (Upload Contract Signed & Duty Stamped).
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
