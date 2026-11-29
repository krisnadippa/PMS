"use client";
import React, { useState } from "react";
import { DailyTask } from "@/lib/types";
import { PopupState } from "./PopupFeedback";

interface DailyTaskBoardSectionProps {
  dailyTasks: DailyTask[];
  onRefresh: () => Promise<void>;
  onNotify: (p: Omit<PopupState, "open">) => void;
}

export function DailyTaskBoardSection({
  dailyTasks,
  onRefresh,
  onNotify,
}: DailyTaskBoardSectionProps) {
  const [divisi, setDivisi] = useState("Teknis");
  const [pic, setPic] = useState("");
  const [unitProject, setUnitProject] = useState("");
  const [pekerjaan, setPekerjaan] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [jam, setJam] = useState("09:00 WIB");
  const [linkUpdate, setLinkUpdate] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pekerjaan.trim()) return;
    const res = await fetch("/api/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "daily-task-create",
        tanggal: new Date().toISOString().slice(0, 10),
        divisi,
        pic: pic || "Team FHL",
        unitProject: unitProject || "-",
        pekerjaan,
        deskripsi,
        jam,
        linkUpdate,
      }),
    });
    if (res.ok) {
      setPekerjaan("");
      setDeskripsi("");
      setLinkUpdate("");
      await onRefresh();
      onNotify({
        type: "success",
        title: "Agenda Ditambahkan",
        message: "Papan Kerja Harian FHPM berhasil diperbarui.",
      });
    }
  };

  const handleMarkDone = async (id: string) => {
    await fetch("/api/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "daily-task-done", id }),
    });
    await onRefresh();
  };

  const inputCls =
    "w-full h-8 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold text-gray-800";
  const labelCls = "block text-[11px] font-bold text-gray-800 mb-1";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleAdd}
        className="lg:col-span-4 bg-white rounded-3xl border border-gray-200 p-5 space-y-2.5"
      >
        <h3 className="text-sm font-extrabold text-gray-900">
          Input Papan Kerja Harian FHPM
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Divisi</label>
            <select value={divisi} onChange={(e) => setDivisi(e.target.value)} className={inputCls}>
              <option value="Teknis">Teknis</option>
              <option value="Operasional">Operasional</option>
              <option value="Marketing">Marketing</option>
              <option value="Finance">Finance</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>PIC</label>
            <input
              type="text"
              value={pic}
              onChange={(e) => setPic(e.target.value)}
              placeholder="Nama PIC"
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Unit / Project</label>
            <input
              type="text"
              value={unitProject}
              onChange={(e) => setUnitProject(e.target.value)}
              placeholder="2/A12/S"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Jam</label>
            <input
              type="text"
              value={jam}
              onChange={(e) => setJam(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Order / Pekerjaan *</label>
          <input
            type="text"
            required
            value={pekerjaan}
            onChange={(e) => setPekerjaan(e.target.value)}
            placeholder="Contoh: Cek TV / Pasang Kunci"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Deskripsi</label>
          <textarea
            rows={2}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            className="w-full p-2 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
          />
        </div>
        <div>
          <label className={labelCls}>Link Dokumentasi / Catatan Update</label>
          <input
            type="text"
            value={linkUpdate}
            onChange={(e) => setLinkUpdate(e.target.value)}
            placeholder="https://drive.google.com/..."
            className={inputCls}
          />
        </div>
        <button
          type="submit"
          className="w-full py-2 rounded-xl bg-[#65C484] hover:bg-[#52B572] border border-[#4A9F65] text-xs font-bold text-gray-900 cursor-pointer"
        >
          Simpan ke Papan Kerja
        </button>
      </form>

      <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-200 p-5 overflow-x-auto">
        <h3 className="text-sm font-extrabold text-gray-900 mb-3">
          Papan Kerja Umum FHPM ({dailyTasks.length})
        </h3>
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 border-b text-gray-600">
            <tr>
              <th className="p-2.5 font-bold">Tanggal / Jam</th>
              <th className="p-2.5 font-bold">Divisi / PIC</th>
              <th className="p-2.5 font-bold">Unit</th>
              <th className="p-2.5 font-bold">Order / Pekerjaan</th>
              <th className="p-2.5 font-bold">Status</th>
              <th className="p-2.5 font-bold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {dailyTasks.map((dt) => (
              <tr key={dt.id}>
                <td className="p-2.5">
                  <div className="font-bold">{dt.tanggal}</div>
                  <div className="text-[10px] text-gray-400">{dt.jam}</div>
                </td>
                <td className="p-2.5">
                  <span className="font-bold">{dt.divisi}</span>
                  <div className="text-[10px] text-gray-500">{dt.pic}</div>
                </td>
                <td className="p-2.5 font-bold">{dt.unitProject}</td>
                <td className="p-2.5">
                  <div className="font-bold text-gray-900">{dt.pekerjaan}</div>
                  <div className="text-[10px] text-gray-500">{dt.deskripsi}</div>
                </td>
                <td className="p-2.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      dt.status === "Done"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {dt.status}
                  </span>
                </td>
                <td className="p-2.5">
                  {dt.status !== "Done" && (
                    <button
                      type="button"
                      onClick={() => handleMarkDone(dt.id)}
                      className="px-3 py-1 rounded-lg bg-[#FFD66B] hover:bg-[#F5B014] text-[10px] font-bold text-gray-900 cursor-pointer"
                    >
                      Selesai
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
