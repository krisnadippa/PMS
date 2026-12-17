"use client";
import React, { useMemo, useState } from "react";
import {
  FinanceReceivable,
  InvoiceRecord,
  MaintenanceTicket,
  OwnerAdmission,
  OwnerSettlement,
  PropertyMaster,
  TenantAdmission,
  UnitMaster,
} from "@/lib/types";
import { PopupState } from "./PopupFeedback";
import { formatDotNumber, parseDotNumber } from "@/lib/currency";
import { SplitDateInput } from "./SplitDateInput";
import {
  generateFinanceInvoicePdfBlob,
  generateRspPdfBlob,
  triggerBlobDownload,
} from "@/lib/pdf-generator";
import { compressAndUploadImage } from "@/lib/image-upload";

interface FinanceViewProps {
  receivables: FinanceReceivable[];
  settlements: OwnerSettlement[];
  properties?: PropertyMaster[];
  units: UnitMaster[];
  admissions: TenantAdmission[];
  ownerAdmissions: OwnerAdmission[];
  tickets: MaintenanceTicket[];
  invoices: InvoiceRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (p: Omit<PopupState, "open">) => void;
}

const formatRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
const parseRp = (s: string) => Number((s || "0").replace(/\D/g, "")) || 0;

function buildWaReminderText(
  stage: "H-7" | "H-3" | "JATUH TEMPO" | "H+1",
  propCode: string,
  unitNo: string,
  opts?: {
    tenantName?: string;
    dueDate?: string;
    sisaTagihan?: number;
    invoiceUrl?: string;
  }
): string {
  const sapaan = opts?.tenantName ? `Hi Kak ${opts.tenantName},` : "Hi Kak,";
  const infoTagihan = [
    `Unit : *${propCode} - ${unitNo}*`,
    opts?.dueDate ? `Jatuh Tempo : *${opts.dueDate}*` : "",
    opts?.sisaTagihan !== undefined ? `Sisa Tagihan : *${formatRp(opts.sisaTagihan)}*` : "",
    opts?.invoiceUrl ? `\n📄 *Lihat & Download Invoice PDF:*\n${opts.invoiceUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  if (stage === "H-7") {
    return `${sapaan}\n\nBerikut adalah pengingat pembayaran sewa (H-7):\n${infoTagihan}\n\nMohon lakukan pembayaran sebelum tanggal jatuh tempo untuk menghindari denda keterlambatan Rp 100.000 (H+1) serta pemutusan sementara listrik & air (biaya aktivasi kembali Rp 150.000).\n\nTerima kasih atas kerja samanya.\n*Have a Good Day!*\n_Familien Haus Living_`;
  }
  if (stage === "H-3") {
    return `${sapaan}\n\nBerikut adalah pengingat pembayaran sewa unit Anda (H-3):\n${infoTagihan}\n\nJika ada kendala atau ketidaknyamanan pada hunian, jangan ragu untuk merekam foto/video dan melaporkannya ke nomor ini.\n\n*Have a Blessed Day!*\n_Familien Haus Living_`;
  }
  if (stage === "JATUH TEMPO") {
    return `${sapaan}\n\nHari ini adalah tanggal *Jatuh Tempo* pembayaran sewa unit Anda:\n${infoTagihan}\n\nDimohon pembayarannya dapat kami terima hari ini ya Kak, untuk menghindari denda Rp 100.000 pada keterlambatan H+1 serta pemutusan sementara listrik & air (biaya aktivasi Rp 150.000).\n\nTerima kasih.\n_Familien Haus Living_`;
  }
  return `${sapaan}\n\nPengingat keterlambatan pembayaran sewa (*H+1*):\n${infoTagihan}\n\n*Pembayaran kami tunggu hari ini maksimal pukul 14.00 WIB.*\n• Jika belum kami terima, denda Rp 100.000 akan diberlakukan (memotong nilai deposit).\n• Serta akan dilakukan pemutusan aliran WE (Listrik & Air) pada unit pukul 14.00 WIB (biaya aktivasi kembali Rp 150.000).\n\n_Familien Haus Living_`;
}

export function FinanceView({
  receivables,
  settlements,
  properties = [],
  units,
  admissions,
  ownerAdmissions,
  tickets,
  invoices,
  onRefresh,
  onNotify,
}: FinanceViewProps) {
  const [tab, setTab] = useState<
    "invoices" | "dsp" | "jtps" | "settlement" | "receivables" | "revenue-report"
  >(
    "invoices"
  );
  const [showCashForm, setShowCashForm] = useState(false);
  const [invProp, setInvProp] = useState("");
  const activeInvProp = properties.some((p) => p.code === invProp)
    ? invProp
    : properties[0]?.code || units[0]?.propertyCode || invProp;
  const [invUnit, setInvUnit] = useState("2/C01/06");
  const [invType, setInvType] = useState<"CSI" | "CSO">("CSI");
  const [invStatus, setInvStatus] = useState<"Open" | "Paid">("Open");
  const [downPayment, setDownPayment] = useState("");
  const [tglDownPayment, setTglDownPayment] = useState("");
  const [fullPayment, setFullPayment] = useState("");
  const [tglFullPayment, setTglFullPayment] = useState("");
  const [dep1, setDep1] = useState("");
  const [tglDep1, setTglDep1] = useState("");
  const [dep2, setDep2] = useState("");
  const [tglDep2, setTglDep2] = useState("");
  const [biayaSewaInv, setBiayaSewaInv] = useState("");
  const [jumlahPeriode, setJumlahPeriode] = useState("1");
  const [fakturBerulang, setFakturBerulang] = useState(false);
  const [reqBiayaOut, setReqBiayaOut] = useState("");
  const [qtyOut, setQtyOut] = useState("1");
  const [hargaSatuanOut, setHargaSatuanOut] = useState("");
  const [editingInvId, setEditingInvId] = useState<string | undefined>(undefined);
  const [savingInv, setSavingInv] = useState(false);
  const [downloadingInvId, setDownloadingInvId] = useState<string | null>(null);
  const [selectedUnitId, setSelectedUnitId] = useState(units[2]?.id || units[0]?.id || "");
  const [periode, setPeriode] = useState("November 2026");
  const [customBruto, setCustomBruto] = useState<string | null>(null);
  const [customFeePct, setCustomFeePct] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [processing, setProcessing] = useState(false);

  // WA Template modal state
  const [waPreview, setWaPreview] = useState<{ unit: string; text: string } | null>(null);

  // Settlement history detail & proof upload state
  const [editingSettlement, setEditingSettlement] = useState<(typeof settlements)[number] | null>(null);
  const [editStlTanggal, setEditStlTanggal] = useState("");
  const [editStlPeriode, setEditStlPeriode] = useState("");
  const [editStlBank, setEditStlBank] = useState("");
  const [editStlCatatan, setEditStlCatatan] = useState("");
  const [editStlBukti, setEditStlBukti] = useState("");
  const [savingStl, setSavingStl] = useState(false);

  const openSettlementDetail = (s: (typeof settlements)[number]) => {
    setEditingSettlement(s);
    setEditStlTanggal(s.tanggalTransfer || "");
    setEditStlPeriode(s.periode || "");
    setEditStlBank(s.bankInfo || "");
    setEditStlCatatan(s.catatanTransfer || "");
    setEditStlBukti(s.buktiTransfer || "");
  };

  const handleBuktiFileChange = async (file: File | null) => {
    if (!file) return;
    try {
      const url = await compressAndUploadImage(file, "familienhaus/bukti-transfer");
      setEditStlBukti(url);
    } catch {
      onNotify({
        type: "error",
        title: "Gagal Upload Foto",
        message: "Gagal mengunggah bukti transfer. Silakan coba lagi.",
      });
    }
  };

  const handleSaveSettlementEdit = async () => {
    if (!editingSettlement) return;
    setSavingStl(true);
    try {
      const res = await fetch("/api/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "update-settlement",
          id: editingSettlement.id,
          tanggalTransfer: editStlTanggal,
          periode: editStlPeriode,
          bankInfo: editStlBank,
          catatanTransfer: editStlCatatan,
          buktiTransfer: editStlBukti,
        }),
      });
      if (res.ok) {
        await onRefresh();
        setEditingSettlement(null);
        onNotify({
          type: "success",
          title: "Riwayat Diperbarui",
          message: "Detail transfer dan bukti pembayaran berhasil disimpan.",
        });
      } else {
        onNotify({
          type: "error",
          title: "Gagal Menyimpan",
          message: "Gagal memperbarui data transfer.",
        });
      }
    } catch {
      onNotify({
        type: "error",
        title: "Koneksi Bermasalah",
        message: "Tidak dapat terhubung ke server.",
      });
    } finally {
      setSavingStl(false);
    }
  };

  const activeUnitId = units.some((u) => u.id === selectedUnitId)
    ? selectedUnitId
    : units[0]?.id || "";
  const selectedUnit = units.find((u) => u.id === activeUnitId);
  const propInfo = properties.find((p) => selectedUnit && p.code === selectedUnit.propertyCode);
  const ownerInfo = ownerAdmissions.find(
    (o) =>
      selectedUnit &&
      o.kodeProperty.trim().toUpperCase() === selectedUnit.propertyCode.trim().toUpperCase() &&
      o.nomorUnit.trim().toLowerCase() === selectedUnit.unitNumber.trim().toLowerCase()
  );
  const tenantAdmForUnit = admissions.find(
    (a) =>
      selectedUnit &&
      a.kodeProperty === selectedUnit.propertyCode &&
      a.nomorProperty === selectedUnit.unitNumber
  );
  const autoBruto = tenantAdmForUnit ? parseRp(tenantAdmForUnit.hargaSewa) : 0;
  const autoFeePct = ownerInfo?.managementFeePct ?? 20;
  const effectiveBrutoStr = customBruto !== null ? customBruto : formatDotNumber(autoBruto);
  const effectiveFeeStr = customFeePct !== null ? customFeePct : String(autoFeePct);
  const effectiveBruto = parseDotNumber(effectiveBrutoStr);
  const effectiveFeePct = Math.max(0, Number(effectiveFeeStr) || 0);

  // Otomatis tarik semua Piutang/Biaya Maintenance & Additional untuk unit ini yang BELUM dipotong
  const uncollectedOwnerCharges = !selectedUnit
    ? []
    : receivables.filter(
        (r) =>
          r.status === "Unpaid (Piutang)" &&
          r.chargeTo === "Owner" &&
          r.kodeProperty === selectedUnit.propertyCode &&
          r.nomorUnit === selectedUnit.unitNumber
      );

  const tenantAdmissionForUnit = admissions.find(
    (a) =>
      selectedUnit &&
      a.kodeProperty === selectedUnit.propertyCode &&
      a.nomorProperty === selectedUnit.unitNumber
  );

  const brutoNum = effectiveBruto;
  const mgmtFeeNum = Math.round((brutoNum * effectiveFeePct) / 100);
  const iplDeduction = selectedUnit?.ipl ?? 420375;
  const totalMaintenanceDeduction = uncollectedOwnerCharges
    .filter((r) => r.sumber === "Maintenance & Logistic")
    .reduce((s, r) => s + r.nominal, 0);
  const totalOtherDeduction = uncollectedOwnerCharges
    .filter((r) => r.sumber !== "Maintenance & Logistic")
    .reduce((s, r) => s + r.nominal, 0);

  const netTransfer = Math.max(
    0,
    brutoNum - mgmtFeeNum - iplDeduction - totalMaintenanceDeduction - totalOtherDeduction
  );

  // Data DSP Monitor Mingguan (gabungan dari Unit, Admission, Owner, dan Piutang Maintenance)
  const dspRows = useMemo(() => {
    return units
      .filter((u) => u.status === "Active" || u.status === "Booking")
      .map((u, idx) => {
        const adm = admissions.find(
          (a) =>
            a.kodeProperty.trim().toUpperCase() === u.propertyCode.trim().toUpperCase() &&
            a.nomorProperty.trim().toLowerCase() === u.unitNumber.trim().toLowerCase()
        );
        const own = ownerAdmissions.find(
          (o) =>
            o.kodeProperty.trim().toUpperCase() === u.propertyCode.trim().toUpperCase() &&
            o.nomorUnit.trim().toLowerCase() === u.unitNumber.trim().toLowerCase()
        );
        const jtps = adm ? parseRp(adm.hargaSewa) : 3500000;
        const feeRatio = (own?.managementFeePct ?? 20) / 100;
        const rev = Math.round(jtps * feeRatio);
        const dealOwner = jtps - rev;
        const ipl = u.ipl ?? 420375;
        const weOwner = 0;
        const perbaikan = receivables
          .filter(
            (r) =>
              r.kodeProperty === u.propertyCode &&
              r.nomorUnit === u.unitNumber &&
              r.chargeTo === "Owner" &&
              r.status === "Unpaid (Piutang)"
          )
          .reduce((s, r) => s + r.nominal, 0);
        const sfp = 0;
        const dspNet = Math.max(0, dealOwner - ipl - weOwner - perbaikan - sfp);
        const isSettled = settlements.some(
          (s) => s.kodeProperty === u.propertyCode && s.nomorUnit === u.unitNumber
        );

        return {
          no: idx + 1,
          unitId: u.id,
          propertyCode: u.propertyCode,
          unitNumber: u.unitNumber,
          tenantName: adm?.nama || "-",
          ownerName: own?.namaOwner || u.ownerName || "Pemilik Unit",
          jtps,
          dealOwner,
          ipl,
          weOwner,
          rev,
          perbaikan,
          sfp,
          dspNet,
          status: isSettled ? "DONE" : perbaikan > 0 ? "NEED ACTION" : "ON PROSES",
        };
      });
  }, [units, admissions, ownerAdmissions, receivables, settlements]);

  const dspTotals = useMemo(() => {
    const jtps = dspRows.reduce((s, r) => s + r.jtps, 0);
    const rev = dspRows.reduce((s, r) => s + r.rev, 0);
    const ipl = dspRows.reduce((s, r) => s + r.ipl, 0);
    const perbaikan = dspRows.reduce((s, r) => s + r.perbaikan, 0);
    const dsp = dspRows.reduce((s, r) => s + r.dspNet, 0);
    const benchmark20 = Math.round(jtps * 0.2);
    const diffBenchmark = rev - benchmark20;
    return { jtps, rev, ipl, perbaikan, dsp, benchmark20, diffBenchmark };
  }, [dspRows]);

  const handleProcessSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUnit) return;
    setProcessing(true);
    setFeedback("");
    try {
      const res = await fetch("/api/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "process-settlement",
          periode,
          ownerName: ownerInfo?.namaOwner || selectedUnit.ownerName || propInfo?.ownerName || "Pemilik Unit",
          kodeProperty: selectedUnit.propertyCode,
          nomorUnit: selectedUnit.unitNumber,
          bankInfo:
            (ownerInfo ? `${ownerInfo.bankName} - ${ownerInfo.noRekening}` : "") ||
            selectedUnit.ownerRekening ||
            propInfo?.noRekening ||
            "Belum ada rekening",
          pendapatanBruto: brutoNum,
          managementFee: mgmtFeeNum,
          receivableIds: uncollectedOwnerCharges.map((r) => r.id),
        }),
      });
      if (res.ok) {
        await onRefresh();
        onNotify({
          type: "success",
          title: "Final Settlement Berhasil",
          message: `Net Transfer ${formatRp(netTransfer)} dicatat & ${uncollectedOwnerCharges.length} item biaya maintenance/piutang otomatis ditandai sudah terpotong.`,
        });
      } else {
        onNotify({ type: "error", title: "Gagal", message: "Gagal memproses Final Settlement." });
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleMarkPaid = async (id: string) => {
    await fetch("/api/finance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "mark-paid", id }),
    });
    await onRefresh();
  };

  const totalUnpaid = receivables
    .filter((r) => r.status === "Unpaid (Piutang)")
    .reduce((s, r) => s + r.nominal, 0);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-gray-900">
            Finance — DSP Monitor Mingguan, JTPS & Settlement Owner
          </h2>
          <p className="text-xs text-gray-500">
            Total Piutang Belum Tertagih / Belum Terpotong:{" "}
            <strong className="text-red-600">{formatRp(totalUnpaid)}</strong> •{" "}
            <span>Work Order Maintenance Tercatat: <strong>{tickets.length}</strong></span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("invoices");
              setShowCashForm(false);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "invoices" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Invoice Tracking ({invoices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("dsp")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "dsp" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            DSP Monitor Mingguan
          </button>
          <button
            type="button"
            onClick={() => setTab("jtps")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "jtps" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            JTPS Tracking & WA Reminder
          </button>
          <button
            type="button"
            onClick={() => setTab("settlement")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "settlement" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Final Transfer Owner ({settlements.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("receivables")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "receivables" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Daftar Piutang ({receivables.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("revenue-report")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "revenue-report" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Laporan Revenue
          </button>
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
          {feedback}
        </div>
      )}

      {/* TAB 0: INVOICE TRACKING (Page 14) & CASH IN / CASH OUT (Page 15) */}
      {tab === "invoices" && (
        showCashForm ? (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 mb-0.5">
                    Kode Property
                  </label>
                  <select
                    value={activeInvProp}
                    onChange={(e) => setInvProp(e.target.value)}
                    className="h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                  >
                    {(properties.length > 0
                      ? properties.map((p) => p.code)
                      : Array.from(new Set(units.map((u) => u.propertyCode)))
                    ).map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 mb-0.5">
                    Nomor Property
                  </label>
                  <select
                    value={invUnit}
                    onChange={(e) => setInvUnit(e.target.value)}
                    className="h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                  >
                    {units
                      .filter((u) => u.propertyCode === invProp)
                      .map((u) => (
                        <option key={u.id} value={u.unitNumber}>
                          {u.unitNumber}
                        </option>
                      ))}
                    <option value="2/C01/06">2/C01/06</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 mb-0.5">
                    Status
                  </label>
                  <select
                    value={invStatus}
                    onChange={(e) => setInvStatus(e.target.value as "Open" | "Paid")}
                    className="h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                  >
                    <option value="Open">Open</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCashForm(false)}
                className="px-4 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
              >
                Kembali ke Invoice Tracking
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInvType("CSI")}
                className={`px-6 py-2 rounded-full text-xs font-extrabold border cursor-pointer transition-colors ${
                  invType === "CSI"
                    ? "bg-[#CFE4FF] border-[#5B9BD5] text-gray-900 shadow-xs"
                    : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                }`}
              >
                Cash In (Pemasukan)
              </button>
              <button
                type="button"
                onClick={() => setInvType("CSO")}
                className={`px-6 py-2 rounded-full text-xs font-extrabold border cursor-pointer transition-colors ${
                  invType === "CSO"
                    ? "bg-[#FED7AA] border-[#F97316] text-gray-900 shadow-xs"
                    : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                }`}
              >
                Cash Out (Pengeluaran)
              </button>
            </div>

            <div>
              {/* Cash In Panel (Full Width when CSI) */}
              {invType === "CSI" && (
              <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-5">
                {/* Paid Block */}
                <div className="border border-gray-200 rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-extrabold text-gray-800 border-b border-gray-100 pb-2">
                    1. Pembayaran Sewa (Paid)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start text-xs">
                    <div>
                      <p className="font-bold text-[11px] text-gray-600 mb-1">Down Payment</p>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-gray-500">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={downPayment}
                          onChange={(e) => setDownPayment(formatDotNumber(e.target.value))}
                          placeholder="0"
                          className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        />
                      </div>
                      <p className="font-bold text-[11px] text-gray-600 mt-2.5 mb-1">Tgl. Down Payment</p>
                      <SplitDateInput value={tglDownPayment} onChange={setTglDownPayment} />
                    </div>

                    <div>
                      <p className="font-bold text-[11px] text-gray-600 mb-1">Full Payment</p>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-gray-500">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={fullPayment}
                          onChange={(e) => setFullPayment(formatDotNumber(e.target.value))}
                          placeholder="0"
                          className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        />
                      </div>
                      <p className="font-bold text-[11px] text-gray-600 mt-2.5 mb-1">Tgl. Full Payment</p>
                      <SplitDateInput value={tglFullPayment} onChange={setTglFullPayment} />
                    </div>

                    <div className="bg-emerald-50/70 rounded-xl p-4 text-center border border-emerald-200 h-full flex flex-col justify-center">
                      <p className="text-[11px] font-bold text-emerald-800">Total Paid</p>
                      <p className="text-base font-extrabold text-emerald-900 mt-1">
                        {formatRp(parseDotNumber(downPayment) + parseDotNumber(fullPayment))}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Deposit Block */}
                <div className="border border-gray-200 rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-extrabold text-gray-800 border-b border-gray-100 pb-2">
                    2. Uang Jaminan (Deposit)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start text-xs">
                    <div>
                      <p className="font-bold text-[11px] text-gray-600 mb-1">Deposit Term 1</p>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-gray-500">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={dep1}
                          onChange={(e) => setDep1(formatDotNumber(e.target.value))}
                          placeholder="0"
                          className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        />
                      </div>
                      <p className="font-bold text-[11px] text-gray-600 mt-2.5 mb-1">Tgl. Deposit Term 1</p>
                      <SplitDateInput value={tglDep1} onChange={setTglDep1} />
                    </div>

                    <div>
                      <p className="font-bold text-[11px] text-gray-600 mb-1">Deposit Term 2</p>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-gray-500">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={dep2}
                          onChange={(e) => setDep2(formatDotNumber(e.target.value))}
                          placeholder="0"
                          className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        />
                      </div>
                      <p className="font-bold text-[11px] text-gray-600 mt-2.5 mb-1">Tgl. Deposit Term 2</p>
                      <SplitDateInput value={tglDep2} onChange={setTglDep2} />
                    </div>

                    <div className="bg-gray-50 rounded-xl p-4 text-center border border-gray-200 h-full flex flex-col justify-center">
                      <p className="text-[11px] font-bold text-gray-600">Total Deposit</p>
                      <p className="text-base font-extrabold text-gray-900 mt-1">
                        {formatRp(parseDotNumber(dep1) + parseDotNumber(dep2))}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Sewa Block */}
                <div className="border border-gray-200 rounded-2xl p-3.5 text-xs space-y-2.5">
                  <div className="grid grid-cols-3 gap-2 items-center">
                    <div>
                      <p className="font-bold text-[11px] mb-1">Biaya Sewa</p>
                      <div className="flex items-center gap-1">
                        <span className="font-bold">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={biayaSewaInv}
                          onChange={(e) => setBiayaSewaInv(formatDotNumber(e.target.value))}
                          placeholder="Ketik"
                          className="w-full h-7 px-2 rounded bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        />
                      </div>
                    </div>
                    <div>
                      <p className="font-bold text-[11px] mb-1">Jumlah Periode</p>
                      <select
                        value={jumlahPeriode}
                        onChange={(e) => setJumlahPeriode(e.target.value)}
                        className="w-full h-7 px-2 rounded bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                      >
                        <option value="1">1</option>
                        <option value="3">3</option>
                        <option value="6">6</option>
                        <option value="12">12</option>
                      </select>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-2.5 text-center border border-gray-100">
                      <p className="text-[11px] font-bold text-gray-600">Total Sewa</p>
                      <p className="text-xs font-extrabold text-gray-900 mt-1">
                        {formatRp(parseDotNumber(biayaSewaInv) * Number(jumlahPeriode || 1))}
                      </p>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] font-bold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fakturBerulang}
                      onChange={(e) => setFakturBerulang(e.target.checked)}
                    />
                    Faktur Berulang Sesuai Kontrak
                  </label>

                  {/* Ringkasan Tagihan & Sisa Bayar */}
                  {(() => {
                    const totalTagihanIn =
                      parseDotNumber(dep1) +
                      parseDotNumber(dep2) +
                      parseDotNumber(biayaSewaInv) * Number(jumlahPeriode || 1);
                    const totalPaidIn =
                      parseDotNumber(downPayment) + parseDotNumber(fullPayment);
                    const sisaIn =
                      invStatus === "Paid" ? 0 : Math.max(0, totalTagihanIn - totalPaidIn);
                    return (
                      <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5 space-y-2 text-xs">
                        <div className="flex justify-between text-gray-600">
                          <span>Total Tagihan (Sewa + Deposit)</span>
                          <span className="font-bold text-gray-900">{formatRp(totalTagihanIn)}</span>
                        </div>
                        <div className="flex justify-between text-emerald-700">
                          <span>Sudah Terbayar (DP + Full)</span>
                          <span className="font-bold">{formatRp(totalPaidIn)}</span>
                        </div>
                        <div className="flex justify-between items-center pt-1.5 border-t border-blue-200">
                          <span className="font-extrabold text-gray-900">Sisa Harus Dibayar</span>
                          <span
                            className={`text-sm font-extrabold ${
                              sisaIn > 0 ? "text-red-600" : "text-emerald-700"
                            }`}
                          >
                            {formatRp(sisaIn)}
                          </span>
                        </div>
                        {sisaIn > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const sisaAfterDp = Math.max(
                                0,
                                totalTagihanIn - parseDotNumber(downPayment)
                              );
                              setFullPayment(formatDotNumber(sisaAfterDp));
                              setTglFullPayment(new Date().toISOString().slice(0, 10));
                              setInvStatus("Paid");
                            }}
                            className="w-full py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Bayar Lunas Sisa ({formatRp(sisaIn)})
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
              )}

              {/* Cash Out Panel (Full Width when CSO) */}
              {invType === "CSO" && (
              <div className="bg-white rounded-3xl border border-gray-200 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setInvType("CSO")}
                      className={`px-8 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer ${
                        invType === "CSO"
                          ? "bg-[#FED7AA] border-[#F97316] text-gray-900"
                          : "bg-gray-100 border-gray-200 text-gray-600"
                      }`}
                    >
                      Cash Out
                    </button>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-800 mb-1">
                        Req. Biaya
                      </label>
                      <input
                        type="text"
                        value={reqBiayaOut}
                        onChange={(e) => setReqBiayaOut(e.target.value)}
                        placeholder="Ketik keterangan biaya keluar (DSP / IPL / Perbaikan)"
                        className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-800 mb-1">
                          Jumlah
                        </label>
                        <select
                          value={qtyOut}
                          onChange={(e) => setQtyOut(e.target.value)}
                          className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        >
                          <option value="1">1</option>
                          <option value="2">2</option>
                          <option value="3">3</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-800 mb-1">
                          Harga / Satuan (Rp)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={hargaSatuanOut}
                          onChange={(e) => setHargaSatuanOut(formatDotNumber(e.target.value))}
                          placeholder="Ketik"
                          className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        />
                      </div>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex justify-between items-center">
                      <span className="font-bold text-amber-900">Total Cash Out:</span>
                      <span className="font-extrabold text-amber-900">
                        {formatRp(parseDotNumber(hargaSatuanOut) * Number(qtyOut || 1))}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              )}
            </div>

            <button
              type="button"
              disabled={savingInv}
              onClick={async () => {
                if (savingInv) return;
                setSavingInv(true);
                try {
                const totalIn =
                  parseDotNumber(dep1) +
                  parseDotNumber(dep2) +
                  parseDotNumber(biayaSewaInv) * Number(jumlahPeriode || 1);
                const totalOut =
                  parseDotNumber(hargaSatuanOut) * Number(qtyOut || 1);
                const jumlahTagihan = invType === "CSI" ? totalIn : totalOut;
                const paid = parseDotNumber(downPayment) + parseDotNumber(fullPayment);
                const sisaTagihan =
                  invStatus === "Paid"
                    ? 0
                    : Math.max(0, jumlahTagihan - (invType === "CSI" ? paid : 0));

                const res = await fetch("/api/finance", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    kind: "invoice-save",
                    invoice: {
                      id: editingInvId,
                      tanggalInvoice: new Date().toISOString().slice(0, 10),
                      kodeProperty: invProp,
                      nomorProperty: invUnit,
                      typeInvoice: invType,
                      status: invStatus,
                      jatuhTempo:
                        admissions.find(
                          (a) => a.kodeProperty === invProp && a.nomorProperty === invUnit
                        )?.tanggalCheckIn ||
                        invoices.find((i) => i.id === editingInvId)?.jatuhTempo ||
                        new Date().toISOString().slice(0, 10),
                      jumlahTagihan,
                      sisaTagihan,
                      downPayment: parseDotNumber(downPayment),
                      tglDownPayment,
                      fullPayment: parseDotNumber(fullPayment),
                      tglFullPayment,
                      depositTerm1: parseDotNumber(dep1),
                      tglDepositTerm1: tglDep1,
                      depositTerm2: parseDotNumber(dep2),
                      tglDepositTerm2: tglDep2,
                      biayaSewa: parseDotNumber(biayaSewaInv),
                      jumlahPeriode: Number(jumlahPeriode || 1),
                      fakturBerulang,
                      reqBiaya: reqBiayaOut,
                      qtyOut: Number(qtyOut || 1),
                      hargaSatuanOut: parseDotNumber(hargaSatuanOut),
                    },
                  }),
                });
                if (res.ok) {
                  await onRefresh();
                  setShowCashForm(false);
                  setEditingInvId(undefined);
                  onNotify({
                    type: "success",
                    title: "Invoice Disimpan",
                    message: "Data Cash In / Cash Out berhasil disimpan ke Invoice Tracking.",
                  });
                }
                } finally {
                  setSavingInv(false);
                }
              }}
              className="w-full py-3 rounded-2xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-extrabold text-gray-900 cursor-pointer shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {savingInv ? "Menyimpan Invoice..." : `Simpan Invoice (${invType})`}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-gray-900">Invoice Tracking</h3>
                <button
                  type="button"
                  onClick={() => {
                    setEditingInvId(undefined);
                    setDownPayment("");
                    setFullPayment("");
                    setDep1("");
                    setDep2("");
                    setBiayaSewaInv("");
                    setHargaSatuanOut("");
                    setShowCashForm(true);
                  }}
                  className="px-4 py-1.5 rounded-full bg-[#F5B014] hover:bg-[#E09F0D] text-xs font-extrabold text-gray-900 cursor-pointer shadow-xs"
                >
                  + Add New Invoice
                </button>
              </div>

              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-700">
                  <tr>
                    <th className="p-3 font-bold">Nomor Invoice</th>
                    <th className="p-3 font-bold">Property</th>
                    <th className="p-3 font-bold">Nomor Property</th>
                    <th className="p-3 font-bold">Status</th>
                    <th className="p-3 font-bold">Jatuh Tempo</th>
                    <th className="p-3 font-bold">Jumlah Tagihan</th>
                    <th className="p-3 font-bold">Terbayar</th>
                    <th className="p-3 font-bold">Sisa Tagihan</th>
                    <th className="p-3 font-bold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoices.map((inv) => {
                    const computedTagihan =
                      inv.typeInvoice === "CSI" && inv.biayaSewa
                        ? inv.biayaSewa * (inv.jumlahPeriode || 1) +
                          (inv.depositTerm1 || 0) +
                          (inv.depositTerm2 || 0)
                        : inv.jumlahTagihan;
                    const computedTerbayar =
                      inv.typeInvoice === "CSI"
                        ? (inv.downPayment || 0) + (inv.fullPayment || 0)
                        : Math.max(0, computedTagihan - inv.sisaTagihan);
                    const computedSisa =
                      inv.status === "Paid" ? 0 : Math.max(0, computedTagihan - computedTerbayar);
                    return (
                    <tr
                      key={inv.id}
                      className={inv.typeInvoice === "CSI" ? "bg-[#EFF6FF]/60" : "bg-white"}
                    >
                      <td className="p-3 font-extrabold">{inv.nomorInvoice}</td>
                      <td className="p-3 font-bold">{inv.kodeProperty}</td>
                      <td className="p-3 font-bold text-gray-900">{inv.nomorProperty}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            inv.status === "Paid"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="p-3">{inv.jatuhTempo}</td>
                      <td className="p-3 font-bold">{formatRp(computedTagihan)}</td>
                      <td className="p-3 font-bold text-emerald-700">
                        {formatRp(computedTerbayar)}
                      </td>
                      <td className="p-3 font-bold">{formatRp(computedSisa)}</td>
                      <td className="p-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingInvId(inv.id);
                              setInvProp(inv.kodeProperty);
                              setInvUnit(inv.nomorProperty);
                              setInvType(inv.typeInvoice);
                              setInvStatus(inv.status);
                              setDownPayment(inv.downPayment ? formatDotNumber(inv.downPayment) : "");
                              setTglDownPayment(inv.tglDownPayment || "");
                              setFullPayment(inv.fullPayment ? formatDotNumber(inv.fullPayment) : "");
                              setTglFullPayment(inv.tglFullPayment || "");
                              const matchedAdm = admissions.find(
                                (a) =>
                                  a.kodeProperty === inv.kodeProperty &&
                                  a.nomorProperty === inv.nomorProperty
                              );
                              setDep1(
                                inv.depositTerm1
                                  ? formatDotNumber(inv.depositTerm1)
                                  : matchedAdm?.depositSewa
                                  ? formatDotNumber(matchedAdm.depositSewa)
                                  : ""
                              );
                              setTglDep1(inv.tglDepositTerm1 || matchedAdm?.tanggalDeposit || "");
                              setDep2(
                                inv.depositTerm2
                                  ? formatDotNumber(inv.depositTerm2)
                                  : matchedAdm?.depositSewaTermin2
                                  ? formatDotNumber(matchedAdm.depositSewaTermin2)
                                  : ""
                              );
                              setTglDep2(inv.tglDepositTerm2 || matchedAdm?.tanggalDepositTermin2 || "");
                              setBiayaSewaInv(
                                inv.biayaSewa
                                  ? formatDotNumber(inv.biayaSewa)
                                  : matchedAdm?.hargaSewa
                                  ? formatDotNumber(matchedAdm.hargaSewa)
                                  : ""
                              );
                              setShowCashForm(true);
                            }}
                            className="px-3.5 py-1 rounded-full bg-[#FFD66B] hover:bg-[#F5B014] border border-[#E0A100] text-[11px] font-bold text-gray-900 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingInvId(inv.id);
                              setInvProp(inv.kodeProperty);
                              setInvUnit(inv.nomorProperty);
                              setInvType(inv.typeInvoice);
                              setInvStatus(inv.status);
                              setDownPayment(inv.downPayment ? formatDotNumber(inv.downPayment) : "");
                              setTglDownPayment(inv.tglDownPayment || "");
                              setFullPayment(inv.fullPayment ? formatDotNumber(inv.fullPayment) : "");
                              setTglFullPayment(inv.tglFullPayment || "");
                              const matchedAdm = admissions.find(
                                (a) =>
                                  a.kodeProperty === inv.kodeProperty &&
                                  a.nomorProperty === inv.nomorProperty
                              );
                              setDep1(
                                inv.depositTerm1
                                  ? formatDotNumber(inv.depositTerm1)
                                  : matchedAdm?.depositSewa
                                  ? formatDotNumber(matchedAdm.depositSewa)
                                  : ""
                              );
                              setTglDep1(inv.tglDepositTerm1 || matchedAdm?.tanggalDeposit || "");
                              setDep2(
                                inv.depositTerm2
                                  ? formatDotNumber(inv.depositTerm2)
                                  : matchedAdm?.depositSewaTermin2
                                  ? formatDotNumber(matchedAdm.depositSewaTermin2)
                                  : ""
                              );
                              setTglDep2(inv.tglDepositTerm2 || matchedAdm?.tanggalDepositTermin2 || "");
                              setBiayaSewaInv(
                                inv.biayaSewa
                                  ? formatDotNumber(inv.biayaSewa)
                                  : matchedAdm?.hargaSewa
                                  ? formatDotNumber(matchedAdm.hargaSewa)
                                  : ""
                              );
                              setShowCashForm(true);
                            }}
                            className="px-3.5 py-1 rounded-full bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-[11px] font-bold text-gray-900 cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            disabled={downloadingInvId === inv.id}
                            onClick={async () => {
                              setDownloadingInvId(inv.id);
                              try {
                              let logoBytes: Uint8Array | null = null;
                              try {
                                const res = await fetch("/logo-familien.jpg");
                                if (res.ok) {
                                  logoBytes = new Uint8Array(await res.arrayBuffer());
                                }
                              } catch {
                                logoBytes = null;
                              }
                              const matchedAdm = admissions.find(
                                (a) =>
                                  a.kodeProperty === inv.kodeProperty &&
                                  a.nomorProperty === inv.nomorProperty
                              );
                              const sewaTotal =
                                (inv.biayaSewa || 0) * (inv.jumlahPeriode || 1);
                              const depTotal =
                                (inv.depositTerm1 || 0) + (inv.depositTerm2 || 0);
                              const blob = generateFinanceInvoicePdfBlob(
                                {
                                  nomorInvoice: inv.nomorInvoice,
                                  tanggalInvoice: inv.tanggalInvoice,
                                  jatuhTempo: inv.jatuhTempo,
                                  kodeProperty: inv.kodeProperty,
                                  nomorProperty: inv.nomorProperty,
                                  namaPenghuni: matchedAdm?.nama || "-",
                                  deskripsi:
                                    inv.typeInvoice === "CSI"
                                      ? `Tagihan Sewa & Deposit Unit ${inv.kodeProperty} - ${inv.nomorProperty}`
                                      : `Pengeluaran: ${inv.reqBiaya || "Operasional Unit"}`,
                                  jumlahPeriode: inv.jumlahPeriode || 1,
                                  sewaFormatted: formatRp(sewaTotal),
                                  depositFormatted: formatRp(depTotal),
                                  totalTagihanFormatted: formatRp(computedTagihan),
                                  dpFormatted: formatRp(inv.downPayment || 0),
                                  fullPaymentFormatted: formatRp(inv.fullPayment || 0),
                                  terbayarFormatted: formatRp(computedTerbayar),
                                  sisaFormatted: formatRp(computedSisa),
                                  status: inv.status,
                                },
                                logoBytes
                              );
                              triggerBlobDownload(blob, `Invoice-${inv.nomorInvoice}.pdf`);
                              onNotify({
                                type: "success",
                                title: "Invoice Diunduh",
                                message: `Invoice ${inv.nomorInvoice} berhasil diunduh.`,
                              });
                              } finally {
                                setDownloadingInvId(null);
                              }
                            }}
                            className="px-3 py-1 rounded-full bg-[#E0F2FE] hover:bg-[#BAE6FD] border border-[#38BDF8] text-[11px] font-bold text-gray-900 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {downloadingInvId === inv.id ? "..." : "PDF"}
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* TAB 1: DSP MONITOR MINGGUAN (Sesuai Sheet PDF) */}
      {tab === "dsp" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
            <div className="bg-[#FFF2CC] px-4 py-2.5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-gray-900">
                DASHBOARD PENGHITUNGAN DISTRIBUSI SEWA PROPERTI - DSP & IPL
              </span>
              <span className="text-[11px] font-bold text-gray-700">
                Otomatis terhubung ke Maintenance & Logistic (Kolom Perbaikan & Lainnya)
              </span>
            </div>

            <table className="w-full text-left text-[11px]">
              <thead className="bg-gray-100 border-b border-gray-200 text-gray-700">
                <tr>
                  <th className="p-2.5 font-bold">NO</th>
                  <th className="p-2.5 font-bold">NO. PROPERTI</th>
                  <th className="p-2.5 font-bold">JTPS (Bruto)</th>
                  <th className="p-2.5 font-bold">DEAL OWNER</th>
                  <th className="p-2.5 font-bold">IPL</th>
                  <th className="p-2.5 font-bold">REV (FHL)</th>
                  <th className="p-2.5 font-bold text-red-700">PERBAIKAN & LAINNYA</th>
                  <th className="p-2.5 font-bold text-emerald-800">DSP (Net Owner)</th>
                  <th className="p-2.5 font-bold">STATUS</th>
                  <th className="p-2.5 font-bold">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {dspRows.map((r) => (
                  <tr key={r.unitId} className="hover:bg-gray-50">
                    <td className="p-2.5 font-bold">{r.no}</td>
                    <td className="p-2.5 font-extrabold text-gray-900">
                      {r.propertyCode} {r.unitNumber}
                      <div className="text-[10px] font-normal text-gray-500">{r.ownerName}</div>
                    </td>
                    <td className="p-2.5 font-semibold">{formatRp(r.jtps)}</td>
                    <td className="p-2.5 font-semibold">{formatRp(r.dealOwner)}</td>
                    <td className="p-2.5">{formatRp(r.ipl)}</td>
                    <td className="p-2.5 font-bold text-blue-700">{formatRp(r.rev)}</td>
                    <td className="p-2.5 font-bold text-red-600">
                      {r.perbaikan > 0 ? `- ${formatRp(r.perbaikan)}` : "Rp 0"}
                    </td>
                    <td className="p-2.5 font-extrabold text-emerald-700 bg-emerald-50/40">
                      {formatRp(r.dspNet)}
                    </td>
                    <td className="p-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                          r.status === "DONE"
                            ? "bg-emerald-500 text-white"
                            : r.status === "NEED ACTION"
                            ? "bg-yellow-400 text-gray-900"
                            : "bg-sky-400 text-white"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="p-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUnitId(r.unitId);
                          setCustomBruto(null);
                          setCustomFeePct(null);
                          setTab("settlement");
                        }}
                        className="px-2.5 py-1 rounded bg-[#F5B014] hover:bg-[#E09F0D] text-[10px] font-bold text-gray-900 cursor-pointer"
                      >
                        Proses DSP
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 border-t-2 border-gray-200 font-extrabold text-xs">
                <tr>
                  <td colSpan={2} className="p-2.5">
                    TOTAL MINGGUAN
                  </td>
                  <td className="p-2.5">{formatRp(dspTotals.jtps)}</td>
                  <td className="p-2.5">-</td>
                  <td className="p-2.5">{formatRp(dspTotals.ipl)}</td>
                  <td className="p-2.5 text-blue-700">{formatRp(dspTotals.rev)}</td>
                  <td className="p-2.5 text-red-600">{formatRp(dspTotals.perbaikan)}</td>
                  <td className="p-2.5 text-emerald-700">{formatRp(dspTotals.dsp)}</td>
                  <td colSpan={2} className="p-2.5"></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Benchmark 20% & Rekap Dana Keluar (Sesuai Sheet PDF) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-gray-200 text-xs space-y-2">
              <h4 className="font-extrabold text-gray-900">Benchmark Revenue 20%</h4>
              <div className="flex justify-between">
                <span className="text-gray-600">Minimum 20% dari Total JTPS:</span>
                <strong>{formatRp(dspTotals.benchmark20)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Revenue (REV) Tercapai:</span>
                <strong className="text-blue-700">{formatRp(dspTotals.rev)}</strong>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-gray-100">
                <span className="font-bold">
                  {dspTotals.diffBenchmark >= 0 ? "Surplus / Tercapai:" : "Defisit / Tidak Tercapai:"}
                </span>
                <strong
                  className={
                    dspTotals.diffBenchmark >= 0 ? "text-emerald-700" : "text-red-600"
                  }
                >
                  {formatRp(dspTotals.diffBenchmark)}
                </strong>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-200 text-xs space-y-1.5">
              <h4 className="font-extrabold text-gray-900">
                Rekap Dana Keluar (Proses DSP Mingguan)
              </h4>
              <div className="flex justify-between">
                <span>DSP Properti (Net ke Owner):</span>
                <strong>{formatRp(dspTotals.dsp)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Revenue Properti (FHL):</span>
                <strong>{formatRp(dspTotals.rev)}</strong>
              </div>
              <div className="flex justify-between text-red-600">
                <span>RAUM (Potongan Perbaikan & Material):</span>
                <strong>{formatRp(dspTotals.perbaikan)}</strong>
              </div>
              <div className="flex justify-between">
                <span>IPL Properti:</span>
                <strong>{formatRp(dspTotals.ipl)}</strong>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-gray-200 font-extrabold text-sm">
                <span>TOTAL DANA KELUAR:</span>
                <span>
                  {formatRp(
                    dspTotals.dsp + dspTotals.rev + dspTotals.perbaikan + dspTotals.ipl
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: JTPS TRACKING & TEMPLATE WA REMINDER */}
      {tab === "jtps" && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <div className="bg-[#E1EBF6] px-4 py-2.5 border-b border-gray-200 flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#1E3A5F]">
              JTPS TRACKING & PENAGIHAN SEWA (AUTO TEMPLATE REMINDER H-7 / H-3 / JATUH TEMPO / H+1)
            </span>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
              <tr>
                <th className="p-3 font-bold">Apt / Unit</th>
                <th className="p-3 font-bold">Status</th>
                <th className="p-3 font-bold">Nama Penyewa</th>
                <th className="p-3 font-bold">Harga Sewa / Sisa</th>
                <th className="p-3 font-bold">Periode Bayar</th>
                <th className="p-3 font-bold">Jatuh Tempo</th>
                <th className="p-3 font-bold">Kirim WA Reminder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(() => {
                const norm = (v?: string) => (v || "").trim().toLowerCase();
                const jtpsRows = units
                  .map((u) => {
                    const adm = admissions.find(
                      (a) =>
                        norm(a.kodeProperty) === norm(u.propertyCode) &&
                        norm(a.nomorProperty) === norm(u.unitNumber)
                    );
                    if (!adm) return null;

                    const matchedInv =
                      invoices.find(
                        (inv) =>
                          norm(inv.kodeProperty) === norm(u.propertyCode) &&
                          norm(inv.nomorProperty) === norm(u.unitNumber) &&
                          inv.typeInvoice === "CSI"
                      ) ||
                      invoices.find(
                        (inv) =>
                          norm(inv.kodeProperty) === norm(u.propertyCode) &&
                          norm(inv.nomorProperty) === norm(u.unitNumber)
                      );

                    const invTagihan =
                      matchedInv && matchedInv.biayaSewa
                        ? matchedInv.biayaSewa * (matchedInv.jumlahPeriode || 1) +
                          (matchedInv.depositTerm1 || 0) +
                          (matchedInv.depositTerm2 || 0)
                        : matchedInv?.jumlahTagihan;
                    const invPaid = matchedInv
                      ? (matchedInv.downPayment || 0) + (matchedInv.fullPayment || 0)
                      : 0;
                    const invSisa =
                      matchedInv && invTagihan !== undefined
                        ? matchedInv.status === "Paid"
                          ? 0
                          : Math.max(0, invTagihan - invPaid)
                        : parseRp(adm.hargaSewa);
                    const isPaid =
                      matchedInv !== undefined &&
                      (matchedInv.status === "Paid" || invSisa <= 0);

                    if (isPaid) return null;

                    const dueDateStr =
                      matchedInv?.jatuhTempo || adm.tanggalSelesaiKontrak || adm.tanggalCheckIn || "";
                    const todayStr = new Date().toISOString().slice(0, 10);
                    const diffDays = dueDateStr
                      ? Math.round(
                          (new Date(`${dueDateStr}T00:00:00`).getTime() -
                            new Date(`${todayStr}T00:00:00`).getTime()) /
                            86400000
                        )
                      : null;

                    return { u, adm, matchedInv, invSisa, dueDateStr, diffDays };
                  })
                  .filter((row): row is NonNullable<typeof row> => row !== null);

                if (jtpsRows.length === 0) {
                  return (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-gray-500 font-semibold">
                        Tidak ada tagihan penyewa yang belum dibayar saat ini.
                      </td>
                    </tr>
                  );
                }

                return jtpsRows.map(({ u, adm, matchedInv, invSisa, dueDateStr, diffDays }) => (
                  <tr key={u.id}>
                    <td className="p-3 font-bold text-gray-900">
                      {u.propertyCode} {u.unitNumber}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.status === "Active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {u.status === "Active" ? "Tersewa" : u.status}
                      </span>
                    </td>
                    <td className="p-3 font-semibold">{adm.nama}</td>
                    <td className="p-3">
                      <p className="font-bold text-gray-900">Rp {adm.hargaSewa}</p>
                      <p className="text-[10px] font-bold text-red-600">
                        Sisa: {formatRp(invSisa)}
                      </p>
                    </td>
                    <td className="p-3">Per {adm.periodePembayaran} Bulan</td>
                    <td className="p-3">
                      {dueDateStr ? (
                        <div className="space-y-0.5">
                          <p className="font-bold text-gray-800">{dueDateStr}</p>
                          {diffDays !== null && (
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                diffDays < 0
                                  ? "bg-red-100 text-red-700"
                                  : diffDays === 0
                                  ? "bg-orange-100 text-orange-800"
                                  : diffDays <= 7
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-blue-50 text-blue-700"
                              }`}
                            >
                              {diffDays < 0
                                ? `Lewat H+${Math.abs(diffDays)}`
                                : diffDays === 0
                                ? "JATUH TEMPO HARI INI"
                                : `H-${diffDays} (${diffDays} hari lagi)`}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {(["H-7", "H-3", "JATUH TEMPO", "H+1"] as const).map((stage) => (
                          <button
                            key={stage}
                            type="button"
                            onClick={() => {
                              const targetInvId = matchedInv?.id || adm.id || "";
                              const invoiceUrl = targetInvId
                                ? `${window.location.origin}/invoice/${targetInvId}`
                                : "";
                              const text = buildWaReminderText(stage, u.propertyCode, u.unitNumber, {
                                tenantName: adm.nama,
                                dueDate: dueDateStr,
                                sisaTagihan: invSisa,
                                invoiceUrl,
                              });
                              const rawPhone = (adm.noWhatsapp || "").replace(/\D/g, "");
                              const waPhone = rawPhone.startsWith("0")
                                ? `62${rawPhone.slice(1)}`
                                : rawPhone;
                              const url = waPhone
                                ? `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`
                                : `https://wa.me/?text=${encodeURIComponent(text)}`;
                              window.open(url, "_blank", "noopener,noreferrer");
                            }}
                            className="px-2 py-1 rounded bg-[#25D366]/15 hover:bg-[#25D366]/30 text-[#128C7E] text-[10px] font-bold cursor-pointer"
                          >
                            {stage}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ));
              })()}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: FINAL SETTLEMENT OWNER */}
      {tab === "settlement" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleProcessSettlement}
            className="lg:col-span-6 bg-white rounded-3xl border border-gray-200 p-5 space-y-3"
          >
            <h3 className="text-sm font-extrabold text-gray-900 text-center">
              Proses Final Transfer ke Pemilik Unit
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-800 mb-1">
                  Pilih Unit / Pemilik
                </label>
                <select
                  value={activeUnitId}
                  onChange={(e) => {
                    setSelectedUnitId(e.target.value);
                    setCustomBruto(null);
                    setCustomFeePct(null);
                  }}
                  className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                >
                  {units.map((u) => {
                    const own = ownerAdmissions.find(
                      (o) =>
                        o.kodeProperty.trim().toUpperCase() === u.propertyCode.trim().toUpperCase() &&
                        o.nomorUnit.trim().toLowerCase() === u.unitNumber.trim().toLowerCase()
                    );
                    return (
                      <option key={u.id} value={u.id}>
                        {u.propertyCode} - {u.unitNumber} ({own?.namaOwner || u.ownerName || "Owner"})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-800 mb-1">
                  Periode Settlement
                </label>
                <input
                  type="text"
                  value={periode}
                  onChange={(e) => setPeriode(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                />
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 text-xs space-y-1">
              <p>
                Pemilik Unit:{" "}
                <strong>{ownerInfo?.namaOwner || selectedUnit?.ownerName || propInfo?.ownerName || "-"}</strong>
              </p>
              <p>
                Rekening Tujuan:{" "}
                <strong>
                  {(ownerInfo ? `${ownerInfo.bankName} - ${ownerInfo.noRekening}` : "") ||
                    selectedUnit?.ownerRekening ||
                    propInfo?.noRekening ||
                    "Belum diatur di Database Unit"}
                </strong>
              </p>
              <p>
                Periode Kerjasama Owner:{" "}
                <strong>
                  {(ownerInfo?.tanggalMulai || selectedUnit?.ownerKerjasamaMulai) ||
                  (ownerInfo?.tanggalSelesai || selectedUnit?.ownerKerjasamaSelesai)
                    ? `${ownerInfo?.tanggalMulai || selectedUnit?.ownerKerjasamaMulai || "-"} s/d ${
                        ownerInfo?.tanggalSelesai || selectedUnit?.ownerKerjasamaSelesai || "-"
                      }`
                    : "Belum diatur (bisa diisi di Database Unit / Admission Owner)"}
                </strong>
              </p>
              {tenantAdmissionForUnit && (
                <p className="text-emerald-700 font-semibold">
                  Tenant Aktif: {tenantAdmissionForUnit.nama} (Sewa: Rp{" "}
                  {tenantAdmissionForUnit.hargaSewa})
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-800 mb-1">
                  Pendapatan Sewa Bruto (Rp)
                </label>
                <input
                  type="text"
                  value={effectiveBrutoStr}
                  onChange={(e) =>
                    setCustomBruto(formatDotNumber(parseDotNumber(e.target.value)))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold text-gray-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-800 mb-1">
                  Management Fee (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={effectiveFeeStr}
                  onChange={(e) => setCustomFeePct(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold text-gray-900"
                />
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-amber-900">
                  Potongan Otomatis dari Maintenance & Piutang ({uncollectedOwnerCharges.length})
                </span>
                <span className="text-xs font-extrabold text-red-700">
                  - {formatRp(totalMaintenanceDeduction + totalOtherDeduction)}
                </span>
              </div>
              {uncollectedOwnerCharges.length === 0 ? (
                <p className="text-[11px] text-gray-600">
                  Tidak ada tunggakan biaya material/jasa maintenance untuk unit ini.
                </p>
              ) : (
                <ul className="space-y-1">
                  {uncollectedOwnerCharges.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-amber-100"
                    >
                      <span className="font-semibold text-gray-800 truncate pr-2">
                        {r.deskripsi}
                      </span>
                      <span className="font-bold text-red-600 shrink-0">
                        - {formatRp(r.nominal)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-1 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Pendapatan Bruto</span>
                <span>{formatRp(brutoNum)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Management Fee ({effectiveFeePct}%)</span>
                <span>- {formatRp(mgmtFeeNum)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Potongan IPL</span>
                <span>- {formatRp(iplDeduction)}</span>
              </div>
              <div className="flex justify-between text-red-700 font-semibold">
                <span>Potongan Maintenance & Material</span>
                <span>- {formatRp(totalMaintenanceDeduction + totalOtherDeduction)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-emerald-900 pt-1.5 border-t border-emerald-200">
                <span>NET TRANSFER KE OWNER</span>
                <span>{formatRp(netTransfer)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={processing}
              className="w-full py-2.5 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
            >
              {processing ? "Memproses..." : "Proses Final & Tandai Sudah Transfer"}
            </button>
          </form>

          <div className="lg:col-span-6 bg-white rounded-3xl border border-gray-200 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-gray-900">
              Riwayat Final Settlement & Transfer Owner
            </h3>
            {editingSettlement ? (
              <div className="bg-[#F7F7F8] rounded-2xl p-4 border border-gray-200 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                  <div>
                    <p className="font-extrabold text-gray-900">
                      Detail Transfer — {editingSettlement.ownerName}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {editingSettlement.kodeProperty} • {editingSettlement.nomorUnit} | Net:{" "}
                      <span className="font-bold text-emerald-700">
                        {formatRp(editingSettlement.netTransfer)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingSettlement(null)}
                    className="px-2.5 py-1 rounded-lg bg-gray-200 hover:bg-gray-300 text-[11px] font-bold text-gray-700 cursor-pointer"
                  >
                    ← Kembali
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Tanggal Transfer
                    </label>
                    <input
                      type="date"
                      value={editStlTanggal}
                      onChange={(e) => setEditStlTanggal(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg bg-white border border-gray-200 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Periode
                    </label>
                    <input
                      type="text"
                      value={editStlPeriode}
                      onChange={(e) => setEditStlPeriode(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg bg-white border border-gray-200 font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Rekening / Bank Info
                    </label>
                    <input
                      type="text"
                      value={editStlBank}
                      onChange={(e) => setEditStlBank(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg bg-white border border-gray-200 font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Catatan Transfer
                    </label>
                    <input
                      type="text"
                      placeholder="Opsional..."
                      value={editStlCatatan}
                      onChange={(e) => setEditStlCatatan(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg bg-white border border-gray-200 font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="block text-[11px] font-bold text-gray-600">
                      Upload Bukti Bayar / Transfer
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleBuktiFileChange(e.target.files?.[0] || null)}
                      className="block w-full text-[11px] text-gray-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-[#F5B014]/20 file:font-bold file:text-gray-900 hover:file:bg-[#F5B014]"
                    />
                    {editStlBukti && (
                      <a
                        href={editStlBukti}
                        target="_blank"
                        rel="noreferrer"
                        className="block mt-1.5 w-40 rounded-lg overflow-hidden border border-gray-200 bg-white"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={editStlBukti}
                          alt="Bukti Transfer"
                          className="w-full h-24 object-cover"
                        />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setEditingSettlement(null)}
                    className="px-3 py-1.5 rounded-xl bg-gray-200 hover:bg-gray-300 text-[11px] font-bold text-gray-700 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={savingStl}
                    onClick={handleSaveSettlementEdit}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-[11px] font-bold text-white cursor-pointer disabled:opacity-60"
                  >
                    {savingStl ? "Menyimpan..." : "Simpan Perubahan"}
                  </button>
                </div>
              </div>
            ) : settlements.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-10">
                Belum ada riwayat settlement.
              </p>
            ) : (
              <div className="space-y-3">
                {settlements.map((s) => (
                  <div
                    key={s.id}
                    className="bg-[#F7F7F8] rounded-2xl p-3.5 border border-gray-200 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-gray-900">
                        {s.ownerName} ({s.kodeProperty} • {s.nomorUnit})
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        {s.status} ({s.tanggalTransfer})
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500">
                      Periode: {s.periode} • Bank: {s.bankInfo}
                    </p>
                    <div className="flex flex-wrap justify-between gap-2 pt-1.5 border-t border-gray-200 text-[11px]">
                      <span>Bruto: {formatRp(s.pendapatanBruto)}</span>
                      <span className="text-red-600">
                        Pot. Maintenance: -{formatRp(s.potonganMaintenance)}
                      </span>
                      <span className="font-extrabold text-emerald-800">
                        Net: {formatRp(s.netTransfer)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 gap-2">
                      <span className="text-[10px] font-bold text-gray-500">
                        {s.buktiTransfer ? "✅ Bukti bayar terlampir" : "⚠️ Belum ada bukti bayar"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            const norm = (v?: string) => (v || "").trim().toLowerCase();
                            const uMatch = units.find(
                              (u) => norm(u.propertyCode) === norm(s.kodeProperty) && norm(u.unitNumber) === norm(s.nomorUnit)
                            );
                            const oMatch = ownerAdmissions.find(
                              (o) => norm(o.kodeProperty) === norm(s.kodeProperty) && norm(o.nomorUnit) === norm(s.nomorUnit)
                            );
                            const tMatch = admissions.find(
                              (a) => norm(a.kodeProperty) === norm(s.kodeProperty) && norm(a.nomorProperty) === norm(s.nomorUnit)
                            );
                            const pMatch = properties.find((p) => norm(p.code) === norm(s.kodeProperty));

                            const ksStart = oMatch?.tanggalMulai || uMatch?.ownerKerjasamaMulai || "";
                            const ksEnd = oMatch?.tanggalSelesai || uMatch?.ownerKerjasamaSelesai || "";
                            const diffMonths = (aStr: string, bStr: string) => {
                              if (!aStr || !bStr) return "";
                              const d1 = new Date(`${aStr}T00:00:00`);
                              const d2 = new Date(`${bStr}T00:00:00`);
                              if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return "";
                              const m = (d2.getFullYear() - d1.getFullYear()) * 12 + (d2.getMonth() - d1.getMonth());
                              return String(Math.max(1, m + (d2.getDate() - d1.getDate() >= 25 ? 1 : 0)));
                            };
                            const ksDur = diffMonths(ksStart, ksEnd);
                            const ksKe = ksStart ? diffMonths(ksStart, s.tanggalTransfer || new Date().toISOString().slice(0, 10)) : "";
                            const sewaKe = tMatch?.tanggalMulaiKontrak
                              ? diffMonths(tMatch.tanggalMulaiKontrak, s.tanggalTransfer || new Date().toISOString().slice(0, 10))
                              : "";
                            const iplVal = uMatch?.ipl ?? oMatch?.ipl ?? 420375;
                            const totalExp = s.managementFee + iplVal + s.potonganMaintenance;
                            const feePctVal =
                              s.pendapatanBruto > 0
                                ? ((s.managementFee / s.pendapatanBruto) * 100).toFixed(0)
                                : String(oMatch?.managementFeePct ?? 20);

                            let logoBytes: Uint8Array | null = null;
                            try {
                              const res = await fetch("/logo-familien.jpg");
                              if (res.ok) logoBytes = new Uint8Array(await res.arrayBuffer());
                            } catch {
                              logoBytes = null;
                            }
                            const blob = generateRspPdfBlob(
                              {
                                tanggalTerbit: s.tanggalTransfer || new Date().toISOString().slice(0, 10),
                                periodeBulan: s.periode || "-",
                                statusProperti: uMatch?.status === "Active" ? "TERSEWA" : uMatch?.status || "TERSEWA",
                                namaApartemen: pMatch?.name || s.kodeProperty,
                                nomorUnit: s.nomorUnit,
                                namaPemilik: oMatch?.namaOwner || uMatch?.ownerName || s.ownerName,
                                emailOwner: oMatch?.email || uMatch?.ownerEmail || "-",
                                whatsappOwner: oMatch?.noWhatsapp || uMatch?.ownerContact || "-",
                                bank: oMatch?.bankName || s.bankInfo.split("-")[0]?.trim() || "-",
                                nomorRekening: oMatch?.noRekening || s.bankInfo.split("-")[1]?.trim() || s.bankInfo,
                                namaPemilikRekening: oMatch?.namaPemilikRekening || uMatch?.namaPemilikRekening || s.ownerName,
                                statusPembayaran: s.status === "Transferred" ? "Delivered / Lunas" : s.status,
                                periodeKerjasama: ksStart || ksEnd ? `${ksStart || "-"} s/d ${ksEnd || "-"}` : "-",
                                jenisKerjasama: oMatch?.jenisKerjasama || `Bagi Hasil ${feePctVal}%`,
                                jangkaWaktuKerjasama: ksDur ? `${ksDur} Bulan` : "-",
                                kerjasamaBulanKe: ksKe ? `${ksKe} Bulan` : "-",
                                namaTenant: tMatch?.nama || "-",
                                jangkaWaktuSewa: tMatch?.masaSewa ? `${tMatch.masaSewa} Bulan` : "-",
                                sistemPembayaran: tMatch?.periodePembayaran ? `Per ${tMatch.periodePembayaran} Bulan` : "-",
                                sewaBulanKe: sewaKe || "-",
                                periodeSewaRange: tMatch ? `${tMatch.tanggalMulaiKontrak} s/d ${tMatch.tanggalSelesaiKontrak}` : s.periode,
                                pendapatanBrutoFormatted: formatRp(s.pendapatanBruto),
                                iplFormatted: formatRp(iplVal),
                                managementFeePct: feePctVal,
                                managementFeeFormatted: formatRp(s.managementFee),
                                potonganLainFormatted: formatRp(s.potonganMaintenance),
                                totalPengeluaranFormatted: formatRp(totalExp),
                                totalNetFormatted: formatRp(s.netTransfer),
                                catatan: s.catatanTransfer || "",
                              },
                              logoBytes
                            );
                            triggerBlobDownload(blob, `RSP-${s.kodeProperty}-${s.nomorUnit.replace(/\//g, "")}-${s.periode.replace(/\s+/g, "_")}.pdf`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#65C484] hover:bg-[#52B572] text-gray-900 font-bold text-[10px] transition-colors cursor-pointer"
                        >
                          PDF RSP
                        </button>
                        <button
                          type="button"
                          onClick={() => openSettlementDetail(s)}
                          className="px-2.5 py-1 rounded-lg bg-[#F5B014]/20 hover:bg-[#F5B014] text-gray-900 font-bold text-[10px] transition-colors cursor-pointer"
                        >
                          Detail / Bukti Bayar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: DAFTAR PIUTANG */}
      {tab === "receivables" && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
              <tr>
                <th className="p-3 font-bold">Tanggal</th>
                <th className="p-3 font-bold">Sumber</th>
                <th className="p-3 font-bold">Unit</th>
                <th className="p-3 font-bold">Tertagih</th>
                <th className="p-3 font-bold">Deskripsi</th>
                <th className="p-3 font-bold">Nominal</th>
                <th className="p-3 font-bold">Status</th>
                <th className="p-3 font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {receivables.map((r) => (
                <tr key={r.id}>
                  <td className="p-3">{r.tanggal}</td>
                  <td className="p-3 font-semibold">{r.sumber}</td>
                  <td className="p-3 font-bold">
                    {r.kodeProperty} {r.nomorUnit}
                  </td>
                  <td className="p-3">
                    {r.pihakTertagih}{" "}
                    <span className="text-[10px] text-gray-500">({r.chargeTo})</span>
                  </td>
                  <td className="p-3 max-w-xs">{r.deskripsi}</td>
                  <td className="p-3 font-extrabold">{formatRp(r.nominal)}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.status === "Unpaid (Piutang)"
                          ? "bg-red-50 text-red-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="p-3">
                    {r.status === "Unpaid (Piutang)" && (
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(r.id)}
                        className="px-2.5 py-1 rounded-lg bg-[#FFD66B] hover:bg-[#F5B014] text-[11px] font-bold text-gray-900 cursor-pointer"
                      >
                        Tandai Lunas
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 6: LAPORAN REVENUE PENUH */}
      {tab === "revenue-report" && (() => {
        const totalJtpsBruto = dspRows.reduce((s, r) => s + r.jtps, 0);
        const totalRevFhl = dspRows.reduce((s, r) => s + r.rev, 0);
        const totalDspOwner = dspRows.reduce((s, r) => s + r.dspNet, 0);
        const totalSettledTransfer = settlements.reduce((s, x) => s + x.netTransfer, 0);
        const totalSettledRev = settlements.reduce((s, x) => s + x.managementFee, 0);
        const totalCashInPaid = invoices
          .filter((i) => i.typeInvoice === "CSI")
          .reduce((s, i) => s + (i.downPayment || 0) + (i.fullPayment || 0), 0);
        const totalPiutangUnpaid = receivables
          .filter((r) => r.status === "Unpaid (Piutang)")
          .reduce((s, r) => s + r.nominal, 0);

        const propCodes = Array.from(new Set(units.map((u) => u.propertyCode))).sort();

        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl border border-gray-200 p-4">
                <p className="text-[11px] font-bold text-gray-500">Total Potensi Sewa (JTPS)</p>
                <p className="text-lg font-extrabold text-gray-900 mt-1">{formatRp(totalJtpsBruto)}</p>
                <p className="text-[10px] text-gray-500 mt-0.5">{dspRows.length} unit aktif/booking</p>
              </div>
              <div className="bg-blue-50/70 rounded-2xl border border-blue-200 p-4">
                <p className="text-[11px] font-bold text-blue-800">Total Revenue FHL (Fee)</p>
                <p className="text-lg font-extrabold text-blue-900 mt-1">{formatRp(totalRevFhl)}</p>
                <p className="text-[10px] text-blue-700 mt-0.5">
                  Terealisasi di Settlement: {formatRp(totalSettledRev)}
                </p>
              </div>
              <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4">
                <p className="text-[11px] font-bold text-emerald-800">Total Cash In Terbayar</p>
                <p className="text-lg font-extrabold text-emerald-900 mt-1">{formatRp(totalCashInPaid)}</p>
                <p className="text-[10px] text-emerald-700 mt-0.5">
                  Transfer ke Owner: {formatRp(totalSettledTransfer)}
                </p>
              </div>
              <div className="bg-red-50/70 rounded-2xl border border-red-200 p-4">
                <p className="text-[11px] font-bold text-red-800">Piutang Belum Tertagih</p>
                <p className="text-lg font-extrabold text-red-900 mt-1">{formatRp(totalPiutangUnpaid)}</p>
                <p className="text-[10px] text-red-700 mt-0.5">
                  Estimasi Net Owner: {formatRp(totalDspOwner)}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-gray-900">
                  Rincian Revenue & Distribusi per Properti
                </h3>
                <span className="text-[11px] font-bold text-gray-500">
                  Sinkron otomatis dengan DSP Monitor, Invoice, & Final Transfer
                </span>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                  <tr>
                    <th className="p-3 font-bold">Properti</th>
                    <th className="p-3 font-bold">Unit Aktif</th>
                    <th className="p-3 font-bold">JTPS (Bruto)</th>
                    <th className="p-3 font-bold text-blue-700">Revenue FHL</th>
                    <th className="p-3 font-bold text-emerald-700">Net Owner (DSP)</th>
                    <th className="p-3 font-bold">Sudah Ditransfer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {propCodes.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-gray-400">
                        Belum ada data properti.
                      </td>
                    </tr>
                  ) : (
                    propCodes.map((code) => {
                      const rows = dspRows.filter((r) => r.propertyCode === code);
                      const sumBruto = rows.reduce((s, r) => s + r.jtps, 0);
                      const sumRev = rows.reduce((s, r) => s + r.rev, 0);
                      const sumNet = rows.reduce((s, r) => s + r.dspNet, 0);
                      const sumTransferred = settlements
                        .filter((x) => x.kodeProperty === code)
                        .reduce((s, x) => s + x.netTransfer, 0);
                      return (
                        <tr key={code}>
                          <td className="p-3 font-extrabold text-gray-900">{code}</td>
                          <td className="p-3">{rows.length} Unit</td>
                          <td className="p-3 font-semibold">{formatRp(sumBruto)}</td>
                          <td className="p-3 font-bold text-blue-700">{formatRp(sumRev)}</td>
                          <td className="p-3 font-bold text-emerald-700">{formatRp(sumNet)}</td>
                          <td className="p-3 font-extrabold text-gray-900">{formatRp(sumTransferred)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Modal Preview Template WA Reminder */}
      {waPreview && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setWaPreview(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-gray-900">
                Template WA Reminder — {waPreview.unit}
              </h3>
              <button
                type="button"
                onClick={() => setWaPreview(null)}
                className="text-gray-400 hover:text-gray-700 font-bold text-lg"
              >
                ×
              </button>
            </div>
            <pre className="whitespace-pre-wrap text-xs bg-[#E7F8EE] p-3.5 rounded-xl border border-emerald-200 text-gray-800 font-sans leading-relaxed">
              {waPreview.text}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(waPreview.text);
                  setWaPreview(null);
                  onNotify({
                    type: "success",
                    title: "Tersalin",
                    message: "Template WA Reminder berhasil disalin ke clipboard.",
                  });
                }}
                className="px-4 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold cursor-pointer"
              >
                Copy Pesan WA
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
