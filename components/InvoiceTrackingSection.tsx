"use client";
import React, { useState } from "react";
import { InvoiceRecord, PropertyMaster, UnitMaster } from "@/lib/types";
import { formatDotNumber, parseDotNumber } from "@/lib/currency";
import { SplitDateInput } from "./SplitDateInput";
import { PopupState } from "./PopupFeedback";

interface InvoiceTrackingSectionProps {
  invoices: InvoiceRecord[];
  properties: PropertyMaster[];
  units: UnitMaster[];
  onRefresh: () => Promise<void>;
  onNotify: (p: Omit<PopupState, "open">) => void;
}

const formatRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export function InvoiceTrackingSection({
  invoices,
  properties,
  units,
  onRefresh,
  onNotify,
}: InvoiceTrackingSectionProps) {
  const [mode, setMode] = useState<"list" | "form">("list");
  const [editingId, setEditingId] = useState<string>("");

  const [kodeProperty, setKodeProperty] = useState(properties[0]?.code || "PRS");
  const [nomorProperty, setNomorProperty] = useState("");
  const [typeInvoice, setTypeInvoice] = useState<"CSI" | "CSO">("CSI");
  const [nomorInvoice, setNomorInvoice] = useState("");
  const [status, setStatus] = useState<"Open" | "Paid">("Open");

  // Cash In
  const [downPayment, setDownPayment] = useState("");
  const [tglDownPayment, setTglDownPayment] = useState("");
  const [fullPayment, setFullPayment] = useState("");
  const [tglFullPayment, setTglFullPayment] = useState("");
  const [depositTerm1, setDepositTerm1] = useState("");
  const [tglDepositTerm1, setTglDepositTerm1] = useState("");
  const [depositTerm2, setDepositTerm2] = useState("");
  const [tglDepositTerm2, setTglDepositTerm2] = useState("");
  const [biayaSewa, setBiayaSewa] = useState("");
  const [jumlahPeriode, setJumlahPeriode] = useState("1");
  const [fakturBerulang, setFakturBerulang] = useState(false);

  // Cash Out
  const [reqBiaya, setReqBiaya] = useState("");
  const [qtyOut, setQtyOut] = useState("1");
  const [hargaSatuanOut, setHargaSatuanOut] = useState("");

  const totalPaid = parseDotNumber(downPayment) + parseDotNumber(fullPayment);
  const totalDeposit = parseDotNumber(depositTerm1) + parseDotNumber(depositTerm2);
  const totalSewa = parseDotNumber(biayaSewa) * Math.max(1, Number(jumlahPeriode || 1));
  const totalOut = parseDotNumber(hargaSatuanOut) * Math.max(1, Number(qtyOut || 1));

  const propertyUnits = units.filter((u) => !kodeProperty || u.propertyCode === kodeProperty);

  const openNewForm = () => {
    setEditingId("");
    setKodeProperty(properties[0]?.code || "PRS");
    setNomorProperty("");
    setTypeInvoice("CSI");
    setNomorInvoice("");
    setStatus("Open");
    setDownPayment("");
    setTglDownPayment("");
    setFullPayment("");
    setTglFullPayment("");
    setDepositTerm1("");
    setTglDepositTerm1("");
    setDepositTerm2("");
    setTglDepositTerm2("");
    setBiayaSewa("");
    setJumlahPeriode("1");
    setFakturBerulang(false);
    setReqBiaya("");
    setQtyOut("1");
    setHargaSatuanOut("");
    setMode("form");
  };

  const openEditForm = (inv: InvoiceRecord) => {
    setEditingId(inv.id);
    setKodeProperty(inv.kodeProperty);
    setNomorProperty(inv.nomorProperty);
    setTypeInvoice(inv.typeInvoice);
    setNomorInvoice(inv.nomorInvoice);
    setStatus(inv.status);
    setDownPayment(inv.downPayment ? formatDotNumber(inv.downPayment) : "");
    setTglDownPayment(inv.tglDownPayment || "");
    setFullPayment(inv.fullPayment ? formatDotNumber(inv.fullPayment) : "");
    setTglFullPayment(inv.tglFullPayment || "");
    setDepositTerm1(inv.depositTerm1 ? formatDotNumber(inv.depositTerm1) : "");
    setTglDepositTerm1(inv.tglDepositTerm1 || "");
    setDepositTerm2(inv.depositTerm2 ? formatDotNumber(inv.depositTerm2) : "");
    setTglDepositTerm2(inv.tglDepositTerm2 || "");
    setBiayaSewa(inv.biayaSewa ? formatDotNumber(inv.biayaSewa) : "");
    setJumlahPeriode(String(inv.jumlahPeriode || 1));
    setFakturBerulang(Boolean(inv.fakturBerulang));
    setReqBiaya(inv.reqBiaya || "");
    setQtyOut(String(inv.qtyOut || 1));
    setHargaSatuanOut(inv.hargaSatuanOut ? formatDotNumber(inv.hargaSatuanOut) : "");
    setMode("form");
  };

  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const jumlahTagihan =
      typeInvoice === "CSI" ? totalSewa || totalPaid || totalDeposit : totalOut;
    const sisaTagihan =
      status === "Paid" ? 0 : Math.max(0, jumlahTagihan - totalPaid);

    const res = await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "invoice-save",
        invoice: {
          id: editingId || undefined,
          tanggalInvoice: new Date().toISOString().slice(0, 10),
          kodeProperty,
          nomorProperty: nomorProperty || "2/C01/06",
          typeInvoice,
          nomorInvoice,
          status,
          jatuhTempo: tglFullPayment || new Date().toISOString().slice(0, 10),
          jumlahTagihan,
          sisaTagihan,
          downPayment: parseDotNumber(downPayment),
          tglDownPayment,
          fullPayment: parseDotNumber(fullPayment),
          tglFullPayment,
          depositTerm1: parseDotNumber(depositTerm1),
          tglDepositTerm1,
          depositTerm2: parseDotNumber(depositTerm2),
          tglDepositTerm2,
          biayaSewa: parseDotNumber(biayaSewa),
          jumlahPeriode: Number(jumlahPeriode || 1),
          fakturBerulang,
          reqBiaya,
          qtyOut: Number(qtyOut || 1),
          hargaSatuanOut: parseDotNumber(hargaSatuanOut),
        },
      }),
    });

    if (res.ok) {
      await onRefresh();
      setMode("list");
      onNotify({
        type: "success",
        title: "Invoice Tersimpan",
        message: "Data Invoice & rincian Cash In / Cash Out berhasil disimpan.",
      });
    } else {
      onNotify({ type: "error", title: "Gagal", message: "Gagal menyimpan invoice." });
    }
  };

  const inputCls =
    "w-full h-8 px-2.5 rounded-lg bg-white border border-gray-200 text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F5B014]";

  if (mode === "form") {
    return (
      <form onSubmit={handleSaveInvoice} className="space-y-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 mb-1">
                Kode Property
              </label>
              <select
                value={kodeProperty}
                onChange={(e) => setKodeProperty(e.target.value)}
                className="h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              >
                {properties.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-500 mb-1">
                Nomor Property
              </label>
              <select
                value={nomorProperty}
                onChange={(e) => setNomorProperty(e.target.value)}
                className="h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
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
              <label className="block text-[10px] font-bold text-gray-500 mb-1">
                Tipe & Status
              </label>
              <div className="flex gap-1.5">
                <select
                  value={typeInvoice}
                  onChange={(e) => setTypeInvoice(e.target.value as "CSI" | "CSO")}
                  className="h-8 px-2 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                >
                  <option value="CSI">CSI (Cash In)</option>
                  <option value="CSO">CSO (Cash Out)</option>
                </select>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "Open" | "Paid")}
                  className="h-8 px-2 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
                >
                  <option value="Open">Open</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMode("list")}
            className="px-4 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold cursor-pointer"
          >
            Kembali ke Invoice Tracking
          </button>
        </div>

        {/* PAGE 15: CASH IN & CASH OUT DUAL PANEL */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* LEFT: CASH IN */}
          <div className="bg-[#EFEFEF] rounded-3xl border border-gray-300 p-4 space-y-3">
            <div className="flex justify-center -mt-7 mb-1">
              <span className="px-8 py-1.5 rounded-full bg-[#7BB6FF] border border-[#3E84E5] text-xs font-extrabold text-gray-900 shadow-xs">
                Cash In
              </span>
            </div>

            {/* Block 1: Down Payment & Full Payment */}
            <div className="bg-[#F8F8F8] rounded-2xl p-3 border border-gray-200 grid grid-cols-12 gap-2 items-center text-xs">
              <div className="col-span-4 space-y-1.5">
                <label className="block text-[11px] font-bold">Down Payment</label>
                <div className="flex items-center gap-1">
                  <span className="font-bold">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={downPayment}
                    onChange={(e) => setDownPayment(formatDotNumber(e.target.value))}
                    placeholder="Ketik"
                    className={inputCls}
                  />
                </div>
                <label className="block text-[10px] font-bold">Tgl. Down Payment</label>
                <SplitDateInput value={tglDownPayment} onChange={setTglDownPayment} />
              </div>

              <div className="col-span-5 space-y-1.5">
                <label className="block text-[11px] font-bold">Full Payment</label>
                <div className="flex items-center gap-1">
                  <span className="font-bold">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={fullPayment}
                    onChange={(e) => setFullPayment(formatDotNumber(e.target.value))}
                    placeholder="Ketik"
                    className={inputCls}
                  />
                </div>
                <label className="block text-[10px] font-bold">Tgl. Full Payment</label>
                <SplitDateInput value={tglFullPayment} onChange={setTglFullPayment} />
              </div>

              <div className="col-span-3 text-right">
                <p className="text-[11px] font-bold text-gray-700">Total Paid</p>
                <p className="text-xs font-extrabold text-gray-900 mt-1">{formatRp(totalPaid)}</p>
              </div>
            </div>

            {/* Block 2: Deposit Term 1 & Term 2 */}
            <div className="bg-[#F8F8F8] rounded-2xl p-3 border border-gray-200 grid grid-cols-12 gap-2 items-center text-xs">
              <div className="col-span-4 space-y-1.5">
                <label className="block text-[11px] font-bold">Deposit Term 1</label>
                <div className="flex items-center gap-1">
                  <span className="font-bold">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={depositTerm1}
                    onChange={(e) => setDepositTerm1(formatDotNumber(e.target.value))}
                    placeholder="Ketik"
                    className={inputCls}
                  />
                </div>
                <label className="block text-[10px] font-bold">Tgl. Deposit Term 1</label>
                <SplitDateInput value={tglDepositTerm1} onChange={setTglDepositTerm1} />
              </div>

              <div className="col-span-5 space-y-1.5">
                <label className="block text-[11px] font-bold">Deposit Term 2</label>
                <div className="flex items-center gap-1">
                  <span className="font-bold">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={depositTerm2}
                    onChange={(e) => setDepositTerm2(formatDotNumber(e.target.value))}
                    placeholder="Ketik"
                    className={inputCls}
                  />
                </div>
                <label className="block text-[10px] font-bold">Tgl. Deposit Term 2</label>
                <SplitDateInput value={tglDepositTerm2} onChange={setTglDepositTerm2} />
              </div>

              <div className="col-span-3 text-right">
                <p className="text-[11px] font-bold text-gray-700">Total Deposit</p>
                <p className="text-xs font-extrabold text-gray-900 mt-1">
                  {formatRp(totalDeposit)}
                </p>
              </div>
            </div>

            {/* Block 3: Biaya Sewa */}
            <div className="bg-[#F8F8F8] rounded-2xl p-3 border border-gray-200 grid grid-cols-12 gap-2 items-center text-xs">
              <div className="col-span-9 space-y-2">
                <div className="grid grid-cols-2 gap-2 items-end">
                  <div>
                    <label className="block text-[11px] font-bold mb-1">Biaya Sewa</label>
                    <div className="flex items-center gap-1">
                      <span className="font-bold">Rp</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={biayaSewa}
                        onChange={(e) => setBiayaSewa(formatDotNumber(e.target.value))}
                        placeholder="Ketik"
                        className={inputCls}
                      />
                      <span className="text-[10px] font-semibold shrink-0">/ Periode</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">Jumlah Periode</label>
                    <select
                      value={jumlahPeriode}
                      onChange={(e) => setJumlahPeriode(e.target.value)}
                      className={inputCls}
                    >
                      {[1, 2, 3, 6, 12].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fakturBerulang}
                    onChange={(e) => setFakturBerulang(e.target.checked)}
                  />
                  Faktur Berulang Sesuai Kontrak
                </label>
              </div>

              <div className="col-span-3 text-right">
                <p className="text-[11px] font-bold text-gray-700">Total Sewa</p>
                <p className="text-xs font-extrabold text-gray-900 mt-1">{formatRp(totalSewa)}</p>
              </div>
            </div>
          </div>

          {/* RIGHT: CASH OUT */}
          <div className="bg-[#EFEFEF] rounded-3xl border border-gray-300 p-5 space-y-4">
            <div className="flex justify-center -mt-8 mb-2">
              <span className="px-8 py-1.5 rounded-full bg-[#FFD699] border border-[#E09B3D] text-xs font-extrabold text-gray-900 shadow-xs">
                Cash Out
              </span>
            </div>

            <div className="bg-[#F8F8F8] rounded-2xl p-4 border border-gray-200 space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold mb-1">Req. Biaya</label>
                <input
                  type="text"
                  value={reqBiaya}
                  onChange={(e) => setReqBiaya(e.target.value)}
                  placeholder="Contoh: Perbaikan AC / Pembelian Material / DSP"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold mb-1">Jumlah</label>
                  <select
                    value={qtyOut}
                    onChange={(e) => setQtyOut(e.target.value)}
                    className={inputCls}
                  >
                    {[1, 2, 3, 4, 5, 10].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">Biaya / Satuan</label>
                  <div className="flex items-center gap-1">
                    <span className="font-bold">Rp</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={hargaSatuanOut}
                      onChange={(e) => setHargaSatuanOut(formatDotNumber(e.target.value))}
                      placeholder="Ketik"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-200 flex items-center justify-between">
                <span className="font-bold text-gray-700">Total Cash Out</span>
                <span className="text-sm font-extrabold text-gray-900">{formatRp(totalOut)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
            >
              Simpan Invoice Cash In / Cash Out
            </button>
          </div>
        </div>
      </form>
    );
  }

  /* PAGE 14: INVOICE TRACKING TABLE */
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-gray-200 p-5 space-y-4">
        <h3 className="text-base font-extrabold text-gray-900 text-center">Invoice Tracking</h3>

        <div className="overflow-x-auto max-h-[520px] overflow-y-auto rounded-xl border border-gray-200">
          <table className="w-full text-center text-xs">
            <thead className="bg-gray-100 border-b border-gray-200 text-gray-800 sticky top-0">
              <tr>
                <th className="p-2.5 font-bold">Tanggal Invoice</th>
                <th className="p-2.5 font-bold">Property</th>
                <th className="p-2.5 font-bold">Nomor Property</th>
                <th className="p-2.5 font-bold">Type Invoice</th>
                <th className="p-2.5 font-bold">Nomor Invoice</th>
                <th className="p-2.5 font-bold">Status</th>
                <th className="p-2.5 font-bold">Jatuh Tempo</th>
                <th className="p-2.5 font-bold">Jumlah Tagihan</th>
                <th className="p-2.5 font-bold">Sisa Tagihan</th>
                <th className="p-2.5 font-bold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {invoices.map((inv, idx) => (
                <tr
                  key={inv.id}
                  className={idx % 2 === 0 ? "bg-[#C9DDFB]/75" : "bg-[#E6EFFC]/60"}
                >
                  <td className="p-2.5 font-bold">{inv.tanggalInvoice}</td>
                  <td className="p-2.5 font-bold">{inv.kodeProperty}</td>
                  <td className="p-2.5 font-bold">{inv.nomorProperty}</td>
                  <td className="p-2.5 font-bold">{inv.typeInvoice}</td>
                  <td className="p-2.5 font-bold">{inv.nomorInvoice}</td>
                  <td className="p-2.5 font-bold">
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
                  <td className="p-2.5 font-bold">{inv.jatuhTempo}</td>
                  <td className="p-2.5 font-bold">{formatRp(inv.jumlahTagihan)}</td>
                  <td className="p-2.5 font-bold">{formatRp(inv.sisaTagihan)}</td>
                  <td className="p-2.5">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditForm(inv)}
                        className="px-3 py-1 rounded-full bg-[#FFD66B] hover:bg-[#F5B014] border border-[#E0A100] text-[11px] font-bold text-gray-900 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(inv)}
                        className="px-3 py-1 rounded-full bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-[11px] font-bold text-gray-900 cursor-pointer"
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

        <div className="flex justify-end">
          <button
            type="button"
            onClick={openNewForm}
            className="px-6 py-2 rounded-full bg-[#F5B014] hover:bg-[#E09F0D] text-xs font-extrabold text-gray-900 shadow-sm cursor-pointer"
          >
            + Add New Invoice
          </button>
        </div>
      </div>
    </div>
  );
}
