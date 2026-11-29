"use client";
import React, { useMemo, useState } from "react";
import {
  FinanceReceivable,
  InvoiceRecord,
  MaintenanceTicket,
  OwnerAdmission,
  OwnerSettlement,
  TenantAdmission,
  UnitMaster,
} from "@/lib/types";
import { PopupState } from "./PopupFeedback";
import { formatDotNumber, parseDotNumber } from "@/lib/currency";
import { SplitDateInput } from "./SplitDateInput";

interface FinanceViewProps {
  receivables: FinanceReceivable[];
  settlements: OwnerSettlement[];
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
  unitNo: string
): string {
  if (stage === "H-7") {
    return `Hi kak..\nPesan ini adalah Pengingat JTPS unit properti mu,\n*Berikut kami kirimkan Invoice unit ${unitNo}*\n*Lakukan pembayaran sebelum tgl Jatuh Tempo, untuk menghindari denda 100k yang dapat mengurangi nilai deposit mu, pada keterlambatan H+1. Serta pemadaman Listrik Air Sementara, yang dikenakan biaya 150k untuk menyalakan kembali.*\n_Terimakasih untuk pembayaran sewa yang tepat waktu akan memudahkan Mili dan team menghandle segala administrasi terkait hunianmu_\n*Have a Good Day*\n_Familien Haus Living_`;
  }
  if (stage === "H-3") {
    return `Hi kak,\nBerikut adalah Reminder pembayaran Sewa unit :\n*${propCode} - ${unitNo}*\n_Jika terdapat ketidaknyamanan pada Hunianmu, Jangan Sungkan dan Ragu untuk : Rekam Video/Foto, lalu melaporkan nya ke nomer ini_\n*Have a blessed Day*\n*_Familien Haus Living_*`;
  }
  if (stage === "JATUH TEMPO") {
    return `Hi kak,\nBerikut adalah Reminder pembayaran Sewa unit :\n*${propCode} - ${unitNo}*\nDimohon untuk pembayaran sudah bisa kami terima hari ini ya kak. Karena hari ini tanggal Jatuh Tempo.\n*Dan untuk menghindari denda 100k yang dapat mengurangi nilai deposit mu, pada keterlambatan H+1. Serta pemadaman Listrik Air Sementara, yang dikenakan biaya 150k untuk menyalakan kembali.*\n*_Familien Haus Living_*`;
  }
  return `Hi kak,\nBerikut adalah Reminder pembayaran Sewa unit :\n*${propCode} - ${unitNo}*\n*Pembayaran akan kami tunggu hari ini sampai jam 14.00*\n* *Jika belum kami terima, denda sebesar 100k akan diberlakukan dan mengurangi nilai deposit.*\n* *Serta akan dilakukan pemutusan aliran WE (Listrik & Air) pada unit hari ini jam 14.00. Dan diperlukan biaya 150k untuk menyalakan WE kembali.*\n*_Familien Haus Living_*`;
}

