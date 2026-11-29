"use client";
import React, { useState } from "react";
import { LogisticsItem, StockPurchase, VendorPayment, VendorSupplier } from "@/lib/types";
import { formatDotNumber, parseDotNumber } from "@/lib/currency";
import { PopupState } from "./PopupFeedback";

const formatRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

interface VendorSupplySectionProps {
  mode: "purchases" | "payments";
  vendors: VendorSupplier[];
  logistics: LogisticsItem[];
  stockPurchases: StockPurchase[];
  vendorPayments: VendorPayment[];
  onRefresh: () => Promise<void>;
  onNotify: (p: Omit<PopupState, "open">) => void;
}

export function VendorSupplySection({
  mode,
  vendors,
  logistics,
  stockPurchases,
  vendorPayments,
  onRefresh,
  onNotify,
}: VendorSupplySectionProps) {
  // Pembelian Stok state
  const [supplierId, setSupplierId] = useState(vendors[0]?.id || "");
  const [itemId, setItemId] = useState(logistics[0]?.id || "");
  const [qty, setQty] = useState("5");
  const [hargaBeli, setHargaBeli] = useState("150.000");

  // Supplier baru state
  const [supplierName, setSupplierName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  // Pembayaran Vendor state
  const [namaVendor, setNamaVendor] = useState("WADS SIPIL");
  const [pic, setPic] = useState("WADUNG");
  const [nomorUnit, setNomorUnit] = useState("");
  const [jenisPerbaikan, setJenisPerbaikan] = useState("");
  const [vpQty, setVpQty] = useState("1");
  const [vpSatuan, setVpSatuan] = useState("Unit");
  const [vpHarga, setVpHarga] = useState("50.000");

  const inputCls =
    "w-full h-8 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold text-gray-800";
  const labelCls = "block text-[11px] font-bold text-gray-800 mb-1";

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "stock-purchase",
        tanggal: new Date().toISOString().slice(0, 10),
        supplierId,
        itemId,
        qty: Number(qty || 1),
        hargaBeliSatuan: parseDotNumber(hargaBeli),
      }),
    });
    if (res.ok) {
      await onRefresh();
      onNotify({
        type: "success",
        title: "Pembelian Stok Tercatat",
        message: "Stok material di gudang otomatis bertambah.",
      });
    }
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim()) return;
    const res = await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "vendor-create",
        supplierName,
        contactPerson,
        phone,
        address,
      }),
    });
    if (res.ok) {
      setSupplierName("");
      setContactPerson("");
      setPhone("");
      setAddress("");
      await onRefresh();
      onNotify({ type: "success", title: "Supplier Ditambahkan", message: "Master vendor diperbarui." });
    }
  };

  const handleAddVendorPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomorUnit.trim() || !jenisPerbaikan.trim()) return;
    const res = await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "vendor-payment-create",
        namaVendor,
        pic,
        tanggal: new Date().toISOString().slice(0, 10),
        nomorUnit,
        jenisPerbaikan,
        qty: Number(vpQty || 1),
        satuan: vpSatuan,
        hargaSatuan: parseDotNumber(vpHarga),
      }),
    });
    if (res.ok) {
      setNomorUnit("");
      setJenisPerbaikan("");
      await onRefresh();
      onNotify({
        type: "success",
        title: "Tagihan Vendor Dicatat",
        message: "Daftar Pembayaran Vendor berhasil diperbarui.",
      });
    }
  };

  const handleMarkPaid = async (id: string) => {
    await fetch("/api/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "vendor-payment-paid", id }),
    });
    await onRefresh();
    onNotify({ type: "success", title: "Lunas", message: "Pembayaran vendor ditandai Paid." });
  };

  if (mode === "purchases") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Form Pembelian Stok */}
          <form
            onSubmit={handlePurchase}
            className="lg:col-span-5 bg-white rounded-3xl border border-gray-200 p-5 space-y-3"
          >
            <h3 className="text-sm font-extrabold text-gray-900">
              Pembelian Stok Masuk (Dari Supplier)
            </h3>
            <div>
              <label className={labelCls}>Supplier</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className={inputCls}
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.supplierName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Material Gudang</label>
              <select
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                className={inputCls}
              >
                {logistics.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.sku} — {l.name} (Stok: {l.stock})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>Qty Masuk</label>
                <input
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Harga Beli / Satuan (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={hargaBeli}
                  onChange={(e) => setHargaBeli(formatDotNumber(e.target.value))}
                  className={inputCls}
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
            >
              Simpan Pembelian Stok
            </button>
          </form>

          {/* Master Vendor & Supply */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-gray-900">
              Master Vendor & Supply ({vendors.length})
            </h3>
            <form onSubmit={handleAddSupplier} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <input
                type="text"
                required
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="Nama Supplier *"
                className={inputCls}
              />
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Kontak Person"
                className={inputCls}
              />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="No. HP"
                className={inputCls}
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Alamat"
                className={inputCls}
              />
              <button
                type="submit"
                className="h-8 rounded-xl bg-[#F5B014] text-xs font-bold text-gray-900 cursor-pointer"
              >
                + Supplier
              </button>
            </form>

            <div className="overflow-x-auto max-h-60 overflow-y-auto border border-gray-100 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b text-gray-600">
                  <tr>
                    <th className="p-2.5 font-bold">Supplier</th>
                    <th className="p-2.5 font-bold">Kontak</th>
                    <th className="p-2.5 font-bold">No. HP</th>
                    <th className="p-2.5 font-bold">Alamat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {vendors.map((v) => (
                    <tr key={v.id}>
                      <td className="p-2.5 font-bold text-gray-900">{v.supplierName}</td>
                      <td className="p-2.5">{v.contactPerson || "-"}</td>
                      <td className="p-2.5">{v.phone || "-"}</td>
                      <td className="p-2.5 text-gray-500">{v.address || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Riwayat Pembelian Stok */}
        {stockPurchases.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 p-4">
            <h4 className="text-xs font-extrabold text-gray-900 mb-2">
              Riwayat Pembelian Stok Masuk
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b text-gray-600">
                  <tr>
                    <th className="p-2 font-bold">Tanggal</th>
                    <th className="p-2 font-bold">Supplier</th>
                    <th className="p-2 font-bold">Material</th>
                    <th className="p-2 font-bold">Qty</th>
                    <th className="p-2 font-bold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stockPurchases.map((sp) => (
                    <tr key={sp.id}>
                      <td className="p-2">{sp.tanggal}</td>
                      <td className="p-2 font-semibold">{sp.supplierName}</td>
                      <td className="p-2 font-bold">{sp.itemName}</td>
                      <td className="p-2">+{sp.qty}</td>
                      <td className="p-2 font-extrabold">{formatRp(sp.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* MODE: DAFTAR PEMBAYARAN VENDOR */
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleAddVendorPayment}
        className="lg:col-span-4 bg-white rounded-3xl border border-gray-200 p-5 space-y-2.5"
      >
        <h3 className="text-sm font-extrabold text-gray-900">
          Catat Pekerjaan Vendor Eksternal
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Nama Vendor *</label>
            <input
              type="text"
              required
              value={namaVendor}
              onChange={(e) => setNamaVendor(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>PIC Vendor</label>
            <input
              type="text"
              value={pic}
              onChange={(e) => setPic(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Unit *</label>
          <input
            type="text"
            required
            value={nomorUnit}
            onChange={(e) => setNomorUnit(e.target.value)}
            placeholder="Contoh: 1/C07/10"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Jenis Perbaikan Vendor *</label>
          <input
            type="text"
            required
            value={jenisPerbaikan}
            onChange={(e) => setJenisPerbaikan(e.target.value)}
            placeholder="Contoh: Nat KM / Waterproofing"
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className={labelCls}>Qty</label>
            <input
              type="number"
              min={1}
              value={vpQty}
              onChange={(e) => setVpQty(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Satuan</label>
            <input
              type="text"
              value={vpSatuan}
              onChange={(e) => setVpSatuan(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Harga (Rp)</label>
            <input
              type="text"
              inputMode="numeric"
              value={vpHarga}
              onChange={(e) => setVpHarga(formatDotNumber(e.target.value))}
              className={inputCls}
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full py-2 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
        >
          Simpan Tagihan Vendor
        </button>
      </form>

      <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-200 p-5 overflow-x-auto">
        <h3 className="text-sm font-extrabold text-gray-900 mb-3">
          Daftar Pembayaran Vendor ({vendorPayments.length})
        </h3>
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 border-b text-gray-600">
            <tr>
              <th className="p-2.5 font-bold">Vendor</th>
              <th className="p-2.5 font-bold">Tanggal</th>
              <th className="p-2.5 font-bold">Unit</th>
              <th className="p-2.5 font-bold">Jenis Perbaikan</th>
              <th className="p-2.5 font-bold">Total</th>
              <th className="p-2.5 font-bold">Status</th>
              <th className="p-2.5 font-bold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {vendorPayments.map((vp) => (
              <tr key={vp.id}>
                <td className="p-2.5 font-bold text-gray-900">
                  {vp.namaVendor}
                  <div className="text-[10px] font-normal text-gray-500">PIC: {vp.pic}</div>
                </td>
                <td className="p-2.5">{vp.tanggal}</td>
                <td className="p-2.5 font-bold">{vp.nomorUnit}</td>
                <td className="p-2.5">
                  {vp.jenisPerbaikan} ({vp.qty} {vp.satuan})
                </td>
                <td className="p-2.5 font-extrabold">{formatRp(vp.total)}</td>
                <td className="p-2.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      vp.status === "Paid"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {vp.status}
                  </span>
                </td>
                <td className="p-2.5">
                  {vp.status === "Unpaid" && (
                    <button
                      type="button"
                      onClick={() => handleMarkPaid(vp.id)}
                      className="px-3 py-1 rounded-lg bg-[#FFD66B] hover:bg-[#F5B014] text-[10px] font-bold text-gray-900 cursor-pointer"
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
    </div>
  );
}
