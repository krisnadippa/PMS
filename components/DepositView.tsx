"use client";
import React, { useState } from "react";
import { DepositAdjustment, PropertyMaster, TenantAdmission, UnitMaster } from "@/lib/types";
import { formatDotNumber, parseDotNumber } from "@/lib/currency";
import { generateRfdPdfBlob, triggerBlobDownload } from "@/lib/pdf-generator";

interface DepositViewProps {
  admissions: TenantAdmission[];
  adjustments: DepositAdjustment[];
  properties?: PropertyMaster[];
  units?: UnitMaster[];
  onRefresh: () => Promise<void>;
}

const parseRp = (s: string) => Number((s || "0").replace(/\D/g, "")) || 0;
const formatRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export function DepositView({
  admissions,
  adjustments,
  properties = [],
  units = [],
  onRefresh,
}: DepositViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [depT1, setDepT1] = useState("0");
  const [tglDepT1, setTglDepT1] = useState("");
  const [depT2, setDepT2] = useState("0");
  const [tglDepT2, setTglDepT2] = useState("");
  const [potongan, setPotongan] = useState("0");
  const [catatan, setCatatan] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [nameAccount, setNameAccount] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [statusRefund, setStatusRefund] = useState<DepositAdjustment["statusRefund"]>("On Progress");
  const [savingEdit, setSavingEdit] = useState(false);

  // Form Input Data Deposit tanpa Admission
  const [showAddForm, setShowAddForm] = useState(false);
  const [addMode, setAddMode] = useState<"existing" | "new">("new");
  const [selectedExistingId, setSelectedExistingId] = useState("");
  const [newNama, setNewNama] = useState("");
  const [newWa, setNewWa] = useState("");
  const [newProp, setNewProp] = useState(properties[0]?.code || "PRS");
  const [newUnit, setNewUnit] = useState("");
  const [newT1, setNewT1] = useState("");
  const [newTglT1, setNewTglT1] = useState("");
  const [newT2, setNewT2] = useState("");
  const [newTglT2, setNewTglT2] = useState("");
  const [newRekening, setNewRekening] = useState("");
  const [savingAdd, setSavingAdd] = useState(false);

  const handleSaveAdjustment = async (
    admissionId: string,
    overrideStatus?: DepositAdjustment["statusRefund"]
  ) => {
    setSavingEdit(true);
    try {
      await Promise.all([
        fetch("/api/admissions", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: admissionId,
            depositSewa: depT1 || "0",
            tanggalDeposit: tglDepT1,
            depositSewaTermin2: depT2 || "0",
            tanggalDepositTermin2: tglDepT2,
            rekeningPenghuni: bankAccount,
          }),
        }),
        fetch("/api/finance", {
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
        }),
      ]);
      setEditingId(null);
      await onRefresh();
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingAdd) return;
    setSavingAdd(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      if (addMode === "existing" && selectedExistingId) {
        await fetch("/api/admissions", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: selectedExistingId,
            depositSewa: newT1 || "0",
            tanggalDeposit: newTglT1 || today,
            depositSewaTermin2: newT2 || "0",
            tanggalDepositTermin2: newTglT2 || today,
            ...(newRekening.trim() ? { rekeningPenghuni: newRekening.trim() } : {}),
          }),
        });
        if (newRekening.trim()) {
          const found = admissions.find((a) => a.id === selectedExistingId);
          await fetch("/api/finance", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              kind: "deposit-update",
              admissionId: selectedExistingId,
              potonganKerusakan: 0,
              catatanPotongan: "",
              bankAccount: newRekening.trim(),
              nameAccount: found?.nama || "",
              checkOutDate: found?.tanggalSelesaiKontrak || today,
              statusRefund: "Held",
            }),
          });
        }
      } else {
        if (!newNama.trim() || !newUnit.trim()) return;
        const res = await fetch("/api/admissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nama: newNama.trim(),
            noWhatsapp: newWa.trim() || "-",
            idType: "KTP",
            noId: "-",
            alamat: "-",
            rekeningPenghuni: newRekening.trim(),
            kodeProperty: newProp,
            nomorProperty: newUnit.trim(),
            tanggalCheckIn: newTglT1 || today,
            tanggalMulaiKontrak: newTglT1 || today,
            tanggalSelesaiKontrak: newTglT1 || today,
            hargaSewa: "0",
            depositSewa: newT1 || "0",
            tanggalDeposit: newTglT1 || today,
            depositSewaTermin2: newT2 || "0",
            tanggalDepositTermin2: newTglT2 || today,
          }),
        });
        if (res.ok && newRekening.trim()) {
          const json = await res.json();
          if (json.admission?.id) {
            await fetch("/api/finance", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                kind: "deposit-update",
                admissionId: json.admission.id,
                potonganKerusakan: 0,
                catatanPotongan: "",
                bankAccount: newRekening.trim(),
                nameAccount: newNama.trim(),
                checkOutDate: today,
                statusRefund: "Held",
              }),
            });
          }
        }
      }
      setNewNama("");
      setNewWa("");
      setNewUnit("");
      setNewT1("");
      setNewTglT1("");
      setNewT2("");
      setNewTglT2("");
      setNewRekening("");
      setSelectedExistingId("");
      setShowAddForm(false);
      await onRefresh();
    } finally {
      setSavingAdd(false);
    }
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
        bankAccount: adj?.bankAccount || a.rekeningPenghuni || "-",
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
      <div className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-gray-900">
            Deposit — Monitoring & Refund Deposit (RFD) Tenant
          </h2>
          <p className="text-xs text-gray-500">
            Terhubung langsung dengan Data Penghuni (Termin 1 & 2), dilengkapi rekening tujuan refund, status RFD (On Progress / Done / No RFD), edit deposit, dan cetak PDF RFD.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="px-4 py-2 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] text-xs font-bold text-gray-900 cursor-pointer"
        >
          {showAddForm ? "Tutup Form" : "+ Input Data Deposit"}
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddDeposit}
          className="bg-white rounded-2xl p-4 border border-gray-200 space-y-3"
        >
          <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-2.5">
            <span className="text-xs font-extrabold text-gray-900 mr-2">
              Input Deposit Tanpa Admission:
            </span>
            <button
              type="button"
              onClick={() => setAddMode("new")}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                addMode === "new" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
              }`}
            >
              Penghuni Baru
            </button>
            <button
              type="button"
              onClick={() => setAddMode("existing")}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                addMode === "existing" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
              }`}
            >
              Pilih Penghuni Existing
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-2.5 text-xs">
            {addMode === "existing" ? (
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  Pilih Penghuni *
                </label>
                <select
                  value={selectedExistingId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedExistingId(id);
                    const found = admissions.find((a) => a.id === id);
                    if (found) {
                      setNewT1(found.depositSewa || "");
                      setNewTglT1(found.tanggalDeposit || "");
                      setNewT2(found.depositSewaTermin2 || "");
                      setNewTglT2(found.tanggalDepositTermin2 || "");
                      setNewRekening(found.rekeningPenghuni || "");
                    }
                  }}
                  required
                  className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-bold"
                >
                  <option value="">Pilih Penghuni...</option>
                  {admissions.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nama} ({a.kodeProperty} - {a.nomorProperty})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    Nama Penghuni *
                  </label>
                  <input
                    type="text"
                    required
                    value={newNama}
                    onChange={(e) => setNewNama(e.target.value)}
                    placeholder="Nama lengkap"
                    className="h-9 w-40 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">No. WA</label>
                  <input
                    type="text"
                    value={newWa}
                    onChange={(e) => setNewWa(e.target.value)}
                    placeholder="0812..."
                    className="h-9 w-32 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Property</label>
                  <select
                    value={newProp}
                    onChange={(e) => setNewProp(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-bold"
                  >
                    {properties.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">No. Unit *</label>
                  <select
                    required
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-bold"
                  >
                    <option value="">Pilih Unit</option>
                    {units
                      .filter((u) => u.propertyCode === newProp)
                      .map((u) => (
                        <option key={u.id} value={u.unitNumber}>
                          {u.unitNumber}
                        </option>
                      ))}
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Deposit T1 (Rp)</label>
              <input
                type="text"
                value={newT1}
                onChange={(e) => setNewT1(formatDotNumber(e.target.value))}
                placeholder="500.000"
                className="h-9 w-28 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Tgl T1</label>
              <input
                type="date"
                value={newTglT1}
                onChange={(e) => setNewTglT1(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Deposit T2 (Rp)</label>
              <input
                type="text"
                value={newT2}
                onChange={(e) => setNewT2(formatDotNumber(e.target.value))}
                placeholder="0"
                className="h-9 w-28 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Tgl T2</label>
              <input
                type="date"
                value={newTglT2}
                onChange={(e) => setNewTglT2(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Rekening Refund</label>
              <input
                type="text"
                value={newRekening}
                onChange={(e) => setNewRekening(e.target.value)}
                placeholder="BCA 1234567890"
                className="h-9 w-40 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
              />
            </div>
            <button
              type="submit"
              disabled={savingAdd}
              className="h-9 px-4 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer disabled:opacity-60"
            >
              {savingAdd ? "Menyimpan..." : "Simpan Data Deposit"}
            </button>
          </div>
        </form>
      )}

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
                    <div className="font-bold">{adj?.bankAccount || a.rekeningPenghuni || "-"}</div>
                    <div className="text-gray-500">{adj?.nameAccount || a.nama || "-"}</div>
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
                      <div className="flex flex-col gap-1.5 min-w-[210px]">
                        <div className="grid grid-cols-2 gap-1">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={depT1}
                            onChange={(e) => setDepT1(formatDotNumber(e.target.value))}
                            placeholder="Deposit T1"
                            className="h-7 px-2 rounded border text-xs font-semibold"
                          />
                          <input
                            type="date"
                            value={tglDepT1}
                            onChange={(e) => setTglDepT1(e.target.value)}
                            className="h-7 px-1 rounded border text-[10px]"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={depT2}
                            onChange={(e) => setDepT2(formatDotNumber(e.target.value))}
                            placeholder="Deposit T2"
                            className="h-7 px-2 rounded border text-xs font-semibold"
                          />
                          <input
                            type="date"
                            value={tglDepT2}
                            onChange={(e) => setTglDepT2(e.target.value)}
                            className="h-7 px-1 rounded border text-[10px]"
                          />
                        </div>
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
                            disabled={savingEdit}
                            onClick={() => handleSaveAdjustment(a.id)}
                            className="flex-1 py-1 rounded bg-[#65C484] text-[10px] font-bold cursor-pointer disabled:opacity-60"
                          >
                            {savingEdit ? "Menyimpan..." : "Simpan"}
                          </button>
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => setEditingId(null)}
                            className="px-2 py-1 rounded bg-gray-200 text-[10px] font-bold cursor-pointer disabled:opacity-60"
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
                            setDepT1(formatDotNumber(t1));
                            setTglDepT1(a.tanggalDeposit || "");
                            setDepT2(formatDotNumber(t2));
                            setTglDepT2(a.tanggalDepositTermin2 || "");
                            setPotongan(formatDotNumber(pot));
                            setCatatan(adj?.catatanPotongan || "");
                            setBankAccount(adj?.bankAccount || a.rekeningPenghuni || "");
                            setNameAccount(adj?.nameAccount || a.nama);
                            setCheckOutDate(adj?.checkOutDate || a.tanggalSelesaiKontrak);
                            setStatusRefund(adj?.statusRefund || "On Progress");
                          }}
                          className="px-3 py-1 rounded-lg bg-[#FFD66B] hover:bg-[#F5B014] text-[11px] font-bold text-gray-900 cursor-pointer"
                        >
                          Edit / Atur RFD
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
