"use client";
import React, { useMemo, useState } from "react";
import {
  DoneUnitEntry,
  PicMaster,
  PropertyMaster,
  ShowUnitRequest,
  UnitMaster,
} from "@/lib/types";
import { SplitDateInput, SplitTimeInput } from "./SplitDateInput";
import { compressAndUploadImage } from "@/lib/image-upload";
import { ImageLightbox } from "./ImageLightbox";
import { PopupState } from "./PopupFeedback";
import { formatDotNumber } from "@/lib/currency";

interface TenantShowUnitViewProps {
  showUnits: ShowUnitRequest[];
  properties: PropertyMaster[];
  units: UnitMaster[];
  pics: PicMaster[];
  searchQuery: string;
  onRefresh: () => Promise<void>;
  onNotify: (p: Omit<PopupState, "open">) => void;
}

function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "-";
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}-${m}-${y}`;
}

export function TenantShowUnitView({
  showUnits,
  properties,
  units,
  pics,
  searchQuery,
  onRefresh,
  onNotify,
}: TenantShowUnitViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Left form state
  const [nama, setNama] = useState("");
  const [noWhatsapp, setNoWhatsapp] = useState("");
  const [tanggalShowUnit, setTanggalShowUnit] = useState("");
  const [jamShowUnit, setJamShowUnit] = useState("");
  const [rencanaCheckIn, setRencanaCheckIn] = useState("");
  const [referral, setReferral] = useState("");
  const [namaReferral, setNamaReferral] = useState("");
  const [kodeProperty, setKodeProperty] = useState("");
  const [kodePic, setKodePic] = useState("");
  const [typeUnitDiminati, setTypeUnitDiminati] = useState("");
  const [rangeBudget, setRangeBudget] = useState("");
  const [catatanAwal, setCatatanAwal] = useState("");

  // Done Show Unit 3-slot cards
  const [doneCards, setDoneCards] = useState<DoneUnitEntry[]>([
    { unitId: "", unitNumber: "", photos: [null, null, null, null] },
    { unitId: "", unitNumber: "", photos: [null, null, null, null] },
    { unitId: "", unitNumber: "", photos: [null, null, null, null] },
  ]);

  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const pendingList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return showUnits
      .filter((s) => s.status === "Pending" || s.status === "Cancelled")
      .filter((s) =>
        !q
          ? true
          : s.nama.toLowerCase().includes(q) ||
            s.kodeProperty.toLowerCase().includes(q) ||
            s.kodePic.toLowerCase().includes(q)
      )
      .sort((a, b) =>
        `${a.tanggalShowUnit}T${a.jamShowUnit}`.localeCompare(
          `${b.tanggalShowUnit}T${b.jamShowUnit}`
        )
      );
  }, [showUnits, searchQuery]);

  const availableUnits = useMemo(() => {
    return units.filter(
      (u) => u.status === "Available" && (!kodeProperty || u.propertyCode === kodeProperty)
    );
  }, [units, kodeProperty]);

  const isFormValid = Boolean(
    nama.trim() &&
      noWhatsapp.trim() &&
      tanggalShowUnit &&
      jamShowUnit &&
      kodeProperty &&
      kodePic
  );

  // Validation for Done Show Unit: at least 1 card has unitNumber, and every card with unitNumber has >= 1 photo
  const chosenCards = doneCards.filter((c) => c.unitNumber);
  const isDoneValid =
    chosenCards.length > 0 && chosenCards.every((c) => c.photos.some(Boolean));

  const resetForm = () => {
    setSelectedId(null);
    setNama("");
    setNoWhatsapp("");
    setTanggalShowUnit("");
    setJamShowUnit("");
    setRencanaCheckIn("");
    setReferral("");
    setNamaReferral("");
    setKodeProperty("");
    setKodePic("");
    setTypeUnitDiminati("");
    setRangeBudget("");
    setCatatanAwal("");
    setDoneCards([
      { unitId: "", unitNumber: "", photos: [null, null, null, null] },
      { unitId: "", unitNumber: "", photos: [null, null, null, null] },
      { unitId: "", unitNumber: "", photos: [null, null, null, null] },
    ]);
  };

  const handleSelectEdit = (item: ShowUnitRequest) => {
    setSelectedId(item.id);
    setNama(item.nama);
    setNoWhatsapp(item.noWhatsapp);
    setTanggalShowUnit(item.tanggalShowUnit);
    setJamShowUnit(item.jamShowUnit);
    setRencanaCheckIn(item.rencanaCheckIn || "");
    setReferral(item.referral || "");
    setNamaReferral(item.namaReferral || "");
    setKodeProperty(item.kodeProperty);
    setKodePic(item.kodePic);
    setTypeUnitDiminati(item.typeUnitDiminati || "");
    setRangeBudget(item.rangeBudget || "");
    setCatatanAwal(item.catatanAwal || "");
    setDoneCards([
      { unitId: "", unitNumber: "", photos: [null, null, null, null] },
      { unitId: "", unitNumber: "", photos: [null, null, null, null] },
      { unitId: "", unitNumber: "", photos: [null, null, null, null] },
    ]);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) {
      onNotify({ type: "warning", title: "Data Belum Lengkap", message: "Lengkapi semua field bertanda * terlebih dahulu." });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/show-units", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama,
          noWhatsapp,
          tanggalShowUnit,
          jamShowUnit,
          rencanaCheckIn,
          referral,
          namaReferral,
          kodeProperty,
          kodePic,
          typeUnitDiminati,
          rangeBudget,
          catatanAwal,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ type: "error", title: "Gagal Menyimpan", message: json.error || "Gagal menyimpan data." });
      } else {
        await onRefresh();
        resetForm();
        onNotify({ type: "success", title: "Berhasil", message: "Request Show Unit berhasil masuk ke daftar antrian." });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRescheduleEdit = async () => {
    if (!selectedId || !isFormValid) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/show-units", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedId,
          action: "update",
          data: {
            nama,
            noWhatsapp,
            tanggalShowUnit,
            jamShowUnit,
            rencanaCheckIn,
            referral,
            namaReferral,
            kodeProperty,
            kodePic,
            typeUnitDiminati,
            rangeBudget,
            catatanAwal,
          },
        }),
      });
      if (res.ok) {
        await onRefresh();
        resetForm();
        onNotify({ type: "success", title: "Berhasil Diperbarui", message: "Data Show Unit berhasil diperbarui / di-reschedule." });
      } else {
        onNotify({ type: "error", title: "Gagal", message: "Gagal memperbarui data Show Unit." });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelShowUnit = async () => {
    if (!selectedId) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/show-units", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedId, action: "cancel" }),
      });
      if (res.ok) {
        await onRefresh();
        resetForm();
        onNotify({
          type: "info",
          title: "Show Unit Dibatalkan",
          message: "Data dihapus dari listing antrian aktif dan tetap tersimpan di Database Show Unit.",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDoneSubmit = async () => {
    if (!selectedId || !isDoneValid) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/show-units", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedId,
          action: "done",
          doneUnits: chosenCards,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ type: "error", title: "Gagal", message: json.error || "Gagal menyelesaikan Show Unit." });
      } else {
        await onRefresh();
        resetForm();
        onNotify({
          type: "success",
          title: "Show Unit Selesai",
          message: "Dokumentasi tersimpan dan data dipindahkan dari listing aktif ke Database.",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePhotoUpload = async (cardIndex: number, slotIndex: number, file: File | undefined) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      onNotify({ type: "error", title: "File Terlalu Besar", message: "Ukuran gambar maksimal 10 MB." });
      return;
    }
    try {
      const url = await compressAndUploadImage(file, "familienhaus/show-unit");
      setDoneCards((prev) =>
        prev.map((card, cIdx) => {
          if (cIdx !== cardIndex) return card;
          const nextPhotos = [...card.photos];
          nextPhotos[slotIndex] = url;
          return { ...card, photos: nextPhotos };
        })
      );
    } catch {
      onNotify({ type: "error", title: "Gagal Upload", message: "Gagal mengunggah foto ke Cloudinary." });
    }
  };

  const inputCls =
    "w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-medium text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F5B014]";
  const labelCls = "block text-xs font-bold text-gray-800 mb-1";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Request Show Unit / Show Unit */}
        <form
          onSubmit={handleCreateSubmit}
          className="lg:col-span-5 bg-white rounded-3xl border border-gray-200 shadow-xs p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-gray-900 text-center flex-1">
              {selectedId ? "Show Unit" : "Request Show Unit"}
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
            <label className={labelCls}>
              Nama <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Ketik Nama Calon Tenant"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>
              No WhatsApp <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={noWhatsapp}
                onChange={(e) => setNoWhatsapp(e.target.value)}
                placeholder="Contoh : 0000 - 1234 - 5678"
                className={inputCls}
              />
              <a
                href={`https://wa.me/${noWhatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                title="Chat WhatsApp"
                className="w-9 h-9 rounded-lg bg-[#25D366] text-white flex items-center justify-center shrink-0 hover:opacity-90"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2a10 10 0 0 0-8.66 15l-1.3 4.75 4.88-1.28A10 10 0 1 0 12 2Zm5.13 14.12c-.22.61-1.27 1.17-1.76 1.24-.46.07-1.05.1-1.69-.1-.39-.12-.89-.29-1.53-.57-2.69-1.16-4.44-3.87-4.58-4.05-.13-.18-1.09-1.45-1.09-2.77s.69-1.96.94-2.23c.24-.27.53-.34.71-.34h.51c.16 0 .38-.06.6.45.22.53.75 1.83.82 1.96.07.13.11.29.02.47-.09.18-.13.29-.27.45-.13.15-.28.34-.4.46-.13.13-.27.28-.12.54.16.27.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.33.27.13.42.11.58-.07.16-.18.67-.78.85-1.05.18-.27.36-.22.6-.13.25.09 1.56.74 1.83.87.27.13.44.2.51.31.07.11.07.64-.15 1.25Z" />
                </svg>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>
                Tanggal Show Unit <span className="text-red-500">*</span>
              </label>
              <SplitDateInput value={tanggalShowUnit} onChange={setTanggalShowUnit} />
            </div>
            <div>
              <label className={labelCls}>
                Jam Show Unit <span className="text-red-500">*</span>
              </label>
              <SplitTimeInput value={jamShowUnit} onChange={setJamShowUnit} />
            </div>
            <div>
              <label className={labelCls}>Rencana Check-in</label>
              <SplitDateInput value={rencanaCheckIn} onChange={setRencanaCheckIn} />
            </div>
          </div>

          <div>
            <label className={labelCls}>Referral</label>
            <select
              value={referral}
              onChange={(e) => setReferral(e.target.value)}
              className={inputCls}
            >
              <option value="">Contoh : Agen / Security / Juru Parkir / Lainnya</option>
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
              value={namaReferral}
              onChange={(e) => setNamaReferral(e.target.value)}
              placeholder="Ketik Nama Referral"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>
              Kode Property <span className="text-red-500">*</span>
            </label>
            <select
              value={kodeProperty}
              onChange={(e) => setKodeProperty(e.target.value)}
              className={inputCls}
            >
              <option value="">Pilih Property</option>
              {properties.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>
              Kode PIC Show Unit <span className="text-red-500">*</span>
            </label>
            <select
              value={kodePic}
              onChange={(e) => setKodePic(e.target.value)}
              className={inputCls}
            >
              <option value="">Pilih Nama PIC FHL</option>
              {pics.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Type Unit Diminati</label>
            <select
              value={typeUnitDiminati}
              onChange={(e) => setTypeUnitDiminati(e.target.value)}
              className={inputCls}
            >
              <option value="">Contoh : Studio / 1 BR / 2 BR / All</option>
              <option value="Studio">Studio</option>
              <option value="1 BR">1 BR</option>
              <option value="2 BR">2 BR</option>
              <option value="All">All</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>Range Budget</label>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-700">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={rangeBudget}
                onChange={(e) => setRangeBudget(formatDotNumber(e.target.value))}
                placeholder="Contoh : 4.000.000"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Catatan Awal</label>
            <div className="relative">
              <textarea
                rows={2}
                maxLength={300}
                value={catatanAwal}
                onChange={(e) => setCatatanAwal(e.target.value)}
                placeholder="Catatan Singkat Request Tertentu"
                className="w-full p-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-medium text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F5B014]"
              />
              <span className="absolute bottom-2 right-2.5 text-[10px] text-gray-400">
                {catatanAwal.length}/300
              </span>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-center gap-3">
            {!selectedId ? (
              <button
                type="submit"
                disabled={!isFormValid || submitting}
                className={`px-10 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  isFormValid
                    ? "bg-[#65C484] hover:bg-[#52B572] text-gray-900 border-[#4A9F65]"
                    : "bg-gray-200 text-gray-500 border-gray-300 cursor-not-allowed"
                }`}
              >
                {submitting ? "Menyimpan..." : "Submit"}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!isFormValid || submitting}
                  onClick={handleRescheduleEdit}
                  className="flex-1 py-2 rounded-xl bg-[#FFD66B] hover:bg-[#F5B014] border border-[#E0A100] text-xs font-bold text-gray-900 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCancelShowUnit}
                  className="flex-1 py-2 rounded-xl bg-[#FF7B7B] hover:bg-[#F25C5C] border border-[#D94343] text-xs font-bold text-gray-900 cursor-pointer"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </form>

        {/* RIGHT COLUMN: Daftar Request Show Unit OR Done Show Unit */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 shadow-xs p-5">
          {!selectedId ? (
            <>
              <h2 className="text-base font-extrabold text-gray-900 text-center mb-4">
                Daftar Request Show Unit
              </h2>

              <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
                {pendingList.length === 0 ? (
                  <p className="text-center text-xs text-gray-400 py-10">
                    Belum ada antrian Show Unit.
                  </p>
                ) : (
                  pendingList.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 bg-[#F2F2F2] rounded-xl p-3 border border-gray-200"
                    >
                      <div className="w-8 h-8 rounded-md bg-[#E1EBF6] text-[#2F5B88] font-bold text-sm flex items-center justify-center shrink-0">
                        {idx + 1}
                      </div>

                      <div className="flex-1 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                        <div>
                          <p className="text-[10px] text-gray-500">Nama</p>
                          <p className="font-bold text-gray-900 truncate">{item.nama}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-gray-500">Property</p>
                          <p className="font-bold text-gray-900">{item.kodeProperty}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-gray-500">Tgl. S.U</p>
                          <p className="font-bold text-gray-900">
                            {formatDisplayDate(item.tanggalShowUnit)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-gray-500">Jam</p>
                          <p className="font-bold text-gray-900">{item.jamShowUnit}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-gray-500">PIC</p>
                          <p className="font-bold text-gray-900">{item.kodePic}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectEdit(item)}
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
              <h2 className="text-base font-extrabold text-gray-900 text-center mb-4">
                Done Show Unit
              </h2>

              <div className="space-y-4 max-h-[620px] overflow-y-auto pr-1">
                {doneCards.map((card, cIdx) => (
                  <div
                    key={cIdx}
                    className="bg-[#F2F2F2] rounded-2xl p-3.5 border border-gray-200 space-y-3"
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center text-xs">
                      <div>
                        <p className="text-[10px] text-gray-500">Nama</p>
                        <p className="font-bold text-gray-900 truncate">{nama || "-"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">Property</p>
                        <p className="font-bold text-gray-900">{kodeProperty || "-"}</p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="text-[10px] text-gray-500 mb-0.5">No. Unit</p>
                        <select
                          value={card.unitNumber}
                          onChange={(e) => {
                            const val = e.target.value;
                            const found = units.find((u) => u.unitNumber === val);
                            setDoneCards((prev) =>
                              prev.map((c, i) =>
                                i === cIdx
                                  ? { ...c, unitNumber: val, unitId: found?.id || "" }
                                  : c
                              )
                            );
                          }}
                          className="w-full h-7 px-2 rounded-md bg-white border border-gray-300 text-xs font-bold text-gray-800"
                        >
                          <option value="">Pilih No. Unit</option>
                          {availableUnits.map((u) => (
                            <option key={u.id} value={u.unitNumber}>
                              {u.unitNumber} ({u.type})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">Tgl. S.U</p>
                        <p className="font-bold text-gray-900">
                          {formatDisplayDate(tanggalShowUnit)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <div>
                          <p className="text-[10px] text-gray-500">Jam</p>
                          <p className="font-bold text-gray-900">{jamShowUnit}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-gray-500">PIC</p>
                          <p className="font-bold text-gray-900">{kodePic}</p>
                        </div>
                      </div>
                    </div>

                    {/* 4 Upload Photo Slots */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {card.photos.map((photo, pIdx) => (
                        <div key={pIdx} className="relative">
                          {photo ? (
                            <div
                              onClick={() => setLightboxSrc(photo)}
                              className="h-20 rounded-xl overflow-hidden border border-gray-300 cursor-pointer relative group bg-white"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={photo}
                                alt={`Unit photo ${pIdx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDoneCards((prev) =>
                                    prev.map((c, i) => {
                                      if (i !== cIdx) return c;
                                      const next = [...c.photos];
                                      next[pIdx] = null;
                                      return { ...c, photos: next };
                                    })
                                  );
                                }}
                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white text-[10px] hidden group-hover:flex items-center justify-center"
                                title="Hapus foto"
                              >
                                ×
                              </button>
                            </div>
                          ) : (
                            <label className="h-20 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#F5B014] bg-gray-100/80 flex flex-col items-center justify-center text-center cursor-pointer transition">
                              <span className="text-[11px] font-bold text-gray-500">Upload</span>
                              <span className="text-[10px] text-gray-400">Max 2 MB</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handlePhotoUpload(cIdx, pIdx, e.target.files?.[0])
                                }
                              />
                            </label>
                          )}
                        </div>
                      ))}
                    </div>
                    <p className="text-center text-[10px] italic text-gray-500">
                      Click To Enlarge
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  disabled={!isDoneValid || submitting}
                  onClick={handleDoneSubmit}
                  className={`px-12 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    isDoneValid
                      ? "bg-[#65C484] hover:bg-[#52B572] text-gray-900 border-[#4A9F65]"
                      : "bg-gray-200 text-gray-500 border-gray-300 cursor-not-allowed"
                  }`}
                >
                  {submitting ? "Menyimpan..." : "Submit"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <ImageLightbox
        src={lightboxSrc}
        title="Dokumentasi Show Unit"
        onClose={() => setLightboxSrc(null)}
      />
    </div>
  );
}