export function FinanceView({
  receivables,
  settlements,
  units,
  admissions,
  ownerAdmissions,
  tickets,
  invoices,
  onRefresh,
  onNotify,
}: FinanceViewProps) {
  const [tab, setTab] = useState<"invoices" | "dsp" | "jtps" | "settlement" | "receivables">(
    "invoices"
  );
  const [showCashForm, setShowCashForm] = useState(false);
  const [invProp, setInvProp] = useState("PRS");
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
  const [selectedUnitId, setSelectedUnitId] = useState(units[2]?.id || units[0]?.id || "");
  const [periode, setPeriode] = useState("November 2026");
  const [pendapatanBruto, setPendapatanBruto] = useState("4.250.000");
  const [feePct, setFeePct] = useState("10");
  const [feedback, setFeedback] = useState("");
  const [processing, setProcessing] = useState(false);

  // WA Template modal state
  const [waPreview, setWaPreview] = useState<{ unit: string; text: string } | null>(null);

  const selectedUnit = units.find((u) => u.id === selectedUnitId);
  const ownerInfo = ownerAdmissions.find(
    (o) =>
      selectedUnit &&
      o.kodeProperty === selectedUnit.propertyCode &&
      o.nomorUnit === selectedUnit.unitNumber
  );

  // Otomatis tarik semua Piutang/Biaya Maintenance & Additional untuk unit ini yang BELUM dipotong
  const uncollectedOwnerCharges = useMemo(() => {
    if (!selectedUnit) return [];
    return receivables.filter(
      (r) =>
        r.status === "Unpaid (Piutang)" &&
        r.chargeTo === "Owner" &&
        r.kodeProperty === selectedUnit.propertyCode &&
        r.nomorUnit === selectedUnit.unitNumber
    );
  }, [receivables, selectedUnit]);

  const tenantAdmissionForUnit = admissions.find(
    (a) =>
      selectedUnit &&
      a.kodeProperty === selectedUnit.propertyCode &&
      a.nomorProperty === selectedUnit.unitNumber
  );

  const brutoNum = parseDotNumber(pendapatanBruto);
  const mgmtFeeNum = Math.round((brutoNum * Number(feePct || 0)) / 100);
  const totalMaintenanceDeduction = uncollectedOwnerCharges
    .filter((r) => r.sumber === "Maintenance & Logistic")
    .reduce((s, r) => s + r.nominal, 0);
  const totalOtherDeduction = uncollectedOwnerCharges
    .filter((r) => r.sumber !== "Maintenance & Logistic")
    .reduce((s, r) => s + r.nominal, 0);

  const netTransfer = Math.max(
    0,
    brutoNum - mgmtFeeNum - totalMaintenanceDeduction - totalOtherDeduction
  );

  // Data DSP Monitor Mingguan (gabungan dari Unit, Admission, Owner, dan Piutang Maintenance)
  const dspRows = useMemo(() => {
    return units
      .filter((u) => u.status === "Active" || u.status === "Booking")
      .map((u, idx) => {
        const adm = admissions.find(
          (a) => a.kodeProperty === u.propertyCode && a.nomorProperty === u.unitNumber
        );
        const own = ownerAdmissions.find(
          (o) => o.kodeProperty === u.propertyCode && o.nomorUnit === u.unitNumber
        );
        const jtps = adm ? parseRp(adm.hargaSewa) : 3500000;
        const feeRatio = (own?.managementFeePct ?? 20) / 100;
        const rev = Math.round(jtps * feeRatio);
        const dealOwner = jtps - rev;
        const ipl = 420375;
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
          ownerName: ownerInfo?.namaOwner || selectedUnit.ownerName || "Pemilik Unit",
          kodeProperty: selectedUnit.propertyCode,
          nomorUnit: selectedUnit.unitNumber,
          bankInfo: ownerInfo ? `${ownerInfo.bankName} - ${ownerInfo.noRekening}` : "BCA (Terdaftar)",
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
                    value={invProp}
                    onChange={(e) => setInvProp(e.target.value)}
                    className="h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                  >
                    <option value="PRS">PRS</option>
                    <option value="TCS">TCS</option>
                    <option value="KNG">KNG</option>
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

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Cash In Panel (Page 15 Left) */}
              <div className="bg-white rounded-3xl border border-gray-200 p-5 space-y-4">
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setInvType("CSI")}
                    className={`px-8 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer ${
                      invType === "CSI"
                        ? "bg-[#93C5FD] border-[#3B82F6] text-gray-900"
                        : "bg-gray-100 border-gray-200 text-gray-600"
                    }`}
                  >
                    Cash In
                  </button>
                </div>

                {/* Paid Block */}
                <div className="border border-gray-200 rounded-2xl p-3.5 space-y-2.5">
                  <div className="grid grid-cols-3 gap-2 items-start text-xs">
                    <div>
                      <p className="font-bold text-[11px] mb-1">Down Payment</p>
                      <div className="flex items-center gap-1">
                        <span className="font-bold">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={downPayment}
                          onChange={(e) => setDownPayment(formatDotNumber(e.target.value))}
                          placeholder="Ketik"
                          className="w-full h-7 px-2 rounded bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        />
                      </div>
                      <p className="font-bold text-[10px] mt-2 mb-1">Tgl. Down Payment</p>
                      <SplitDateInput value={tglDownPayment} onChange={setTglDownPayment} />
                    </div>

                    <div>
                      <p className="font-bold text-[11px] mb-1">Full Payment</p>
                      <div className="flex items-center gap-1">
                        <span className="font-bold">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={fullPayment}
                          onChange={(e) => setFullPayment(formatDotNumber(e.target.value))}
                          placeholder="Ketik"
                          className="w-full h-7 px-2 rounded bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        />
                      </div>
                      <p className="font-bold text-[10px] mt-2 mb-1">Tgl. Full Payment</p>
                      <SplitDateInput value={tglFullPayment} onChange={setTglFullPayment} />
                    </div>

                    <div className="bg-gray-50 rounded-xl p-2.5 text-center border border-gray-100">
                      <p className="text-[11px] font-bold text-gray-600">Total Paid</p>
                      <p className="text-xs font-extrabold text-gray-900 mt-1">
                        {formatRp(parseDotNumber(downPayment) + parseDotNumber(fullPayment))}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Deposit Block */}
                <div className="border border-gray-200 rounded-2xl p-3.5 space-y-2.5">
                  <div className="grid grid-cols-3 gap-2 items-start text-xs">
                    <div>
                      <p className="font-bold text-[11px] mb-1">Deposit Term 1</p>
                      <div className="flex items-center gap-1">
                        <span className="font-bold">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={dep1}
                          onChange={(e) => setDep1(formatDotNumber(e.target.value))}
                          placeholder="Ketik"
                          className="w-full h-7 px-2 rounded bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        />
                      </div>
                      <p className="font-bold text-[10px] mt-2 mb-1">Tgl. Deposit Term 1</p>
                      <SplitDateInput value={tglDep1} onChange={setTglDep1} />
                    </div>

                    <div>
                      <p className="font-bold text-[11px] mb-1">Deposit Term 2</p>
                      <div className="flex items-center gap-1">
                        <span className="font-bold">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={dep2}
                          onChange={(e) => setDep2(formatDotNumber(e.target.value))}
                          placeholder="Ketik"
                          className="w-full h-7 px-2 rounded bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                        />
                      </div>
                      <p className="font-bold text-[10px] mt-2 mb-1">Tgl. Deposit Term 2</p>
                      <SplitDateInput value={tglDep2} onChange={setTglDep2} />
                    </div>

                    <div className="bg-gray-50 rounded-xl p-2.5 text-center border border-gray-100">
                      <p className="text-[11px] font-bold text-gray-600">Total Deposit</p>
                      <p className="text-xs font-extrabold text-gray-900 mt-1">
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
                </div>
              </div>

              {/* Cash Out Panel (Page 15 Right) */}
              <div className="bg-white rounded-3xl border border-gray-200 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="flex justify-center">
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

                <button
                  type="button"
                  onClick={async () => {
                    const totalIn =
                      parseDotNumber(downPayment) +
                      parseDotNumber(fullPayment) +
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
                          jatuhTempo: new Date().toISOString().slice(0, 10),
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
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
                >
                  Simpan Invoice ({invType})
                </button>
              </div>
            </div>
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
                    <th className="p-3 font-bold">Tanggal Invoice</th>
                    <th className="p-3 font-bold">Property</th>
                    <th className="p-3 font-bold">Nomor Property</th>
                    <th className="p-3 font-bold">Type Invoice</th>
                    <th className="p-3 font-bold">Nomor Invoice</th>
                    <th className="p-3 font-bold">Status</th>
                    <th className="p-3 font-bold">Jatuh Tempo</th>
                    <th className="p-3 font-bold">Jumlah Tagihan</th>
                    <th className="p-3 font-bold">Sisa Tagihan</th>
                    <th className="p-3 font-bold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoices.map((inv) => (
                    <tr
                      key={inv.id}
                      className={inv.typeInvoice === "CSI" ? "bg-[#EFF6FF]/60" : "bg-white"}
                    >
                      <td className="p-3 font-semibold">{inv.tanggalInvoice}</td>
                      <td className="p-3 font-bold">{inv.kodeProperty}</td>
                      <td className="p-3 font-bold text-gray-900">{inv.nomorProperty}</td>
                      <td className="p-3 font-bold">{inv.typeInvoice}</td>
                      <td className="p-3 font-extrabold">{inv.nomorInvoice}</td>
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
                      <td className="p-3 font-bold">{formatRp(inv.jumlahTagihan)}</td>
                      <td className="p-3 font-bold">{formatRp(inv.sisaTagihan)}</td>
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
                              setShowCashForm(true);
                            }}
                            className="px-3.5 py-1 rounded-full bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-[11px] font-bold text-gray-900 cursor-pointer"
                          >
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
                          setPendapatanBruto(formatDotNumber(r.jtps));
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
                <th className="p-3 font-bold">Harga Sewa</th>
                <th className="p-3 font-bold">Periode Bayar</th>
                <th className="p-3 font-bold">Kirim WA Reminder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {units.map((u) => {
                const adm = admissions.find(
                  (a) => a.kodeProperty === u.propertyCode && a.nomorProperty === u.unitNumber
                );
                return (
                  <tr key={u.id}>
                    <td className="p-3 font-bold text-gray-900">
                      {u.propertyCode} {u.unitNumber}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.status === "Active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {u.status === "Active" ? "Tersewa" : u.status}
                      </span>
                    </td>
                    <td className="p-3 font-semibold">{adm?.nama || "-"}</td>
                    <td className="p-3 font-bold">
                      {adm ? `Rp ${adm.hargaSewa}` : "-"}
                    </td>
                    <td className="p-3">
                      {adm ? `Per ${adm.periodePembayaran} Bulan` : "-"}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {(["H-7", "H-3", "JATUH TEMPO", "H+1"] as const).map((stage) => (
                          <button
                            key={stage}
                            type="button"
                            onClick={() =>
                              setWaPreview({
                                unit: `${u.propertyCode} - ${u.unitNumber}`,
                                text: buildWaReminderText(stage, u.propertyCode, u.unitNumber),
                              })
                            }
                            className="px-2 py-1 rounded bg-[#25D366]/15 hover:bg-[#25D366]/30 text-[#128C7E] text-[10px] font-bold cursor-pointer"
                          >
                            {stage}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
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
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.propertyCode} - {u.unitNumber} ({u.ownerName || "Owner"})
                    </option>
                  ))}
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
                <strong>{ownerInfo?.namaOwner || selectedUnit?.ownerName || "-"}</strong>
              </p>
              <p>
                Rekening Tujuan:{" "}
                <strong>
                  {ownerInfo ? `${ownerInfo.bankName} - ${ownerInfo.noRekening}` : "BCA (Default)"}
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
                  inputMode="numeric"
                  value={pendapatanBruto}
                  onChange={(e) => setPendapatanBruto(formatDotNumber(e.target.value))}
                  className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-800 mb-1">
                  Management Fee (%)
                </label>
                <input
                  type="number"
                  value={feePct}
                  onChange={(e) => setFeePct(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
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
                <span>Management Fee ({feePct}%)</span>
                <span>- {formatRp(mgmtFeeNum)}</span>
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
            {settlements.length === 0 ? (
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
