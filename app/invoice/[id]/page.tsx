"use client";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { InvoiceRecord } from "@/lib/types";
import { generateFinanceInvoicePdfBlob, triggerBlobDownload } from "@/lib/pdf-generator";

interface InvoicePayload {
  invoice: InvoiceRecord;
  tenant: { nama: string; noWhatsapp: string; email: string } | null;
  propertyName: string;
}

const formatRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export default function PublicInvoicePreviewPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<InvoicePayload | null>(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/invoice/${encodeURIComponent(params.id)}?t=${Date.now()}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Invoice tidak ditemukan.");
        return res.json();
      })
      .then((json) => setData(json))
      .catch((err) => setError(err.message || "Gagal memuat invoice."));
  }, [params?.id]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#F5F6FA] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-gray-200 p-8 max-w-md w-full text-center space-y-2 shadow-sm">
          <h1 className="text-base font-extrabold text-gray-900">Invoice Tidak Ditemukan</h1>
          <p className="text-xs text-gray-500">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F5F6FA] flex items-center justify-center p-4">
        <p className="text-xs font-bold text-gray-500">Memuat Invoice...</p>
      </div>
    );
  }

  const { invoice: inv, tenant, propertyName } = data;
  const sewaTotal = (inv.biayaSewa || 0) * (inv.jumlahPeriode || 1);
  const depTotal = (inv.depositTerm1 || 0) + (inv.depositTerm2 || 0);
  const totalTagihan =
    inv.typeInvoice === "CSI" && inv.biayaSewa ? sewaTotal + depTotal : inv.jumlahTagihan;
  const terbayar =
    inv.typeInvoice === "CSI"
      ? (inv.downPayment || 0) + (inv.fullPayment || 0)
      : Math.max(0, totalTagihan - inv.sisaTagihan);
  const sisaTagihan =
    inv.status === "Paid" ? 0 : Math.max(0, totalTagihan - terbayar);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      let logoBytes: Uint8Array | null = null;
      try {
        const res = await fetch("/logo-familien.jpg");
        if (res.ok) logoBytes = new Uint8Array(await res.arrayBuffer());
      } catch {
        logoBytes = null;
      }
      const blob = generateFinanceInvoicePdfBlob(
        {
          nomorInvoice: inv.nomorInvoice,
          tanggalInvoice: inv.tanggalInvoice,
          jatuhTempo: inv.jatuhTempo,
          kodeProperty: inv.kodeProperty,
          nomorProperty: inv.nomorProperty,
          namaPenghuni: tenant?.nama || "-",
          deskripsi:
            inv.typeInvoice === "CSI"
              ? `Tagihan Sewa & Deposit Unit ${inv.kodeProperty} - ${inv.nomorProperty}`
              : `Pengeluaran: ${inv.reqBiaya || "Operasional Unit"}`,
          jumlahPeriode: inv.jumlahPeriode || 1,
          sewaFormatted: formatRp(sewaTotal),
          depositFormatted: formatRp(depTotal),
          totalTagihanFormatted: formatRp(totalTagihan),
          dpFormatted: formatRp(inv.downPayment || 0),
          fullPaymentFormatted: formatRp(inv.fullPayment || 0),
          terbayarFormatted: formatRp(terbayar),
          sisaFormatted: formatRp(sisaTagihan),
          status: inv.status,
        },
        logoBytes
      );
      triggerBlobDownload(blob, `Invoice-${inv.nomorInvoice}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6FA] py-6 px-4">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Top Action Bar */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-gray-200 px-5 py-3 shadow-xs">
          <span className="text-xs font-extrabold text-gray-800">
            Preview Invoice — {inv.nomorInvoice}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-800 cursor-pointer"
            >
              Cetak / Print
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadPdf}
              className="px-5 py-2 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] text-xs font-extrabold text-gray-900 cursor-pointer disabled:opacity-60"
            >
              {downloading ? "Menyiapkan PDF..." : "Download PDF Invoice"}
            </button>
          </div>
        </div>

        {/* Invoice Card */}
        <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-md">
          {/* Navy Header */}
          <div className="bg-[#1E293B] text-white px-7 py-6 flex flex-wrap items-center justify-between gap-4 border-b-4 border-[#F5B014]">
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-familien.jpg"
                alt="Familien Haus Living"
                className="w-14 h-14 rounded-2xl object-cover border-2 border-[#F5B014]"
              />
              <div>
                <h1 className="text-lg font-extrabold tracking-wide">FAMILIEN HAUS LIVING</h1>
                <p className="text-xs text-slate-300">Property Management &amp; Living Services</p>
                <p className="text-[11px] text-[#F5B014] font-semibold mt-0.5">
                  Official Rental &amp; Deposit Invoice
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black text-[#F5B014] tracking-wider">INVOICE</p>
              <p className="text-xs font-bold mt-0.5">No: {inv.nomorInvoice}</p>
              <span
                className={`inline-block mt-1.5 px-3 py-0.5 rounded-full text-[10px] font-extrabold ${
                  inv.status === "Paid"
                    ? "bg-emerald-500 text-white"
                    : "bg-amber-400 text-gray-900"
                }`}
              >
                {inv.status.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="p-7 space-y-6 text-xs">
            {/* 2-Column Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-1">
                <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                  Ditagihkan Kepada
                </p>
                <p className="text-sm font-extrabold text-gray-900">{tenant?.nama || "-"}</p>
                <p className="text-gray-600">
                  Properti: <strong className="text-gray-900">{propertyName}</strong>
                </p>
                <p className="text-gray-600">
                  No. Unit: <strong className="text-gray-900">{inv.nomorProperty}</strong>
                </p>
                {tenant?.noWhatsapp && (
                  <p className="text-gray-500">WA: {tenant.noWhatsapp}</p>
                )}
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-1">
                <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                  Detail Tanggal
                </p>
                <p className="text-gray-700">
                  Tanggal Invoice: <strong className="text-gray-900">{inv.tanggalInvoice}</strong>
                </p>
                <p className="text-red-700">
                  Jatuh Tempo: <strong>{inv.jatuhTempo}</strong>
                </p>
                <p className="text-gray-700">
                  Periode Sewa: <strong>{inv.jumlahPeriode || 1} Periode</strong>
                </p>
              </div>
            </div>

            {/* Table */}
            <div className="rounded-2xl border border-gray-200 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#1E293B] text-white">
                  <tr>
                    <th className="p-3 font-bold">No</th>
                    <th className="p-3 font-bold">Rincian Tagihan</th>
                    <th className="p-3 font-bold">Qty</th>
                    <th className="p-3 font-bold text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="p-3 font-bold">1</td>
                    <td className="p-3 font-semibold text-gray-800">
                      Biaya Sewa Unit {inv.kodeProperty} - {inv.nomorProperty}
                    </td>
                    <td className="p-3">{inv.jumlahPeriode || 1}x</td>
                    <td className="p-3 font-bold text-right">{formatRp(sewaTotal)}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold">2</td>
                    <td className="p-3 font-semibold text-gray-800">
                      Uang Jaminan (Deposit Termin 1 &amp; Termin 2)
                    </td>
                    <td className="p-3">1x</td>
                    <td className="p-3 font-bold text-right">{formatRp(depTotal)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Summary Box */}
            <div className="flex justify-end">
              <div className="w-full sm:w-80 rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden">
                <div className="p-4 space-y-2">
                  <div className="flex justify-between text-gray-600">
                    <span>Total Tagihan</span>
                    <span className="font-bold text-gray-900">{formatRp(totalTagihan)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Down Payment (DP)</span>
                    <span className="font-semibold">{formatRp(inv.downPayment || 0)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Full Payment</span>
                    <span className="font-semibold">{formatRp(inv.fullPayment || 0)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-emerald-800 font-bold">
                    <span>Sudah Terbayar</span>
                    <span>{formatRp(terbayar)}</span>
                  </div>
                </div>
                <div className="bg-[#1E293B] px-4 py-3 flex justify-between items-center">
                  <span className="font-extrabold text-[#F5B014]">SISA TAGIHAN</span>
                  <span className="text-sm font-black text-white">{formatRp(sisaTagihan)}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 text-[11px] text-gray-500 space-y-1">
              <p className="font-bold text-gray-700">Catatan Pembayaran:</p>
              <p>• Mohon lakukan pelunasan sebelum tanggal jatuh tempo yang tertera.</p>
              <p>• Simpan dokumen invoice ini sebagai bukti transaksi resmi Familien Haus Living.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
