"use client";
import React, { useState } from "react";
import { ShowUnitRequest, TenantAdmission, UnitMaster, UserAccount } from "@/lib/types";
import { MenuKey } from "./Sidebar";

interface DashboardViewProps {
  user: Omit<UserAccount, "password">;
  units: UnitMaster[];
  showUnits: ShowUnitRequest[];
  admissions: TenantAdmission[];
  onNavigate: (menu: MenuKey) => void;
}

const CHART_SERIES: Record<
  "Weekly" | "Monthly" | "Yearly",
  { labels: string[]; primary: number[]; secondary: number[] }
> = {
  Weekly: {
    labels: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
    primary: [65, 80, 72, 90, 85, 95, 78],
    secondary: [35, 42, 30, 48, 38, 45, 32],
  },
  Monthly: {
    labels: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
    primary: [55, 72, 84, 58, 76, 68, 92, 85, 96, 74, 88, 62],
    secondary: [85, 70, 52, 36, 78, 74, 48, 42, 68, 38, 50, 90],
  },
  Yearly: {
    labels: ["2022", "2023", "2024", "2025", "2026"],
    primary: [62, 74, 81, 88, 94],
    secondary: [40, 45, 48, 44, 39],
  },
};

export function DashboardView({
  user,
  units,
  showUnits,
  admissions,
  onNavigate,
}: DashboardViewProps) {
  const [period, setPeriod] = useState<"Weekly" | "Monthly" | "Yearly">("Monthly");

  const firstName = user.name.split(" ")[0];
  const activeCount = units.filter((u) => u.status === "Active").length;
  const vacantCount = units.filter((u) => u.status === "Available").length;
  const bookingCount = units.filter((u) => u.status === "Booking").length;
  const totalUnits = units.length || 1;
  const occupancyPct = Math.round(((activeCount + bookingCount) / totalUnits) * 100);

  const pendingShowUnits = showUnits.filter((s) => s.status === "Pending");
  const latestAdmission = admissions[0];
  const chartData = CHART_SERIES[period];

  // Donut chart percentages
  const pctActive = Math.round((activeCount / totalUnits) * 100);
  const pctVacant = Math.round((vacantCount / totalUnits) * 100);
  const pctBooking = Math.round((bookingCount / totalUnits) * 100);
  const pctStd = Math.max(0, 100 - pctActive - pctVacant - pctBooking);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const seg1 = (pctActive / 100) * circumference;
  const seg2 = (pctVacant / 100) * circumference;
  const seg3 = (pctBooking / 100) * circumference;
  const seg4 = (pctStd / 100) * circumference;

  const schedules = [
    { name: "Check In - Monalisa", time: "09:00 - 10:30", detail: "Unit 3/A22/05", status: "Check In", cls: "text-emerald-600" },
    { name: "Survey Unit Owner", time: "11:00 - 12:00", detail: "Unit 2/C19/08", status: "Survey", cls: "text-amber-600" },
    { name: "Maintenance AC", time: "13:00 - 14:30", detail: "Unit 1/C03/02", status: "Proses", cls: "text-amber-600" },
    { name: "Owner Meeting", time: "15:00 - 16:00", detail: "Standardisasi", status: "Terjadwal", cls: "text-emerald-600" },
  ];

  const kpis = [
    {
      label: "Occupancy Rate",
      value: `${occupancyPct}%`,
      trend: "+3%",
      trendUp: true,
      target: "report" as MenuKey,
      iconBg: "bg-[#F5B014]/15 text-[#B57B00]",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <line x1="9" y1="6" x2="9" y2="6.01" />
          <line x1="15" y1="6" x2="15" y2="6.01" />
          <line x1="9" y1="10" x2="9" y2="10.01" />
          <line x1="15" y1="10" x2="15" y2="10.01" />
        </svg>
      ),
    },
    {
      label: "Active Unit",
      value: String(activeCount),
      trend: "+14%",
      trendUp: true,
      target: "database" as MenuKey,
      iconBg: "bg-emerald-50 text-emerald-600",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
      ),
    },
    {
      label: "Vacant Unit",
      value: String(vacantCount),
      trend: "Siap Sewa",
      trendUp: true,
      target: "tenant-show-unit" as MenuKey,
      iconBg: "bg-gray-100 text-gray-700",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      ),
    },
    {
      label: "Booking & Show Unit",
      value: String(bookingCount + pendingShowUnits.length),
      trend: `${pendingShowUnits.length} Antrian`,
      trendUp: true,
      target: "tenant-show-unit" as MenuKey,
      iconBg: "bg-amber-50 text-amber-700",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
        </svg>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Row 0: Greeting & Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-gray-900 tracking-tight">
            Selamat datang kembali, {firstName}
          </h2>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as "Weekly" | "Monthly" | "Yearly")}
          className="px-3.5 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F5B014]"
        >
          <option value="Weekly">Weekly</option>
          <option value="Monthly">Monthly</option>
          <option value="Yearly">Yearly</option>
        </select>
      </div>

      {/* Row 1: 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-xs hover:shadow-sm transition flex flex-col justify-between gap-3"
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${k.iconBg}`}
              >
                {k.icon}
              </div>
              <div>
                <p className="text-[11px] font-semibold text-gray-500">{k.label}</p>
                <p className="text-xl font-extrabold text-gray-900 leading-tight mt-0.5">
                  {k.value}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-[11px]">
              <span className="font-bold text-emerald-600">{k.trend}</span>
              <button
                type="button"
                onClick={() => onNavigate(k.target)}
                className="font-bold text-[#B57B00] hover:underline cursor-pointer"
              >
                Lihat detail
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: 8-col Bar Chart + 4-col Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Distribusi Sewa & Operasional */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h3 className="text-sm font-extrabold text-gray-900">
              Distribusi Sewa & Operasional
            </h3>

            <div className="flex items-center gap-4 text-[11px] font-semibold text-gray-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F5B014]" />
                Pendapatan Sewa
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#3F3F3F]/30" />
                Biaya Operasional
              </span>
            </div>

            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
              {(["Weekly", "Monthly", "Yearly"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPeriod(t)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    period === t
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="h-44 flex items-end justify-between gap-2 pt-4 border-b border-gray-100 pb-2 px-1">
            {chartData.labels.map((lbl, i) => (
              <div key={lbl} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="w-full flex items-end justify-center gap-1 h-full">
                  <div
                    style={{ height: `${chartData.primary[i]}%` }}
                    className="w-2.5 sm:w-3 rounded-t-full bg-[#F5B014] transition-all duration-300"
                    title={`Pendapatan: ${chartData.primary[i]}%`}
                  />
                  <div
                    style={{ height: `${chartData.secondary[i]}%` }}
                    className="w-2.5 sm:w-3 rounded-t-full bg-[#3F3F3F]/25 transition-all duration-300"
                    title={`Operasional: ${chartData.secondary[i]}%`}
                  />
                </div>
                <span className="text-[10px] font-semibold text-gray-500">{lbl}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Donut Chart Komposisi Unit */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <h3 className="text-sm font-extrabold text-gray-900 mb-3">
            Status Properti
          </h3>

          <div className="flex items-center justify-between gap-4 my-auto">
            <svg width="136" height="136" viewBox="0 0 136 136" className="shrink-0 -rotate-90">
              <circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                stroke="#F3F4F6"
                strokeWidth="18"
              />
              <circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                stroke="#F5B014"
                strokeWidth="18"
                strokeDasharray={`${seg1} ${circumference}`}
                strokeDashoffset={0}
              />
              <circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                stroke="#65C484"
                strokeWidth="18"
                strokeDasharray={`${seg2} ${circumference}`}
                strokeDashoffset={-seg1}
              />
              <circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                stroke="#3F3F3F"
                strokeWidth="18"
                strokeDasharray={`${seg3} ${circumference}`}
                strokeDashoffset={-(seg1 + seg2)}
              />
              <circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                stroke="#D1D5DB"
                strokeWidth="18"
                strokeDasharray={`${seg4} ${circumference}`}
                strokeDashoffset={-(seg1 + seg2 + seg3)}
              />
            </svg>

            <div className="flex-1 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-gray-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F5B014]" />
                  Active
                </span>
                <span className="font-extrabold text-gray-900">{pctActive}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-gray-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#65C484]" />
                  Available
                </span>
                <span className="font-extrabold text-gray-900">{pctVacant}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-gray-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3F3F3F]" />
                  Booking
                </span>
                <span className="font-extrabold text-gray-900">{pctBooking}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-gray-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                  Standardisasi
                </span>
                <span className="font-extrabold text-gray-900">{pctStd}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: 3-Column Bottom Grid (Next Tenant Check-In, Schedule Hari Ini, Antrian Show Unit) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card 1: Next Tenant Details */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-gray-900">Detail Tenant Terbaru</h3>
            <button
              type="button"
              onClick={() => onNavigate("tenant-admission")}
              className="text-[11px] font-bold text-[#B57B00] hover:underline cursor-pointer"
            >
              Lihat
            </button>
          </div>

          {latestAdmission ? (
            <>
              <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
                <div className="w-11 h-11 rounded-full bg-[#F5B014]/20 border border-[#F5B014] flex items-center justify-center text-xs font-extrabold text-[#9A6B00] shrink-0">
                  {latestAdmission.nama
                    .split(" ")
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-gray-900 truncate">
                    {latestAdmission.nama}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {latestAdmission.kodeProperty} • Unit {latestAdmission.nomorProperty}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-y-2.5 gap-x-3 text-xs">
                <div>
                  <p className="text-[10px] text-gray-400 font-semibold">No. Kontrak</p>
                  <p className="font-bold text-gray-800 truncate">
                    SPS - {latestAdmission.contractNumber || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-semibold">Tgl Check-In</p>
                  <p className="font-bold text-gray-800">{latestAdmission.tanggalCheckIn}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-semibold">Masa Sewa</p>
                  <p className="font-bold text-gray-800">{latestAdmission.masaSewa} Bulan</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-semibold">Harga Sewa</p>
                  <p className="font-bold text-gray-800">Rp {latestAdmission.hargaSewa}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-semibold">Deposit</p>
                  <p className="font-bold text-gray-800">Rp {latestAdmission.depositSewa}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-semibold">PIC</p>
                  <p className="font-bold text-gray-800">{latestAdmission.kodePic || "-"}</p>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-gray-400 py-6 text-center">Belum ada data admission.</p>
          )}
        </div>

        {/* Card 2: Schedule Hari Ini */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-gray-900">Schedule Hari Ini</h3>
            <span className="text-[11px] font-semibold text-gray-400">14 Juli 2026</span>
          </div>

          <div className="divide-y divide-gray-100">
            {schedules.map((s, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-gray-900 truncate">{s.name}</p>
                  <p className="text-[10px] text-gray-400">{s.time}</p>
                </div>
                <span className="text-[11px] font-medium text-gray-600 shrink-0">{s.detail}</span>
                <span className={`text-[11px] font-bold shrink-0 ${s.cls}`}>{s.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Card 3: Antrian Show Unit */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-gray-900">Antrian Show Unit</h3>
            <button
              type="button"
              onClick={() => onNavigate("tenant-show-unit")}
              className="text-[11px] font-bold text-[#B57B00] hover:underline cursor-pointer"
            >
              Semua ({pendingShowUnits.length})
            </button>
          </div>

          <div className="divide-y divide-gray-100">
            {pendingShowUnits.length === 0 ? (
              <p className="text-xs text-gray-400 py-8 text-center">Tidak ada antrian aktif.</p>
            ) : (
              pendingShowUnits.slice(0, 4).map((su) => (
                <div key={su.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900 truncate">{su.nama}</p>
                    <p className="text-[10px] text-gray-400">
                      {su.kodeProperty} • PIC {su.kodePic}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-gray-500 shrink-0">
                    {su.tanggalShowUnit}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate("tenant-show-unit")}
                    className="px-2.5 py-1 rounded-lg bg-[#FFD66B] hover:bg-[#F5B014] text-[10px] font-bold text-gray-900 cursor-pointer shrink-0"
                  >
                    Proses
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
