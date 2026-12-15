"use client";
import React, { useState } from "react";
import { DepositAdjustment, TenantAdmission } from "@/lib/types";
import { formatDotNumber, parseDotNumber } from "@/lib/currency";
import { generateRfdPdfBlob, triggerBlobDownload } from "@/lib/pdf-generator";

interface DepositViewProps {
  admissions: TenantAdmission[];
  adjustments: DepositAdjustment[];
  onRefresh: () => Promise<void>;
}

const parseRp = (s: string) => Number((s || "0").replace(/\D/g, "")) || 0;
const formatRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export function DepositView({ admissions, adjustments, onRefresh }: DepositViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [potongan, setPotongan] = useState("0");
  const [catatan, setCatatan] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [nameAccount, setNameAccount] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [statusRefund, setStatusRefund] = useState<DepositAdjustment["statusRefund"]>("On Progress");

  const handleSaveAdjustment = async (
    admissionId: string,
    overrideStatus?: DepositAdjustment["statusRefund"]
  ) => {
    await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "deposit-update",
        admissionId,
        potonganKerusakan: parseDotNumber(potongan),
        catatanPotongan: catatan,
        bankAccount,
        nameAccount,
        checkOutDate,
        statusRefund: overrideStatus || statusRefund,
      }),
    });
    setEditingId(null);
    await onRefresh();
  };

  const handleDownloadRfdPdf = async (
    a: TenantAdmission,
    t1: number,
    t2: number,
    pot: number,
    net: number,
    adj?: DepositAdjustment
  ) => {
    let logoBytes: Uint8Array | null = null;
    try {
      const res = await fetch("/logo-familien.jpg");
      if (res.ok) logoBytes = new Uint8Array(await res.arrayBuffer());
    } catch {
      logoBytes = null;
    }
    const blob = generateRfdPdfBlob(
      {
        namaTenant: a.nama,
        kodeProperty: a.kodeProperty,
        nomorProperty: a.nomorProperty,
        periodeSewa: `${a.tanggalMulaiKontrak} s/d ${a.tanggalSelesaiKontrak}`,
        checkOutDate: adj?.checkOutDate || a.tanggalSelesaiKontrak,
        bankAccount: adj?.bankAccount || "-",
        nameAccount: adj?.nameAccount || a.nama,
        t1Formatted: formatRp(t1),
        t1Date: a.tanggalDeposit || "-",
        t2Formatted: formatRp(t2),
        t2Date: a.tanggalDepositTermin2 || "-",
        totalDepositFormatted: formatRp(t1 + t2),
        potonganFormatted: formatRp(pot),
        catatanPotongan: adj?.catatanPotongan || "Tidak ada",
        netRefundFormatted: formatRp(net),
        statusRfd: adj?.statusRefund || "Held",
      },
      logoBytes
    );
    triggerBlobDownload(blob, `RFD-${a.nama}-${a.nomorProperty.replace(/\//g, "")}.pdf`);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-gray-200">
        <h2 className="text-base font-extrabold text-gray-900">
          Deposit — Monitoring & Refund Deposit (RFD) Tenant
        </h2>
        <p className="text-xs text-gray-500">
          Terhubung langsung dari Tenant Admission (Termin 1 & 2), dilengkapi rekening tujuan refund, status RFD (On Progress / Done / No RFD), dan cetak PDF RFD.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
            <tr>
              <th className="p-3 font-bold">Tenant</th>
              <th className="p-3 font-bold">Property / Unit</th>
              <th className="p-3 font-bold">Deposit T1 & T2</th>
              <th className="p-3 font-bold">Potongan</th>
              <th className="p-3 font-bold">Sisa Refund</th>
              <th className="p-3 font-bold">Rekening Refund</th>
              <th className="p-3 font-bold">Status RFD</th>
              <th className="p-3 font-bold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {admissions.map((a) => {
              const t1 = parseRp(a.depositSewa);
              const t2 = parseRp(a.depositSewaTermin2);
              const adj = adjustments.find((d) => d.admissionId === a.id);
              const pot = adj?.potonganKerusakan || 0;
              const net = Math.max(0, t1 + t2 - pot);

              return (
                <tr key={a.id}>
                  <td className="p-3 font-bold text-gray-900">
                    {a.nama}
                    <div className="text-[10px] font-normal text-gray-400">
                      Out: {adj?.checkOutDate || a.tanggalSelesaiKontrak}
                    </div>
                  </td>
                  <td className="p-3 font-semibold">
                    {a.kodeProperty} - {a.nomorProperty}
                  </td>
                  <td className="p-3">
                    <div>T1: {formatRp(t1)}</div>
                    <div>T2: {formatRp(t2)}</div>
                  </td>
                  <td className="p-3 text-red-600 font-semibold">
                    {formatRp(pot)}
                    {adj?.catatanPotongan && (
                      <div className="text-[10px] text-gray-500">{adj.catatanPotongan}</div>
                    )}
                  </td>
                  <td className="p-3 font-extrabold text-emerald-700">{formatRp(net)}</td>
                  <td className="p-3 text-[11px]">
                    <div className="font-bold">{adj?.bankAccount || "-"}</div>
                    <div className="text-gray-500">{adj?.nameAccount || "-"}</div>
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        adj?.statusRefund === "Done" || adj?.statusRefund === "Refunded"
                          ? "bg-emerald-50 text-emerald-700"
                          : adj?.statusRefund === "No RFD"
                          ? "bg-gray-100 text-gray-600"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {adj?.statusRefund || "Held"}
                    </span>
                  </td>
                  <td className="p-3">
                    {editingId === a.id ? (
                      <div className="flex flex-col gap-1.5 min-w-[190px]">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={potongan}
                          onChange={(e) => setPotongan(formatDotNumber(e.target.value))}
                          placeholder="Potongan (Rp)"
                          className="h-7 px-2 rounded border text-xs"
                        />
                        <input
                          type="text"
                          value={catatan}
                          onChange={(e) => setCatatan(e.target.value)}
                          placeholder="Alasan potongan"
                          className="h-7 px-2 rounded border text-xs"
                        />
                        <input
                          type="text"
                          value={bankAccount}
                          onChange={(e) => setBankAccount(e.target.value)}
                          placeholder="Bank & No. Rek"
                          className="h-7 px-2 rounded border text-xs"
                        />
                        <input
                          type="text"
                          value={nameAccount}
                          onChange={(e) => setNameAccount(e.target.value)}
                          placeholder="Atas Nama Rekening"
                          className="h-7 px-2 rounded border text-xs"
                        />
                        <select
                          value={statusRefund}
                          onChange={(e) =>
                            setStatusRefund(e.target.value as DepositAdjustment["statusRefund"])
                          }
                          className="h-7 px-2 rounded border text-xs font-bold"
                        >
                          <option value="Held">Held</option>
                          <option value="On Progress">On Progress</option>
                          <option value="Done">Done</option>
                          <option value="No RFD">No RFD</option>
                        </select>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => handleSaveAdjustment(a.id)}
                            className="flex-1 py-1 rounded bg-[#65C484] text-[10px] font-bold cursor-pointer"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2 py-1 rounded bg-gray-200 text-[10px] font-bold cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(a.id);
                            setPotongan(formatDotNumber(pot));
                            setCatatan(adj?.catatanPotongan || "");
                            setBankAccount(adj?.bankAccount || "");
                            setNameAccount(adj?.nameAccount || a.nama);
                            setCheckOutDate(adj?.checkOutDate || a.tanggalSelesaiKontrak);
                            setStatusRefund(adj?.statusRefund || "On Progress");
                          }}
                          className="px-3 py-1 rounded-lg bg-[#FFD66B] hover:bg-[#F5B014] text-[11px] font-bold text-gray-900 cursor-pointer"
                        >
                          Atur RFD
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadRfdPdf(a, t1, t2, pot, net, adj)}
                          className="px-3 py-1 rounded-lg bg-[#65C484] hover:bg-[#52B572] text-[11px] font-bold text-gray-900 cursor-pointer"
                        >
                          PDF RFD
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
