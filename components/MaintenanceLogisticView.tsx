"use client";
import React, { useMemo, useState } from "react";
import {
  ChargeTarget,
  DailyTask,
  LogisticsItem,
  MaintenanceTicket,
  PicMaster,
  PropertyMaster,
  StockPurchase,
  UnitMaster,
  VendorPayment,
  VendorSupplier,
} from "@/lib/types";
import { PopupState } from "./PopupFeedback";
import { formatDotNumber, parseDotNumber } from "@/lib/currency";
import { SplitDateInput, SplitTimeInput } from "./SplitDateInput";
import { ImageLightbox } from "./ImageLightbox";
import { generateWorkOrderInvoicePdfBlob, triggerBlobDownload } from "@/lib/pdf-generator";
import { compressAndUploadImage } from "@/lib/image-upload";
import { VendorSupplySection } from "./VendorSupplySection";
import { DailyTaskBoardSection } from "./DailyTaskBoardSection";

interface MaintenanceLogisticViewProps {
  tickets: MaintenanceTicket[];
  logistics: LogisticsItem[];
  vendors: VendorSupplier[];
  stockPurchases: StockPurchase[];
  vendorPayments: VendorPayment[];
  dailyTasks: DailyTask[];
  properties: PropertyMaster[];
  units: UnitMaster[];
  pics: PicMaster[];
  onRefresh: () => Promise<void>;
  onNotify: (p: Omit<PopupState, "open">) => void;
}

const formatRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export function MaintenanceLogisticView({
  tickets,
  logistics,
  vendors,
  stockPurchases,
  vendorPayments,
  dailyTasks,
  properties,
  units,
  onRefresh,
  onNotify,
}: MaintenanceLogisticViewProps) {
  const [tab, setTab] = useState<"tickets" | "logistics" | "purchases" | "payments" | "daily">("tickets");
  const [previewUnitKey, setPreviewUnitKey] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  // Page 12: Work Order Request form state
  const [kodeProperty, setKodeProperty] = useState(properties[0]?.code || "");
  const activeKodeProp = properties.some((p) => p.code === kodeProperty)
    ? kodeProperty
    : properties[0]?.code || kodeProperty;
  const [detailTicket, setDetailTicket] = useState<MaintenanceTicket | null>(null);
  const [tahap1Photos, setTahap1Photos] = useState<string[]>([]);
  const [savingTahap1, setSavingTahap1] = useState(false);
  const [nomorUnit, setNomorUnit] = useState("");
  const [requestOleh, setRequestOleh] = useState<"FHL" | "TN" | "Owner">("FHL");
  const [keluhan, setKeluhan] = useState("");
  const [tanggalPengerjaan, setTanggalPengerjaan] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [jamMulai, setJamMulai] = useState("10:00");
  const [jamSelesai, setJamSelesai] = useState("11:00");
  const [kodeKerja, setKodeKerja] = useState<"Teknis" | "Log">("Teknis");
  const [kodeVendor, setKodeVendor] = useState<"Int" | "Ext">("Int");
  const [namaPetugas, setNamaPetugas] = useState("");
  const [pekerjaan, setPekerjaan] = useState("");
  const [qty, setQty] = useState("1");
  const [satuan, setSatuan] = useState("Unit");
  const [hargaSatuan, setHargaSatuan] = useState("90.000");
  const [biayaAdmin, setBiayaAdmin] = useState("0");
  const [statusKerja, setStatusKerja] = useState<"On Track" | "Done" | "Pending">("On Track");
  const [statusBayar, setStatusBayar] = useState<"Unpaid" | "Paid">("Unpaid");
  const [chargeTo, setChargeTo] = useState<ChargeTarget>("Owner");
  const [catatanPekerjaan, setCatatanPekerjaan] = useState("");
  const [selectedMaterials, setSelectedMaterials] = useState<{ itemId: string; qty: number }[]>([
    { itemId: "", qty: 1 },
  ]);
  const [saving, setSaving] = useState(false);

  // New Logistic Item form
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("AC");
  const [newStock, setNewStock] = useState("10");
  const [newUnit, setNewUnit] = useState("pcs");
  const [newPrice, setNewPrice] = useState("50.000");

  const propertyUnits = units.filter((u) => !kodeProperty || u.propertyCode === kodeProperty);

  const materialTotal = selectedMaterials.reduce((sum, row) => {
    const item = logistics.find((l) => l.id === row.itemId);
    return sum + (item ? item.unitPrice * Number(row.qty || 0) : 0);
  }, 0);

  const hargaTotal =
    parseDotNumber(hargaSatuan) * Math.max(1, Number(qty || 1)) +
    parseDotNumber(biayaAdmin) +
    materialTotal;

  // Group active tickets by Property + Unit for Page 12 right panel
  const groupedUnits = useMemo(() => {
    const map = new Map<
      string,
      { key: string; kodeProperty: string; nomorUnit: string; tanggal: string; jam: string; count: number }
    >();
    for (const t of tickets) {
      if (t.statusKerja === "Cancelled") continue;
      const key = `${t.kodeProperty}::${t.nomorUnit}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          kodeProperty: t.kodeProperty,
          nomorUnit: t.nomorUnit,
          tanggal: t.tanggal,
          jam: t.jamMulai || "10:00",
          count: 1,
        });
      } else {
        map.get(key)!.count += 1;
      }
    }
    return Array.from(map.values());
  }, [tickets]);

  const previewTickets = useMemo(() => {
    if (!previewUnitKey) return [];
    const [prop, unit] = previewUnitKey.split("::");
    return tickets.filter(
      (t) => t.kodeProperty === prop && t.nomorUnit === unit && t.statusKerja !== "Cancelled"
    );
  }, [tickets, previewUnitKey]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomorUnit || !pekerjaan.trim()) {
      onNotify({
        type: "warning",
        title: "Data Belum Lengkap",
        message: "Pilih Nomor Property dan isi Pekerjaan terlebih dahulu.",
      });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "maintenance-create",
          tanggal: tanggalPengerjaan || new Date().toISOString().slice(0, 10),
          kodeProperty: activeKodeProp,
          nomorUnit,
          pelapor: requestOleh,
          kategori: kodeKerja === "Log" ? "Lainnya" : "AC",
          deskripsi: pekerjaan || keluhan,
          picTeknisi: namaPetugas || "Arif",
          materials: selectedMaterials.filter((m) => m.itemId && m.qty > 0),
          biayaJasa: 0,
          hargaSatuan: parseDotNumber(hargaSatuan),
          biayaAdmin: parseDotNumber(biayaAdmin),
          qty: Number(qty || 1),
          satuan,
          jamMulai,
          jamSelesai,
          kodeKerja,
          kodeVendor,
          statusKerja,
          statusBayar,
          chargeTo,
          status: statusKerja === "Done" ? "Done" : "Open",
          catatanPekerjaan: catatanPekerjaan || keluhan,
        }),
      });
      if (res.ok) {
        await onRefresh();
        setKeluhan("");
        setPekerjaan("");
        setCatatanPekerjaan("");
        setSelectedMaterials([{ itemId: "", qty: 1 }]);
        onNotify({
          type: "success",
          title: "Work Order Tersimpan",
          message:
            statusKerja === "Done" && chargeTo !== "Internal FHL"
              ? `Work Order tercatat & tagihan ${formatRp(hargaTotal)} otomatis masuk ke Finance (${chargeTo}).`
              : "Work Order Request berhasil masuk ke Daftar Work Order Per Unit.",
        });
      } else {
        onNotify({ type: "error", title: "Gagal", message: "Gagal menyimpan Work Order." });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTicketPhotoUpload = async (
    ticket: MaintenanceTicket,
    slotIdx: number,
    file: File | undefined
  ) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify({ type: "error", title: "File Terlalu Besar", message: "Ukuran file maksimal 2 MB." });
      return;
    }
    try {
      const url = await compressAndUploadImage(file, "familienhaus/work-order");
      const nextPhotos = [...(ticket.photos || [null, null, null, null])];
      nextPhotos[slotIdx] = url;
      await fetch("/api/operations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "maintenance-update",
          id: ticket.id,
          data: { photos: nextPhotos },
        }),
      });
      await onRefresh();
    } catch {
      onNotify({ type: "error", title: "Gagal Upload", message: "Gagal mengunggah foto ke Cloudinary." });
    }
  };

  const handleCancelTicket = async (id: string) => {
    const res = await fetch("/api/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "maintenance-cancel", id }),
    });
    if (res.ok) {
      await onRefresh();
      onNotify({ type: "info", title: "Dibatalkan", message: "Work Order berhasil dibatalkan." });
    }
  };

  const handleToggleTicketDone = async (ticket: MaintenanceTicket) => {
    const nextStatus = ticket.statusKerja === "Done" ? "On Track" : "Done";
    await fetch("/api/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "maintenance-update",
        id: ticket.id,
        data: { statusKerja: nextStatus, status: nextStatus === "Done" ? "Done" : "Open" },
      }),
    });
    await onRefresh();
    onNotify({
      type: "success",
      title: "Status Diperbarui",
      message: `Status Work Order diubah menjadi ${nextStatus}.`,
    });
  };

  const handleDownloadInvoice = async (t: MaintenanceTicket) => {
    let logoBytes: Uint8Array | null = null;
    try {
      const res = await fetch("/logo-familien.jpg");
      if (res.ok) {
        const buf = await res.arrayBuffer();
        logoBytes = new Uint8Array(buf);
      }
    } catch {
      logoBytes = null;
    }

    const blob = generateWorkOrderInvoicePdfBlob(
      {
        ticketNo: t.ticketNo,
        tanggal: t.tanggal,
        jamMulai: t.jamMulai,
        kodeProperty: t.kodeProperty,
        nomorUnit: t.nomorUnit,
        pelapor: t.pelapor,
        kodeKerja: t.kodeKerja,
        kodeVendor: t.kodeVendor,
        picTeknisi: t.picTeknisi,
        deskripsi: t.deskripsi,
        qty: t.qty,
        satuan: t.satuan,
        totalBiayaFormatted: formatRp(t.totalBiaya),
        statusBayar: t.statusBayar,
      },
      logoBytes
    );
    triggerBlobDownload(blob, `Invoice-${t.ticketNo}.pdf`);
    onNotify({
      type: "success",
      title: "Invoice Diunduh",
      message: `Invoice ${t.ticketNo} berhasil diunduh.`,
    });
  };

  const handleRestock = async (itemId: string) => {
    await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "logistics-restock", itemId, addQty: 5 }),
    });
    await onRefresh();
    onNotify({ type: "success", title: "Stok Ditambah", message: "Stok material berhasil ditambah +5." });
  };

  const handleCreateLogistic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "logistics-create",
        name: newName,
        category: newCategory,
        stock: Number(newStock),
        unit: newUnit,
        unitPrice: parseDotNumber(newPrice),
      }),
    });
    setNewName("");
    await onRefresh();
    onNotify({ type: "success", title: "Material Ditambahkan", message: "Material baru tersimpan di gudang." });
  };

  const inputCls =
    "w-full h-8 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F5B014]";
  const labelCls = "block text-[11px] font-bold text-gray-800 mb-1";

  return (
    <div className="space-y-4">
      {/* Top Tab Switcher */}
      <div className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-gray-900">Request & Maintenance</h2>
          <p className="text-xs text-gray-500">
            Work Order Request, daftar per unit, dokumentasi perbaikan, dan stok material logistik.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("tickets");
              setPreviewUnitKey(null);
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "tickets" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Work Order ({tickets.filter((t) => t.statusKerja !== "Cancelled").length})
          </button>
          <button
            type="button"
            onClick={() => setTab("logistics")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "logistics" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Stok Material ({logistics.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("purchases")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "purchases" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Pembelian Stok & Vendor ({vendors.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("payments")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "payments" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Pembayaran Vendor ({vendorPayments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("daily")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "daily" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Papan Kerja Harian ({dailyTasks.length})
          </button>
        </div>
      </div>

      {tab === "daily" ? (
        <DailyTaskBoardSection
          dailyTasks={dailyTasks}
          onRefresh={onRefresh}
          onNotify={onNotify}
        />
      ) : (tab === "purchases" || tab === "payments") ? (
        <VendorSupplySection
          mode={tab}
          vendors={vendors}
          logistics={logistics}
          stockPurchases={stockPurchases}
          vendorPayments={vendorPayments}
          onRefresh={onRefresh}
          onNotify={onNotify}
        />
      ) : tab === "tickets" ? (
        previewUnitKey ? (
          /* PAGE 13: DETAIL WORK ORDER PER UNIT */
          <div className="bg-white rounded-3xl border border-gray-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="bg-[#F2F2F2] border border-gray-200 rounded-xl px-4 py-2 text-center">
                  <p className="text-[10px] text-gray-500 font-semibold">Kode Property</p>
                  <p className="text-xs font-extrabold text-gray-900">
                    {previewUnitKey.split("::")[0]}
                  </p>
                </div>
                <div className="bg-[#F2F2F2] border border-gray-200 rounded-xl px-4 py-2 text-center">
                  <p className="text-[10px] text-gray-500 font-semibold">Nomor Property</p>
                  <p className="text-xs font-extrabold text-gray-900">
                    {previewUnitKey.split("::")[1]}
                  </p>
                </div>
              </div>

              <h3 className="text-base font-extrabold text-gray-900">Work Order</h3>

              <button
                type="button"
                onClick={() => setPreviewUnitKey(null)}
                className="px-4 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-800 cursor-pointer"
              >
                Kembali ke Daftar
              </button>
            </div>

            <div className="space-y-4">
              {previewTickets.map((t, idx) => (
                <div
                  key={t.id}
                  className="bg-[#F7F7F8] rounded-2xl border border-gray-200 p-4 space-y-3"
                >
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead className="text-gray-500 border-b border-gray-200">
                        <tr>
                          <th className="py-1.5 pr-2">No</th>
                          <th className="py-1.5 pr-2">Req. By</th>
                          <th className="py-1.5 pr-2">Tanggal</th>
                          <th className="py-1.5 pr-2">Jam</th>
                          <th className="py-1.5 pr-2">Kode Kerja</th>
                          <th className="py-1.5 pr-2">Pekerjaan dan Catatan</th>
                          <th className="py-1.5 pr-2">Qty</th>
                          <th className="py-1.5 pr-2">Harga Satuan</th>
                          <th className="py-1.5 pr-2">Harga Total</th>
                          <th className="py-1.5 pr-2">Status Kerja</th>
                          <th className="py-1.5 pr-2">Status Bayar</th>
                          <th className="py-1.5 pr-2">Vdr</th>
                          <th className="py-1.5">Petugas</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="font-bold text-gray-900">
                          <td className="py-2 pr-2">{idx + 1}</td>
                          <td className="py-2 pr-2">{t.pelapor}</td>
                          <td className="py-2 pr-2">{t.tanggal}</td>
                          <td className="py-2 pr-2">{t.jamMulai || "10:00"}</td>
                          <td className="py-2 pr-2">{t.kodeKerja || "Teknis"}</td>
                          <td className="py-2 pr-2 max-w-[200px]">
                            <p className="font-extrabold">{t.deskripsi}</p>
                            {t.catatanPekerjaan && (
                              <p className="text-[10px] font-normal text-gray-500">
                                Catatan: {t.catatanPekerjaan}
                              </p>
                            )}
                          </td>
                          <td className="py-2 pr-2">
                            {t.qty || 1} {t.satuan || "Unit"}
                          </td>
                          <td className="py-2 pr-2">
                            {formatRp(t.hargaSatuan || t.totalBiaya)}
                          </td>
                          <td className="py-2 pr-2">{formatRp(t.totalBiaya)}</td>
                          <td className="py-2 pr-2">{t.statusKerja || "On Track"}</td>
                          <td className="py-2 pr-2">{t.statusBayar || "Unpaid"}</td>
                          <td className="py-2 pr-2">{t.kodeVendor || "Int"}</td>
                          <td className="py-2">{t.picTeknisi}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* 4 Upload Dokumentasi Slots */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(t.photos || [null, null, null, null]).map((photo, pIdx) =>
                      photo ? (
                        <div
                          key={pIdx}
                          onClick={() => setLightboxSrc(photo)}
                          className="h-20 rounded-xl overflow-hidden border border-gray-300 cursor-pointer bg-white"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photo} alt="Dok WO" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <label
                          key={pIdx}
                          className="h-20 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#F5B014] bg-gray-100 flex flex-col items-center justify-center cursor-pointer text-center"
                        >
                          <span className="text-[11px] font-bold text-gray-500">Upload</span>
                          <span className="text-[10px] text-gray-400">Max 2 MB</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleTicketPhotoUpload(t, pIdx, e.target.files?.[0])
                            }
                          />
                        </label>
                      )
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={() => handleCancelTicket(t.id)}
                      className="px-6 py-1.5 rounded-xl bg-[#FF7B7B] hover:bg-[#F25C5C] border border-[#D94343] text-xs font-bold text-gray-900 cursor-pointer"
                    >
                      Cancel
                    </button>

                    <div className="flex items-center gap-2">
                      {!t.tahap1Done && (
                        <button
                          type="button"
                          disabled={savingTahap1}
                          onClick={async () => {
                            const uploaded = (t.photos || []).filter((p): p is string => Boolean(p));
                            if (uploaded.length === 0) {
                              onNotify({
                                type: "error",
                                title: "Foto Wajib Diupload",
                                message: "Upload minimal 1 foto hasil pengecekan (Tahap 1) terlebih dahulu sebelum lanjut ke Tahap 2.",
                              });
                              return;
                            }
                            setSavingTahap1(true);
                            try {
                              const res = await fetch("/api/operations", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  kind: "maintenance-tahap1",
                                  id: t.id,
                                  photos: uploaded,
                                }),
                              });
                              if (res.ok) {
                                await onRefresh();
                                onNotify({
                                  type: "success",
                                  title: "Tahap 1 Selesai",
                                  message: "Lanjut ke Tahap 2 (Pengerjaan).",
                                });
                              }
                            } finally {
                              setSavingTahap1(false);
                            }
                          }}
                          className="px-5 py-1.5 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] border border-[#E0A100] text-xs font-extrabold text-gray-900 cursor-pointer disabled:opacity-60"
                        >
                          {savingTahap1 ? "Memproses..." : "Lanjut Tahap 2 (Pengerjaan)"}
                        </button>
                      )}
                      {t.tahap1Done && (
                        <button
                          type="button"
                          onClick={() => handleToggleTicketDone(t)}
                          className="px-6 py-1.5 rounded-xl bg-[#FFD66B] hover:bg-[#F5B014] border border-[#E0A100] text-xs font-bold text-gray-900 cursor-pointer"
                        >
                          {t.statusKerja === "Done" ? "Set On Track" : "Selesaikan Tahap 2 (Done)"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadInvoice(t)}
                        className="px-6 py-1.5 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
                      >
                        Download Invoice
                      </button>
                    </div>
                  </div>

                  {/* TAHAP 2: FORM PENGERJAAN MUNCUL DI BAWAH SETELAH TAHAP 1 SELESAI */}
                  {t.tahap1Done && (
                    <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-extrabold text-emerald-900">
                          Tahap 2: Form Pengerjaan
                        </h4>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          Status: {t.statusKerja === "Done" ? "Done" : "Dikerjakan"}
                        </span>
                      </div>

                      <div className="overflow-x-auto bg-white rounded-xl border border-emerald-100">
                        <table className="w-full text-left text-[11px]">
                          <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                            <tr>
                              <th className="p-2 font-bold">No</th>
                              <th className="p-2 font-bold">Req. By</th>
                              <th className="p-2 font-bold">Tanggal</th>
                              <th className="p-2 font-bold">Jam</th>
                              <th className="p-2 font-bold">Kode Kerja</th>
                              <th className="p-2 font-bold">Pekerjaan</th>
                              <th className="p-2 font-bold">Status Kerja</th>
                              <th className="p-2 font-bold">Petugas</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td className="p-2 font-bold">1</td>
                              <td className="p-2">{t.pelapor}</td>
                              <td className="p-2">{t.tanggal}</td>
                              <td className="p-2">{t.jamMulai || "10:00"}</td>
                              <td className="p-2">{t.kodeKerja || "Teknis"}</td>
                              <td className="p-2 font-semibold">{t.deskripsi}</td>
                              <td className="p-2 font-bold text-emerald-700">
                                {t.statusKerja === "Done" ? "Done" : "Dikerjakan"}
                              </td>
                              <td className="p-2 font-semibold">{t.picTeknisi}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {[0, 1, 2, 3].map((pIdx) => {
                          const photo = t.tahap2Photos?.[pIdx] || null;
                          return photo ? (
                            <div
                              key={pIdx}
                              className="relative h-20 rounded-xl overflow-hidden border border-emerald-200 bg-white"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={photo} alt={`Tahap 2 #${pIdx + 1}`} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={async () => {
                                  await fetch("/api/operations", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({
                                      kind: "maintenance-tahap2-photo",
                                      id: t.id,
                                      slotIndex: pIdx,
                                      dataUrl: null,
                                    }),
                                  });
                                  await onRefresh();
                                }}
                                className="absolute top-1 right-1 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded cursor-pointer"
                              >
                                ×
                              </button>
                            </div>
                          ) : (
                            <label
                              key={pIdx}
                              className="h-20 rounded-xl border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-white flex flex-col items-center justify-center cursor-pointer text-center"
                            >
                              <span className="text-[11px] font-bold text-emerald-700">Upload Foto</span>
                              <span className="text-[10px] text-gray-400">Max 2 MB</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  try {
                                    const url = await compressAndUploadImage(file, "familienhaus/work-order");
                                    await fetch("/api/operations", {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        kind: "maintenance-tahap2-photo",
                                        id: t.id,
                                        slotIndex: pIdx,
                                        dataUrl: url,
                                      }),
                                    });
                                    await onRefresh();
                                  } catch {
                                    onNotify({
                                      type: "error",
                                      title: "Gagal Upload Foto",
                                      message: "Gagal mengunggah foto pengerjaan.",
                                    });
                                  }
                                }}
                              />
                            </label>
                          );
                        })}
                      </div>

                      {t.statusKerja !== "Done" && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleToggleTicketDone(t)}
                            className="px-5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                          >
                            Selesaikan Pengerjaan (Done)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* PAGE 12: WORK ORDER REQUEST + DAFTAR WORK ORDER PER UNIT */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={handleCreateTicket}
              className="lg:col-span-6 bg-white rounded-3xl border border-gray-200 p-5 space-y-2.5"
            >
              <h3 className="text-base font-extrabold text-gray-900 text-center">
                Work Order Request
              </h3>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>Kode Property *</label>
                  <select
                    value={activeKodeProp}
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
                  <label className={labelCls}>Nomor Property *</label>
                  <select
                    required
                    value={nomorUnit}
                    onChange={(e) => setNomorUnit(e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Pilih</option>
                    {propertyUnits.map((u) => (
                      <option key={u.id} value={u.unitNumber}>
                        {u.unitNumber}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Request Oleh *</label>
                  <select
                    value={requestOleh}
                    onChange={(e) => setRequestOleh(e.target.value as "FHL" | "TN" | "Owner")}
                    className={inputCls}
                  >
                    <option value="FHL">FHL</option>
                    <option value="TN">TN (Tenant)</option>
                    <option value="Owner">Owner</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={labelCls}>Keluhan / Order *</label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={100}
                    value={keluhan}
                    onChange={(e) => setKeluhan(e.target.value)}
                    placeholder="Ketik keluhan atau order"
                    className={inputCls}
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">
                    {keluhan.length}/100
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>Tanggal Pengerjaan *</label>
                  <SplitDateInput
                    value={tanggalPengerjaan}
                    onChange={setTanggalPengerjaan}
                  />
                </div>
                <div>
                  <label className={labelCls}>Jam Mulai *</label>
                  <SplitTimeInput value={jamMulai} onChange={setJamMulai} />
                </div>
                <div>
                  <label className={labelCls}>Jam Selesai *</label>
                  <SplitTimeInput value={jamSelesai} onChange={setJamSelesai} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>Kode Pekerjaan *</label>
                  <select
                    value={kodeKerja}
                    onChange={(e) => setKodeKerja(e.target.value as "Teknis" | "Log")}
                    className={inputCls}
                  >
                    <option value="Teknis">Teknis</option>
                    <option value="Log">Log</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Kode Vendor *</label>
                  <select
                    value={kodeVendor}
                    onChange={(e) => setKodeVendor(e.target.value as "Int" | "Ext")}
                    className={inputCls}
                  >
                    <option value="Int">Int</option>
                    <option value="Ext">Ext</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Nama Petugas *</label>
                  <input
                    type="text"
                    value={namaPetugas}
                    onChange={(e) => setNamaPetugas(e.target.value)}
                    placeholder="Ketik Nama"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-7">
                  <label className={labelCls}>Pekerjaan *</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={pekerjaan}
                    onChange={(e) => setPekerjaan(e.target.value)}
                    placeholder="Contoh: Cuci AC / Daftar Parkir"
                    className={inputCls}
                  />
                </div>
                <div className="col-span-5">
                  <label className={labelCls}>Quantity *</label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min={1}
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      className={inputCls}
                    />
                    <select
                      value={satuan}
                      onChange={(e) => setSatuan(e.target.value)}
                      className={inputCls}
                    >
                      <option value="Unit">Unit</option>
                      <option value="AC">AC</option>
                      <option value="pcs">pcs</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Optional Material Keluar dari Gudang */}
              <div className="bg-[#F9FAFB] rounded-xl p-2.5 border border-gray-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-gray-700">
                    Material Gudang (Opsional)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedMaterials((prev) => [...prev, { itemId: "", qty: 1 }])
                    }
                    className="text-[10px] font-bold text-amber-600 hover:underline cursor-pointer"
                  >
                    + Material
                  </button>
                </div>
                {selectedMaterials.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                    <select
                      value={row.itemId}
                      onChange={(e) =>
                        setSelectedMaterials((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, itemId: e.target.value } : r))
                        )
                      }
                      className="col-span-8 h-7 px-2 rounded bg-white border border-gray-200 text-[11px]"
                    >
                      <option value="">-- Pilih Material --</option>
                      {logistics.map((l) => (
                        <option key={l.id} value={l.id} disabled={l.stock <= 0}>
                          {l.name} ({l.stock} {l.unit})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={row.qty}
                      onChange={(e) =>
                        setSelectedMaterials((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, qty: Number(e.target.value) } : r
                          )
                        )
                      }
                      className="col-span-3 h-7 px-1 rounded bg-white border border-gray-200 text-[11px] text-center"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedMaterials((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 text-red-500 font-bold text-xs cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>Harga Satuan *</label>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] font-bold">Rp</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={hargaSatuan}
                      onChange={(e) => setHargaSatuan(formatDotNumber(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Biaya Admin *</label>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] font-bold">Rp</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={biayaAdmin}
                      onChange={(e) => setBiayaAdmin(formatDotNumber(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Harga Total *</label>
                  <div className="h-8 px-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-center text-xs font-extrabold text-amber-900">
                    {formatRp(hargaTotal)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>Status Pekerjaan *</label>
                  <select
                    value={statusKerja}
                    onChange={(e) =>
                      setStatusKerja(e.target.value as "On Track" | "Done" | "Pending")
                    }
                    className={inputCls}
                  >
                    <option value="On Track">On Track</option>
                    <option value="Done">Done</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Status Pembayaran *</label>
                  <select
                    value={statusBayar}
                    onChange={(e) => setStatusBayar(e.target.value as "Unpaid" | "Paid")}
                    className={inputCls}
                  >
                    <option value="Unpaid">Unpaid</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Kode Pembayaran *</label>
                  <select
                    value={chargeTo}
                    onChange={(e) => setChargeTo(e.target.value as ChargeTarget)}
                    className={inputCls}
                  >
                    <option value="Owner">Owner</option>
                    <option value="Tenant">Tenant</option>
                    <option value="Internal FHL">Internal FHL</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={labelCls}>Catatan Pekerjaan</label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={catatanPekerjaan}
                  onChange={(e) => setCatatanPekerjaan(e.target.value)}
                  placeholder="Catatan Pekerjaan"
                  className="w-full p-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
                />
              </div>

              <div className="pt-1 flex justify-center">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-8 py-2 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
                >
                  {saving ? "Menyimpan..." : "Request Work Order"}
                </button>
              </div>
            </form>

            {/* Right: Daftar Work Order Per Unit */}
            <div className="lg:col-span-6 bg-white rounded-3xl border border-gray-200 p-5 space-y-3">
              <h3 className="text-base font-extrabold text-gray-900 text-center">
                Daftar Work Order Per Unit
              </h3>

              <div className="space-y-3 max-h-[650px] overflow-y-auto pr-1">
                {groupedUnits.map((g, idx) => (
                  <div
                    key={g.key}
                    className="flex items-center gap-3 bg-[#F2F2F2] rounded-xl p-3 border border-gray-200"
                  >
                    <div className="w-8 h-8 rounded-md bg-[#E1EBF6] text-[#2F5B88] font-bold text-sm flex items-center justify-center shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex-1 grid grid-cols-4 gap-2 text-xs">
                      <div>
                        <p className="text-[10px] text-gray-500">Property</p>
                        <p className="font-bold text-gray-900">{g.kodeProperty}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">No. Unit</p>
                        <p className="font-bold text-gray-900">{g.nomorUnit}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">Tanggal</p>
                        <p className="font-bold text-gray-900">{g.tanggal}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">Jam ({g.count} WO)</p>
                        <p className="font-bold text-gray-900">{g.jam}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewUnitKey(g.key)}
                      className="px-4 py-1.5 rounded-full bg-[#FFD66B] hover:bg-[#F5B014] border border-[#E0A100] text-xs font-bold text-gray-900 cursor-pointer shrink-0"
                    >
                      Preview
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      ) : (
        /* TAB 2: STOK MATERIAL GUDANG */
        <div className="space-y-4">
          <form
            onSubmit={handleCreateLogistic}
            className="bg-white rounded-2xl p-4 border border-gray-200 grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end"
          >
            <div className="col-span-2">
              <label className={labelCls}>Nama Material *</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contoh: Valve AC 1/2 PK"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Kategori</label>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Stok & Satuan</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className={inputCls}
                />
                <input
                  type="text"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Harga Satuan (Rp)</label>
              <input
                type="text"
                inputMode="numeric"
                value={newPrice}
                onChange={(e) => setNewPrice(formatDotNumber(e.target.value))}
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              className="h-8 rounded-xl bg-[#F5B014] text-xs font-bold text-gray-900 cursor-pointer"
            >
              + Tambah Stok
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <tr>
                  <th className="p-3 font-bold">SKU</th>
                  <th className="p-3 font-bold">Nama Material</th>
                  <th className="p-3 font-bold">Kategori</th>
                  <th className="p-3 font-bold">Stok Tersedia</th>
                  <th className="p-3 font-bold">Harga Satuan</th>
                  <th className="p-3 font-bold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logistics.map((item) => (
                  <tr key={item.id}>
                    <td className="p-3 font-mono text-[11px]">{item.sku}</td>
                    <td className="p-3 font-bold text-gray-900">{item.name}</td>
                    <td className="p-3">{item.category}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          item.stock <= item.minStock
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {item.stock} {item.unit}
                      </span>
                    </td>
                    <td className="p-3 font-semibold">{formatRp(item.unitPrice)}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => handleRestock(item.id)}
                        className="px-3 py-1 rounded-lg bg-[#FFD66B] hover:bg-[#F5B014] text-[11px] font-bold text-gray-900 cursor-pointer"
                      >
                        +5 Restock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ImageLightbox
        src={lightboxSrc}
        title="Dokumentasi Work Order"
        onClose={() => setLightboxSrc(null)}
      />
      {detailTicket && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-gray-900">
                  Detail Work Order — {detailTicket.ticketNo}
                </h3>
                <p className="text-[11px] text-gray-500">
                  {detailTicket.kodeProperty} {detailTicket.nomorUnit} • PIC: {detailTicket.picTeknisi}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTicket(null)}
                className="px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 font-bold text-gray-700 cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 space-y-1">
              <p className="font-bold text-gray-800">{detailTicket.deskripsi}</p>
              <p className="text-[11px] text-gray-500">
                Tanggal: {detailTicket.tanggal} • Total Biaya: {formatRp(detailTicket.totalBiaya)}
              </p>
            </div>

            {/* TAHAP 1: PENGECEKAN */}
            <div className="border border-amber-200 bg-amber-50/40 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-amber-900">
                  Tahap 1: Pengecekan & Upload Foto
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    detailTicket.tahap1Done
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-200 text-amber-900"
                  }`}
                >
                  {detailTicket.tahap1Done ? "Selesai" : "Menunggu Pengecekan"}
                </span>
              </div>

              <input
                type="file"
                accept="image/*"
                multiple
                disabled={Boolean(detailTicket.tahap1Done)}
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  files.forEach((file) => {
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === "string") {
                        setTahap1Photos((prev) => [...prev, reader.result as string]);
                      }
                    };
                    reader.readAsDataURL(file);
                  });
                }}
                className="block w-full text-[11px] text-gray-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-[#F5B014]/20 file:font-bold file:text-gray-900"
              />

              {tahap1Photos.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {tahap1Photos.map((src, i) => (
                    <a
                      key={i}
                      href={src}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg overflow-hidden border border-gray-200 aspect-square bg-white"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`Pengecekan ${i + 1}`} className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              )}

              {!detailTicket.tahap1Done && (
                <button
                  type="button"
                  disabled={savingTahap1}
                  onClick={async () => {
                    if (tahap1Photos.length === 0) {
                      onNotify({
                        type: "error",
                        title: "Foto Wajib Diupload",
                        message: "Upload minimal 1 foto hasil pengecekan untuk menyelesaikan Tahap 1.",
                      });
                      return;
                    }
                    setSavingTahap1(true);
                    try {
                      const res = await fetch("/api/operations", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          kind: "maintenance-tahap1",
                          id: detailTicket.id,
                          photos: tahap1Photos,
                        }),
                      });
                      if (res.ok) {
                        await onRefresh();
                        setDetailTicket({
                          ...detailTicket,
                          tahap1Done: true,
                          tahap1Photos,
                          status: "In Progress",
                          statusKerja: "On Track",
                        });
                        onNotify({
                          type: "success",
                          title: "Tahap 1 Selesai",
                          message: "Pengecekan selesai! Sekarang dapat lanjut ke Tahap 2 (Pengerjaan).",
                        });
                      }
                    } finally {
                      setSavingTahap1(false);
                    }
                  }}
                  className="w-full py-2 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] font-extrabold text-gray-900 cursor-pointer disabled:opacity-60"
                >
                  {savingTahap1 ? "Menyimpan..." : "Selesaikan Tahap 1 & Lanjut Tahap 2"}
                </button>
              )}
            </div>

            {/* TAHAP 2: PENGERJAAN */}
            <div
              className={`border rounded-xl p-4 space-y-2 ${
                detailTicket.tahap1Done
                  ? "border-emerald-200 bg-emerald-50/40"
                  : "border-gray-200 bg-gray-100 opacity-60"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-gray-900">Tahap 2: Pengerjaan</span>
                <span className="text-[10px] font-bold text-gray-600">
                  {detailTicket.tahap1Done ? detailTicket.statusKerja || detailTicket.status : "Terkunci (Selesaikan Tahap 1 dulu)"}
                </span>
              </div>
              {detailTicket.tahap1Done && detailTicket.statusKerja !== "Done" && (
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/operations", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        kind: "maintenance-status",
                        id: detailTicket.id,
                        status: "Done",
                      }),
                    });
                    await onRefresh();
                    setDetailTicket(null);
                    onNotify({
                      type: "success",
                      title: "Work Order Selesai",
                      message: `Work Order ${detailTicket.ticketNo} telah selesai dikerjakan.`,
                    });
                  }}
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer"
                >
                  Selesaikan Pengerjaan (Done)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
