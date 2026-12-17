"use client";
import React, { useMemo, useState } from "react";
import {
  OwnerSurvey,
  PropertyMaster,
  ShowUnitRequest,
  TenantAdmission,
  UnitMaster,
  UnitStatus,
} from "@/lib/types";
import { ConfirmModal, PopupState } from "./PopupFeedback";

interface DatabaseViewProps {
  properties: PropertyMaster[];
  units: UnitMaster[];
  pics?: { code: string; name: string }[];
  showUnits: ShowUnitRequest[];
  ownerSurveys?: OwnerSurvey[];
  admissions: TenantAdmission[];
  onRefresh: () => Promise<void>;
  onNotify?: (p: Omit<PopupState, "open">) => void;
}

export function DatabaseView({
  properties,
  units,
  pics = [],
  showUnits,
  ownerSurveys = [],
  admissions,
  onRefresh,
  onNotify,
}: DatabaseViewProps) {
  const [tab, setTab] = useState<
    "admissions" | "units" | "properties" | "pics" | "show-units" | "owner-surveys"
  >("admissions");
  const [filterProp, setFilterProp] = useState<string>("ALL");
  const [filterText, setFilterText] = useState<string>("");

  // Master Property CRUD state
  const [newPropCode, setNewPropCode] = useState("");
  const [newPropName, setNewPropName] = useState("");
  const [newPropOwner, setNewPropOwner] = useState("");
  const [newPropAlamat, setNewPropAlamat] = useState("");
  const [newPropRek, setNewPropRek] = useState("");
  const [savingProp, setSavingProp] = useState(false);
  const [editingProp, setEditingProp] = useState<PropertyMaster | null>(null);
  const [editPropName, setEditPropName] = useState("");
  const [editPropOwner, setEditPropOwner] = useState("");
  const [editPropAlamat, setEditPropAlamat] = useState("");
  const [editPropRek, setEditPropRek] = useState("");

  // Master PIC CRUD state
  const [newPicCode, setNewPicCode] = useState("");
  const [newPicName, setNewPicName] = useState("");
  const [savingPic, setSavingPic] = useState(false);
  const [editingPic, setEditingPic] = useState<{ code: string; name: string } | null>(null);
  const [editPicName, setEditPicName] = useState("");
  const [detailShowUnit, setDetailShowUnit] = useState<ShowUnitRequest | null>(null);
  const [isEditingShowUnit, setIsEditingShowUnit] = useState(false);
  const [suNama, setSuNama] = useState("");
  const [suWhatsapp, setSuWhatsapp] = useState("");
  const [suTanggal, setSuTanggal] = useState("");
  const [suJam, setSuJam] = useState("");
  const [suCheckIn, setSuCheckIn] = useState("");
  const [suProp, setSuProp] = useState("");
  const [suPic, setSuPic] = useState("");
  const [suType, setSuType] = useState("");
  const [suBudget, setSuBudget] = useState("");
  const [suReferral, setSuReferral] = useState("");
  const [suNamaReferral, setSuNamaReferral] = useState("");
  const [suCatatan, setSuCatatan] = useState("");
  const [savingShowUnit, setSavingShowUnit] = useState(false);

  const openShowUnitDetail = (su: ShowUnitRequest) => {
    setDetailShowUnit(su);
    setIsEditingShowUnit(false);
    setSuNama(su.nama || "");
    setSuWhatsapp(su.noWhatsapp || "");
    setSuTanggal(su.tanggalShowUnit || "");
    setSuJam(su.jamShowUnit || "");
    setSuCheckIn(su.rencanaCheckIn || "");
    setSuProp(su.kodeProperty || "PRS");
    setSuPic(su.kodePic || "");
    setSuType(su.typeUnitDiminati || "");
    setSuBudget(su.rangeBudget || "");
    setSuReferral(su.referral || "");
    setSuNamaReferral(su.namaReferral || "");
    setSuCatatan(su.catatanAwal || "");
  };

  const handleSaveShowUnitEdit = async () => {
    if (!detailShowUnit) return;
    if (!suNama.trim() || !suWhatsapp.trim()) {
      onNotify?.({
        type: "error",
        title: "Data Belum Lengkap",
        message: "Nama calon penghuni dan nomor WhatsApp wajib diisi.",
      });
      return;
    }
    setSavingShowUnit(true);
    try {
      const res = await fetch("/api/show-units", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: detailShowUnit.id,
          nama: suNama.trim(),
          noWhatsapp: suWhatsapp.trim(),
          tanggalShowUnit: suTanggal,
          jamShowUnit: suJam,
          rencanaCheckIn: suCheckIn,
          kodeProperty: suProp,
          kodePic: suPic,
          typeUnitDiminati: suType,
          rangeBudget: suBudget,
          referral: suReferral,
          namaReferral: suNamaReferral,
          catatanAwal: suCatatan,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify?.({
          type: "error",
          title: "Gagal Menyimpan",
          message: json.error || "Terjadi kesalahan saat memperbarui data Show Unit.",
        });
        return;
      }
      await onRefresh();
      setDetailShowUnit({
        ...detailShowUnit,
        nama: suNama.trim(),
        noWhatsapp: suWhatsapp.trim(),
        tanggalShowUnit: suTanggal,
        jamShowUnit: suJam,
        rencanaCheckIn: suCheckIn,
        kodeProperty: suProp,
        kodePic: suPic,
        typeUnitDiminati: suType,
        rangeBudget: suBudget,
        referral: suReferral,
        namaReferral: suNamaReferral,
        catatanAwal: suCatatan,
      });
      setIsEditingShowUnit(false);
      onNotify?.({
        type: "success",
        title: "Berhasil Diperbarui",
        message: "Data Show Unit berhasil diperbarui.",
      });
    } catch {
      onNotify?.({
        type: "error",
        title: "Koneksi Bermasalah",
        message: "Tidak dapat terhubung ke server. Silakan coba lagi.",
      });
    } finally {
      setSavingShowUnit(false);
    }
  };

  // Create Unit form
  const [newProp, setNewProp] = useState(properties[0]?.code || "");
  const activeNewProp = properties.some((p) => p.code === newProp)
    ? newProp
    : properties[0]?.code || newProp;
  const [savingUnit, setSavingUnit] = useState(false);

  // Quick-add Penghuni in Database Penghuni
  const [newTenantNama, setNewTenantNama] = useState("");
  const [newTenantWa, setNewTenantWa] = useState("");
  const [newTenantEmail, setNewTenantEmail] = useState("");
  const [newTenantKtp, setNewTenantKtp] = useState("");
  const [newTenantRek, setNewTenantRek] = useState("");
  const [newTenantAlamat, setNewTenantAlamat] = useState("");
  const [newTenantKontakDarurat, setNewTenantKontakDarurat] = useState("");
  const [newTenantProp, setNewTenantProp] = useState(properties[0]?.code || "");
  const activeNewTenantProp = properties.some((p) => p.code === newTenantProp)
    ? newTenantProp
    : properties[0]?.code || newTenantProp;
  const [newTenantUnit, setNewTenantUnit] = useState("");
  const [newTenantSewa, setNewTenantSewa] = useState("");
  const [newTenantDeposit, setNewTenantDeposit] = useState("");
  const [newTenantPeriodeBayar, setNewTenantPeriodeBayar] = useState("1");
  const [newTenantMasaSewa, setNewTenantMasaSewa] = useState("");
  const [newTenantIplOption, setNewTenantIplOption] = useState<"Dibayar Tenant" | "Free IPL">("Dibayar Tenant");
  const [newTenantStart, setNewTenantStart] = useState("");
  const [newTenantEnd, setNewTenantEnd] = useState("");

  const calcMasaSewaBulan = (startStr: string, endStr: string): string => {
    if (!startStr || !endStr) return "";
    const s = new Date(`${startStr}T00:00:00`);
    const e = new Date(`${endStr}T00:00:00`);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return "";
    let months = (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth());
    if (e.getDate() - s.getDate() >= 25) months += 1;
    return String(Math.max(1, months));
  };
  const [savingTenant, setSavingTenant] = useState(false);
  const [newUnitNo, setNewUnitNo] = useState("");
  const [newUnitType, setNewUnitType] = useState<"Studio" | "1 BR" | "2 BR">("Studio");
  const [newKondisi, setNewKondisi] = useState<"Furnished" | "Unfurnished" | "Semi Furnished">("Furnished");
  const [newLuas, setNewLuas] = useState("");
  const [newIpl, setNewIpl] = useState("");
  const [newOwner, setNewOwner] = useState("");
  const [newOwnerContact, setNewOwnerContact] = useState("");
  const [newOwnerEmail, setNewOwnerEmail] = useState("");
  const [newOwnerRek, setNewOwnerRek] = useState("");
  const [newOwnerKerjasamaMulai, setNewOwnerKerjasamaMulai] = useState("");
  const [newOwnerKerjasamaSelesai, setNewOwnerKerjasamaSelesai] = useState("");

  // Edit Unit state
  const [editingUnit, setEditingUnit] = useState<UnitMaster | null>(null);
  // Edit Tenant / Penghuni state
  const [editingTenant, setEditingTenant] = useState<TenantAdmission | null>(null);
  const [savingEditTenant, setSavingEditTenant] = useState(false);

  // Confirm modal state
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    danger?: boolean;
    confirmLabel?: string;
    action: () => Promise<void>;
  }>({ open: false, title: "", message: "", action: async () => {} });

  const notify = (p: Omit<PopupState, "open">) => {
    if (onNotify) onNotify(p);
  };

  const filteredAdmissions = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return admissions.filter((a) => {
      const matchProp = filterProp === "ALL" || a.kodeProperty === filterProp;
      const matchText =
        !q ||
        a.nama.toLowerCase().includes(q) ||
        a.nomorProperty.toLowerCase().includes(q) ||
        (a.contractNumber || "").toLowerCase().includes(q);
      return matchProp && matchText;
    });
  }, [admissions, filterProp, filterText]);

  const filteredUnits = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return units.filter((u) => {
      const matchProp = filterProp === "ALL" || u.propertyCode === filterProp;
      const matchText =
        !q ||
        u.unitNumber.toLowerCase().includes(q) ||
        (u.ownerName || "").toLowerCase().includes(q) ||
        u.status.toLowerCase().includes(q);
      return matchProp && matchText;
    });
  }, [units, filterProp, filterText]);

  const filteredShowUnits = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return showUnits.filter((s) => {
      const matchProp = filterProp === "ALL" || s.kodeProperty === filterProp;
      const matchText =
        !q ||
        s.nama.toLowerCase().includes(q) ||
        s.kodePic.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q);
      return matchProp && matchText;
    });
  }, [showUnits, filterProp, filterText]);

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingUnit) return;
    if (!activeNewProp || !newUnitNo.trim()) {
      notify({
        type: "warning",
        title: "Data Belum Lengkap",
        message: "Properti dan nomor unit wajib diisi sebelum menambahkan unit baru.",
      });
      return;
    }
    setSavingUnit(true);
    try {
      const res = await fetch("/api/master", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyCode: activeNewProp,
          unitNumber: newUnitNo,
          type: newUnitType,
          status: "Available",
          kondisi: newKondisi,
          luas: newLuas,
          ipl: Number(String(newIpl).replace(/\D/g, "")) || 0,
          ownerName: newOwner,
          ownerContact: newOwnerContact,
          ownerEmail: newOwnerEmail,
          ownerRekening: newOwnerRek,
          ownerKerjasamaMulai: newOwnerKerjasamaMulai,
          ownerKerjasamaSelesai: newOwnerKerjasamaSelesai,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify({
          type: "error",
          title: "Gagal Menambah Unit",
          message: json.error || "Terjadi kendala saat menyimpan data unit.",
        });
        return;
      }
      setNewUnitNo("");
      setNewLuas("");
      setNewIpl("");
      setNewOwner("");
      setNewOwnerContact("");
      setNewOwnerEmail("");
      setNewOwnerRek("");
      setNewOwnerKerjasamaMulai("");
      setNewOwnerKerjasamaSelesai("");
      await onRefresh();
      notify({
        type: "success",
        title: "Unit Ditambahkan",
        message: `Unit ${json.unit.propertyCode} ${json.unit.unitNumber} berhasil ditambahkan.`,
      });
    } catch {
      notify({
        type: "error",
        title: "Koneksi Bermasalah",
        message: "Tidak dapat terhubung ke server. Silakan coba lagi.",
      });
    } finally {
      setSavingUnit(false);
    }
  };

  const confirmUpdateUnit = () => {
    if (!editingUnit) return;
    setConfirmState({
      open: true,
      title: "Yakin Simpan Perubahan?",
      message: `Data unit ${editingUnit.propertyCode} ${editingUnit.unitNumber} akan diperbarui.`,
      confirmLabel: "Ya, Simpan",
      danger: false,
      action: async () => {
        const res = await fetch("/api/master", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(editingUnit),
        });
        const json = await res.json();
        if (!res.ok) {
          notify({
            type: "error",
            title: "Gagal Memperbarui",
            message: json.error || "Perubahan unit gagal disimpan.",
          });
          return;
        }
        setEditingUnit(null);
        await onRefresh();
        notify({
          type: "success",
          title: "Berhasil Diperbarui",
          message: "Data master unit berhasil diperbarui.",
        });
      },
    });
  };

  const confirmUpdateTenant = () => {
    if (!editingTenant) return;
    if (!editingTenant.nama.trim() || !editingTenant.noWhatsapp.trim()) {
      notify({
        type: "error",
        title: "Validasi Gagal",
        message: "Nama Tenant dan No. WhatsApp wajib diisi.",
      });
      return;
    }
    if (
      editingTenant.tanggalMulaiKontrak &&
      editingTenant.tanggalSelesaiKontrak &&
      editingTenant.tanggalSelesaiKontrak < editingTenant.tanggalMulaiKontrak
    ) {
      notify({
        type: "error",
        title: "Tanggal Kontrak Tidak Valid",
        message: "Tanggal selesai kontrak tidak boleh lebih awal dari tanggal mulai kontrak.",
      });
      return;
    }
    setConfirmState({
      open: true,
      title: "Yakin Simpan Perubahan Penghuni?",
      message: `Data penghuni "${editingTenant.nama.trim()}" (${editingTenant.kodeProperty} - ${editingTenant.nomorProperty}) akan diperbarui di database.`,
      confirmLabel: "Ya, Simpan Perubahan",
      danger: false,
      action: async () => {
        setSavingEditTenant(true);
        try {
          const res = await fetch("/api/admissions", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: editingTenant.id,
              nama: editingTenant.nama.trim(),
              noWhatsapp: editingTenant.noWhatsapp.trim(),
              email: (editingTenant.email || "").trim(),
              noId: (editingTenant.noId || "").trim(),
              alamat: (editingTenant.alamat || "").trim() || "-",
              rekeningPenghuni: (editingTenant.rekeningPenghuni || "").trim(),
              kontakDarurat: (editingTenant.kontakDarurat || "").trim(),
              kodeProperty: editingTenant.kodeProperty,
              nomorProperty: editingTenant.nomorProperty,
              hargaSewa: editingTenant.hargaSewa,
              depositSewa: editingTenant.depositSewa || "0",
              masaSewa: editingTenant.masaSewa || calcMasaSewaBulan(editingTenant.tanggalMulaiKontrak, editingTenant.tanggalSelesaiKontrak) || "1",
              periodePembayaran: editingTenant.periodePembayaran || "1",
              iplOption: editingTenant.iplOption || "Dibayar Tenant",
              tanggalMulaiKontrak: editingTenant.tanggalMulaiKontrak,
              tanggalSelesaiKontrak: editingTenant.tanggalSelesaiKontrak,
              contractNumber: (editingTenant.contractNumber || "").trim(),
            }),
          });
          const json = await res.json();
          if (!res.ok) {
            notify({
              type: "error",
              title: "Gagal Memperbarui",
              message: json.error || "Perubahan data penghuni gagal disimpan.",
            });
            return;
          }
          setEditingTenant(null);
          await onRefresh();
          notify({
            type: "success",
            title: "Data Penghuni Diperbarui",
            message: `Perubahan data "${json.admission?.nama || editingTenant.nama}" berhasil disimpan.`,
          });
        } catch {
          notify({
            type: "error",
            title: "Koneksi Bermasalah",
            message: "Tidak dapat terhubung ke server. Perubahan belum disimpan.",
          });
        } finally {
          setSavingEditTenant(false);
        }
      },
    });
  };

  const confirmDeleteUnit = (u: UnitMaster) => {
    setConfirmState({
      open: true,
      title: "Yakin Hapus Unit?",
      message: `Unit ${u.propertyCode} ${u.unitNumber} akan dihapus permanen dari Master Unit.`,
      confirmLabel: "Ya, Hapus",
      danger: true,
      action: async () => {
        const res = await fetch(`/api/master?id=${encodeURIComponent(u.id)}`, {
          method: "DELETE",
        });
        const json = await res.json();
        if (!res.ok) {
          notify({
            type: "error",
            title: "Gagal Menghapus",
            message: json.error || "Unit gagal dihapus.",
          });
          return;
        }
        await onRefresh();
        notify({
          type: "success",
          title: "Unit Dihapus",
          message: `Unit ${u.propertyCode} ${u.unitNumber} telah dihapus.`,
        });
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-extrabold text-gray-900">Database Master & Penghuni</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("admissions")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "admissions" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Daftar Penghuni ({admissions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("units")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "units" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Database Unit ({units.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("properties")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "properties" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Database Properti ({properties.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("pics")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "pics" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Master PIC ({pics.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("show-units")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "show-units" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Riwayat Show Unit ({showUnits.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("owner-surveys")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "owner-surveys" ? "bg-[#F5B014] text-gray-900" : "bg-gray-100 text-gray-600"
            }`}
          >
            Riwayat Survey Unit ({ownerSurveys.length})
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-3.5 border border-gray-200 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-600">Filter Apartemen:</span>
          <select
            value={filterProp}
            onChange={(e) => setFilterProp(e.target.value)}
            className="h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
          >
            <option value="ALL">Semua Properti</option>
            {properties.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>
        </div>
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Cari nama penghuni, no. unit, atau owner..."
          className="flex-1 min-w-[200px] h-8 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
        />
      </div>

      {tab === "admissions" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (savingTenant) return;
              if (!newTenantNama.trim() || !activeNewTenantProp || !newTenantUnit.trim()) {
                notify({
                  type: "warning",
                  title: "Data Belum Lengkap",
                  message: "Nama penghuni, properti, dan nomor unit wajib diisi.",
                });
                return;
              }
              setSavingTenant(true);
              try {
                const today = new Date().toISOString().slice(0, 10);
                const res = await fetch("/api/admissions", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    nama: newTenantNama.trim(),
                    noWhatsapp: newTenantWa.trim(),
                    email: newTenantEmail.trim(),
                    idType: "KTP",
                    noId: newTenantKtp.trim() || "-",
                    alamat: newTenantAlamat.trim() || "-",
                    rekeningPenghuni: newTenantRek.trim(),
                    kontakDarurat: newTenantKontakDarurat.trim(),
                    kodeProperty: activeNewTenantProp,
                    nomorProperty: newTenantUnit.trim(),
                    tanggalCheckIn: newTenantStart || today,
                    tanggalMulaiKontrak: newTenantStart || today,
                    tanggalSelesaiKontrak: newTenantEnd || today,
                    hargaSewa: newTenantSewa.trim() || "0",
                    depositSewa: newTenantDeposit.trim() || "0",
                    masaSewa: newTenantMasaSewa.trim() || calcMasaSewaBulan(newTenantStart, newTenantEnd) || "1",
                    periodePembayaran: newTenantPeriodeBayar.trim() || "1",
                    iplOption: newTenantIplOption,
                  }),
                });
                const json = await res.json();
                if (!res.ok) {
                  notify({
                    type: "error",
                    title: "Gagal Menambah Penghuni",
                    message: json.error || "Terjadi kesalahan saat menyimpan data penghuni.",
                  });
                  return;
                }
                setNewTenantNama("");
                setNewTenantWa("");
                setNewTenantEmail("");
                setNewTenantKtp("");
                setNewTenantRek("");
                setNewTenantAlamat("");
                setNewTenantKontakDarurat("");
                setNewTenantUnit("");
                setNewTenantSewa("");
                setNewTenantDeposit("");
                setNewTenantPeriodeBayar("1");
                setNewTenantMasaSewa("");
                setNewTenantIplOption("Dibayar Tenant");
                setNewTenantStart("");
                setNewTenantEnd("");
                await onRefresh();
                notify({
                  type: "success",
                  title: "Penghuni Ditambahkan",
                  message: `Penghuni ${json.admission.nama} berhasil ditambahkan & invoice awal otomatis dibuat.`,
                });
              } catch {
                notify({
                  type: "error",
                  title: "Koneksi Bermasalah",
                  message: "Tidak dapat terhubung ke server.",
                });
              } finally {
                setSavingTenant(false);
              }
            }}
            className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-end gap-2.5"
          >
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Nama Penghuni *</label>
              <input
                type="text"
                value={newTenantNama}
                onChange={(e) => setNewTenantNama(e.target.value)}
                placeholder="Nama lengkap"
                className="h-9 w-40 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">No. WA</label>
              <input
                type="text"
                value={newTenantWa}
                onChange={(e) => setNewTenantWa(e.target.value)}
                placeholder="0812..."
                className="h-9 w-32 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={newTenantEmail}
                onChange={(e) => setNewTenantEmail(e.target.value)}
                placeholder="email@domain.com"
                className="h-9 w-40 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">No. KTP</label>
              <input
                type="text"
                value={newTenantKtp}
                onChange={(e) => setNewTenantKtp(e.target.value)}
                placeholder="3201..."
                className="h-9 w-36 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Property *</label>
              <select
                value={activeNewTenantProp}
                onChange={(e) => setNewTenantProp(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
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
                value={newTenantUnit}
                onChange={(e) => setNewTenantUnit(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              >
                <option value="">Pilih Unit</option>
                {units
                  .filter((u) => u.propertyCode === activeNewTenantProp)
                  .map((u) => (
                    <option key={u.id} value={u.unitNumber}>
                      {u.unitNumber}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Harga Sewa (Rp)</label>
              <input
                type="text"
                value={newTenantSewa}
                onChange={(e) => setNewTenantSewa(e.target.value)}
                placeholder="4.000.000"
                className="h-9 w-32 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Jumlah Deposit (Rp)</label>
              <input
                type="text"
                value={newTenantDeposit}
                onChange={(e) => setNewTenantDeposit(e.target.value)}
                placeholder="500.000"
                className="h-9 w-32 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Sistem Bayar (Bln)</label>
              <select
                value={newTenantPeriodeBayar}
                onChange={(e) => setNewTenantPeriodeBayar(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              >
                <option value="1">Per 1 Bulan</option>
                <option value="3">Per 3 Bulan</option>
                <option value="6">Per 6 Bulan</option>
                <option value="12">Per 12 Bulan</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">No. Rekening Penghuni</label>
              <input
                type="text"
                value={newTenantRek}
                onChange={(e) => setNewTenantRek(e.target.value)}
                placeholder="BCA 1234567890"
                className="h-9 w-40 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Alamat sesuai KTP</label>
              <input
                type="text"
                value={newTenantAlamat}
                onChange={(e) => setNewTenantAlamat(e.target.value)}
                placeholder="Alamat KTP..."
                className="h-9 w-48 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">No. HP Kontak Darurat</label>
              <input
                type="text"
                value={newTenantKontakDarurat}
                onChange={(e) => setNewTenantKontakDarurat(e.target.value)}
                placeholder="0812..."
                className="h-9 w-36 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Mulai Kontrak</label>
              <input
                type="date"
                value={newTenantStart}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewTenantStart(val);
                  const auto = calcMasaSewaBulan(val, newTenantEnd);
                  if (auto) setNewTenantMasaSewa(auto);
                }}
                className="h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Selesai Kontrak</label>
              <input
                type="date"
                value={newTenantEnd}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewTenantEnd(val);
                  const auto = calcMasaSewaBulan(newTenantStart, val);
                  if (auto) setNewTenantMasaSewa(auto);
                }}
                className="h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Masa Sewa (Bulan)</label>
              <input
                type="number"
                min={1}
                value={newTenantMasaSewa}
                onChange={(e) => setNewTenantMasaSewa(e.target.value)}
                placeholder="Auto"
                className="h-9 w-24 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">IPL</label>
              <select
                value={newTenantIplOption}
                onChange={(e) =>
                  setNewTenantIplOption(e.target.value as "Dibayar Tenant" | "Free IPL")
                }
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              >
                <option value="Dibayar Tenant">Dibayar Tenant</option>
                <option value="Free IPL">Free IPL</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={savingTenant}
              className="h-9 px-4 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] text-xs font-bold text-gray-900 cursor-pointer disabled:opacity-60"
            >
              {savingTenant ? "Menyimpan..." : "+ Tambah Penghuni"}
            </button>
          </form>

        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
              <tr>
                <th className="p-3 font-bold">Nama Tenant</th>
                <th className="p-3 font-bold">No. WA</th>
                <th className="p-3 font-bold">Email</th>
                <th className="p-3 font-bold">No. KTP</th>
                <th className="p-3 font-bold">Alamat KTP</th>
                <th className="p-3 font-bold">Kontak Darurat</th>
                <th className="p-3 font-bold">No. Rekening</th>
                <th className="p-3 font-bold">Apartemen / Unit</th>
                <th className="p-3 font-bold">No. Kontrak</th>
                <th className="p-3 font-bold">Periode Kontrak</th>
                <th className="p-3 font-bold">Masa Sewa</th>
                <th className="p-3 font-bold">Harga Sewa</th>
                <th className="p-3 font-bold">Deposit</th>
                <th className="p-3 font-bold">Sistem Bayar</th>
                <th className="p-3 font-bold">IPL</th>
                <th className="p-3 font-bold">Signed Contract</th>
                <th className="p-3 font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredAdmissions.length === 0 ? (
                <tr>
                  <td colSpan={17} className="p-6 text-center text-gray-400">
                    Tidak ada data penghuni untuk filter ini.
                  </td>
                </tr>
              ) : (
                filteredAdmissions.map((a) => {
                  const totalDep =
                    (Number(String(a.depositSewa || "0").replace(/\D/g, "")) || 0) +
                    (Number(String(a.depositSewaTermin2 || "0").replace(/\D/g, "")) || 0);
                  return (
                  <tr key={a.id}>
                    <td className="p-3 font-bold text-gray-900">{a.nama}</td>
                    <td className="p-3 text-gray-700">{a.noWhatsapp || "-"}</td>
                    <td className="p-3 text-gray-600">{a.email || "-"}</td>
                    <td className="p-3 text-gray-700">{a.noId || "-"}</td>
                    <td className="p-3 text-gray-600 max-w-[180px] truncate" title={a.alamat}>
                      {a.alamat && a.alamat !== "-" ? a.alamat : "-"}
                    </td>
                    <td className="p-3 text-gray-700">{a.kontakDarurat || "-"}</td>
                    <td className="p-3 text-gray-700">{a.rekeningPenghuni || "-"}</td>
                    <td className="p-3 font-semibold">
                      {a.kodeProperty} - {a.nomorProperty}
                    </td>
                    <td className="p-3">SPS - {a.contractNumber || "-"}</td>
                    <td className="p-3 whitespace-nowrap">
                      {a.tanggalMulaiKontrak} s/d {a.tanggalSelesaiKontrak}
                    </td>
                    <td className="p-3 whitespace-nowrap font-semibold">
                      {a.masaSewa || calcMasaSewaBulan(a.tanggalMulaiKontrak, a.tanggalSelesaiKontrak) || "-"} Bulan
                    </td>
                    <td className="p-3 font-bold whitespace-nowrap">Rp {a.hargaSewa}</td>
                    <td className="p-3 font-semibold text-gray-800 whitespace-nowrap">
                      {totalDep > 0 ? `Rp ${totalDep.toLocaleString("id-ID")}` : "-"}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      Per {a.periodePembayaran || "1"} Bulan
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          a.iplOption === "Free IPL"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {a.iplOption || "Dibayar Tenant"}
                      </span>
                    </td>
                    <td className="p-3">
                      {a.signedContractFile ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                          Uploaded
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => setEditingTenant({ ...a })}
                        className="px-3 py-1 rounded-lg bg-[#FFD66B] hover:bg-[#F5B014] text-[11px] font-bold text-gray-900 cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {tab === "units" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddUnit}
            className="bg-white rounded-2xl p-4 border border-gray-200 flex flex-wrap items-end gap-3"
          >
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Property</label>
              <select
                value={activeNewProp}
                onChange={(e) => {
                  const code = e.target.value;
                  setNewProp(code);
                  const foundProp = properties.find((p) => p.code === code);
                  if (foundProp?.ownerName) {
                    setNewOwner(foundProp.ownerName);
                  }
                }}
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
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
              <input
                type="text"
                value={newUnitNo}
                onChange={(e) => setNewUnitNo(e.target.value)}
                placeholder="Contoh: 1/C05/02"
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Tipe</label>
              <select
                value={newUnitType}
                onChange={(e) => setNewUnitType(e.target.value as "Studio" | "1 BR" | "2 BR")}
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              >
                <option value="Studio">Studio</option>
                <option value="1 BR">1 BR</option>
                <option value="2 BR">2 BR</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Kondisi Properti</label>
              <select
                value={newKondisi}
                onChange={(e) =>
                  setNewKondisi(e.target.value as "Furnished" | "Unfurnished" | "Semi Furnished")
                }
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold"
              >
                <option value="Furnished">Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
                <option value="Semi Furnished">Semi Furnished</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Luas Properti</label>
              <input
                type="text"
                value={newLuas}
                onChange={(e) => setNewLuas(e.target.value)}
                placeholder="Contoh: 32 m2"
                className="h-9 w-28 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">IPL (Rp)</label>
              <input
                type="number"
                value={newIpl}
                onChange={(e) => setNewIpl(e.target.value)}
                placeholder="Contoh: 450000"
                className="h-9 w-32 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Nama Owner</label>
              <input
                type="text"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                placeholder="Nama lengkap owner"
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Kontak Owner</label>
              <input
                type="text"
                value={newOwnerContact}
                onChange={(e) => setNewOwnerContact(e.target.value)}
                placeholder="0812..."
                className="h-9 w-32 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Email Owner</label>
              <input
                type="email"
                value={newOwnerEmail}
                onChange={(e) => setNewOwnerEmail(e.target.value)}
                placeholder="owner@email.com"
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Rekening Owner</label>
              <input
                type="text"
                value={newOwnerRek}
                onChange={(e) => setNewOwnerRek(e.target.value)}
                placeholder="BCA 1234567890"
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Mulai Kerjasama</label>
              <input
                type="date"
                value={newOwnerKerjasamaMulai}
                onChange={(e) => setNewOwnerKerjasamaMulai(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Selesai Kerjasama</label>
              <input
                type="date"
                value={newOwnerKerjasamaSelesai}
                onChange={(e) => setNewOwnerKerjasamaSelesai(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <button
              type="submit"
              disabled={savingUnit}
              className="h-9 px-4 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] text-xs font-bold text-gray-900 cursor-pointer disabled:opacity-60"
            >
              {savingUnit ? "Menyimpan..." : "+ Tambah Unit"}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <tr>
                  <th className="p-3 font-bold">Property</th>
                  <th className="p-3 font-bold">No. Unit</th>
                  <th className="p-3 font-bold">Tipe</th>
                  <th className="p-3 font-bold">Kondisi</th>
                  <th className="p-3 font-bold">Luas</th>
                  <th className="p-3 font-bold">IPL</th>
                  <th className="p-3 font-bold">Owner</th>
                  <th className="p-3 font-bold">Kontak & Email</th>
                  <th className="p-3 font-bold">Rekening</th>
                  <th className="p-3 font-bold">Periode Kerjasama</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredUnits.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3 font-bold">{u.propertyCode}</td>
                    <td className="p-3 font-bold text-gray-900">{u.unitNumber}</td>
                    <td className="p-3">{u.type}</td>
                    <td className="p-3 text-gray-700">{u.kondisi || "-"}</td>
                    <td className="p-3 text-gray-700">{u.luas || "-"}</td>
                    <td className="p-3 font-semibold text-gray-800">
                      {u.ipl ? `Rp ${u.ipl.toLocaleString("id-ID")}` : "-"}
                    </td>
                    <td className="p-3 font-semibold text-gray-800">{u.ownerName || "-"}</td>
                    <td className="p-3 text-gray-600 text-[11px]">
                      <div>{u.ownerContact || "-"}</div>
                      <div className="text-gray-400">{u.ownerEmail || ""}</div>
                    </td>
                    <td className="p-3 font-semibold text-gray-700">{u.ownerRekening || "-"}</td>
                    <td className="p-3 text-gray-700 text-[11px] whitespace-nowrap">
                      {u.ownerKerjasamaMulai || u.ownerKerjasamaSelesai
                        ? `${u.ownerKerjasamaMulai || "-"} s/d ${u.ownerKerjasamaSelesai || "-"}`
                        : "-"}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.status === "Active"
                            ? "bg-emerald-50 text-emerald-700"
                            : u.status === "Available"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingUnit({ ...u })}
                          className="px-3 py-1 rounded-lg bg-[#FFD66B] hover:bg-[#F5B014] text-[11px] font-bold text-gray-900 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => confirmDeleteUnit(u)}
                          className="px-3 py-1 rounded-lg bg-[#FF7B7B] hover:bg-[#F25C5C] text-[11px] font-bold text-gray-900 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "properties" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newPropCode.trim() || !newPropName.trim()) {
                onNotify?.({
                  type: "error",
                  title: "Data Belum Lengkap",
                  message: "Kode properti dan nama properti wajib diisi.",
                });
                return;
              }
              setSavingProp(true);
              try {
                const res = await fetch("/api/master", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    kind: "property",
                    code: newPropCode.trim().toUpperCase(),
                    name: newPropName.trim(),
                    ownerName: newPropOwner.trim(),
                    alamat: newPropAlamat.trim(),
                    noRekening: newPropRek.trim(),
                  }),
                });
                const json = await res.json();
                if (!res.ok) {
                  onNotify?.({
                    type: "error",
                    title: "Gagal Menambah Properti",
                    message: json.error || "Terjadi kesalahan saat menyimpan properti.",
                  });
                  return;
                }
                setNewPropCode("");
                setNewPropName("");
                setNewPropOwner("");
                setNewPropAlamat("");
                setNewPropRek("");
                await onRefresh();
                onNotify?.({
                  type: "success",
                  title: "Properti Ditambahkan",
                  message: `Properti ${json.property.code} berhasil disimpan.`,
                });
              } catch {
                onNotify?.({
                  type: "error",
                  title: "Koneksi Bermasalah",
                  message: "Tidak dapat terhubung ke server.",
                });
              } finally {
                setSavingProp(false);
              }
            }}
            className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-end gap-3"
          >
            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">
                Kode Property *
              </label>
              <input
                type="text"
                placeholder="Contoh: JKT"
                value={newPropCode}
                onChange={(e) => setNewPropCode(e.target.value.toUpperCase())}
                className="h-9 w-32 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold uppercase"
              />
            </div>
            <div className="flex-1 min-w-[180px]">
              <label className="block text-[11px] font-bold text-gray-600 mb-1">
                Nama Property / Apartemen *
              </label>
              <input
                type="text"
                placeholder="Contoh: Jakarta Residence"
                value={newPropName}
                onChange={(e) => setNewPropName(e.target.value)}
                className="h-9 w-full px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <div className="min-w-[180px] flex-1">
              <label className="block text-[11px] font-bold text-gray-600 mb-1">
                Alamat
              </label>
              <input
                type="text"
                placeholder="Alamat properti..."
                value={newPropAlamat}
                onChange={(e) => setNewPropAlamat(e.target.value)}
                className="h-9 w-full px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <button
              type="submit"
              disabled={savingProp}
              className="h-9 px-4 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] text-xs font-bold text-gray-900 cursor-pointer disabled:opacity-60"
            >
              {savingProp ? "Menyimpan..." : "+ Tambah Property"}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <tr>
                  <th className="p-3 font-bold">Kode</th>
                  <th className="p-3 font-bold">Nama Property</th>
                  <th className="p-3 font-bold">Alamat</th>
                  <th className="p-3 font-bold">Unit</th>
                  <th className="p-3 font-bold text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {properties.map((p) => {
                  const unitCount = units.filter((u) => u.propertyCode === p.code).length;
                  return (
                    <tr key={p.code}>
                      <td className="p-3 font-extrabold text-gray-900">{p.code}</td>
                      <td className="p-3 font-semibold text-gray-800">
                        {editingProp?.code === p.code ? (
                          <input
                            type="text"
                            value={editPropName}
                            onChange={(e) => setEditPropName(e.target.value)}
                            className="h-8 w-full max-w-xs px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-300 text-xs font-semibold"
                          />
                        ) : (
                          p.name
                        )}
                      </td>
                      <td className="p-3 text-gray-600">
                        {editingProp?.code === p.code ? (
                          <input
                            type="text"
                            value={editPropAlamat}
                            onChange={(e) => setEditPropAlamat(e.target.value)}
                            className="h-8 w-full px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-300 text-xs font-semibold"
                          />
                        ) : (
                          p.alamat || "-"
                        )}
                      </td>
                      <td className="p-3 text-gray-600">{unitCount} Unit</td>
                      <td className="p-3 text-center space-x-1.5">
                        {editingProp?.code === p.code ? (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch("/api/master", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    kind: "property",
                                    code: p.code,
                                    name: editPropName.trim(),
                                    ownerName: editPropOwner.trim(),
                                    alamat: editPropAlamat.trim(),
                                    noRekening: editPropRek.trim(),
                                  }),
                                });
                                if (res.ok) {
                                  setEditingProp(null);
                                  await onRefresh();
                                  onNotify?.({
                                    type: "success",
                                    title: "Properti Diperbarui",
                                    message: `Nama properti ${p.code} berhasil diperbarui.`,
                                  });
                                } else {
                                  const j = await res.json();
                                  onNotify?.({
                                    type: "error",
                                    title: "Gagal Memperbarui",
                                    message: j.error || "Gagal memperbarui properti.",
                                  });
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProp(null)}
                              className="px-2.5 py-1 rounded-lg bg-gray-200 text-gray-700 font-bold text-[11px] cursor-pointer"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProp(p);
                                setEditPropName(p.name);
                                setEditPropOwner(p.ownerName || "");
                                setEditPropAlamat(p.alamat || "");
                                setEditPropRek(p.noRekening || "");
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px] cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(
                                  `/api/master?kind=property&code=${encodeURIComponent(p.code)}`,
                                  { method: "DELETE" }
                                );
                                const j = await res.json();
                                if (res.ok) {
                                  await onRefresh();
                                  onNotify?.({
                                    type: "success",
                                    title: "Properti Dihapus",
                                    message: `Properti ${p.code} berhasil dihapus.`,
                                  });
                                } else {
                                  onNotify?.({
                                    type: "error",
                                    title: "Tidak Dapat Menghapus",
                                    message: j.error || "Gagal menghapus properti.",
                                  });
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold text-[11px] cursor-pointer"
                            >
                              Hapus
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "pics" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newPicCode.trim() || !newPicName.trim()) {
                onNotify?.({
                  type: "error",
                  title: "Data Belum Lengkap",
                  message: "Kode PIC dan nama PIC wajib diisi.",
                });
                return;
              }
              setSavingPic(true);
              try {
                const res = await fetch("/api/master", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    kind: "pic",
                    code: newPicCode.trim().toUpperCase(),
                    name: newPicName.trim(),
                  }),
                });
                const json = await res.json();
                if (!res.ok) {
                  onNotify?.({
                    type: "error",
                    title: "Gagal Menambah PIC",
                    message: json.error || "Terjadi kesalahan saat menyimpan PIC.",
                  });
                  return;
                }
                setNewPicCode("");
                setNewPicName("");
                await onRefresh();
                onNotify?.({
                  type: "success",
                  title: "PIC Ditambahkan",
                  message: `PIC ${json.pic.code} berhasil disimpan.`,
                });
              } catch {
                onNotify?.({
                  type: "error",
                  title: "Koneksi Bermasalah",
                  message: "Tidak dapat terhubung ke server.",
                });
              } finally {
                setSavingPic(false);
              }
            }}
            className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-end gap-3"
          >
            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">
                Kode PIC *
              </label>
              <input
                type="text"
                placeholder="Contoh: MAP"
                value={newPicCode}
                onChange={(e) => setNewPicCode(e.target.value.toUpperCase())}
                className="h-9 w-32 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-bold uppercase"
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[11px] font-bold text-gray-600 mb-1">
                Nama PIC *
              </label>
              <input
                type="text"
                placeholder="Contoh: Muhammad Arif Pratama"
                value={newPicName}
                onChange={(e) => setNewPicName(e.target.value)}
                className="h-9 w-full px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 text-xs font-semibold"
              />
            </div>
            <button
              type="submit"
              disabled={savingPic}
              className="h-9 px-4 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] text-xs font-bold text-gray-900 cursor-pointer disabled:opacity-60"
            >
              {savingPic ? "Menyimpan..." : "+ Tambah PIC"}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <tr>
                  <th className="p-3 font-bold">Kode PIC</th>
                  <th className="p-3 font-bold">Nama PIC</th>
                  <th className="p-3 font-bold text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pics.map((p) => (
                  <tr key={p.code}>
                    <td className="p-3 font-extrabold text-gray-900">{p.code}</td>
                    <td className="p-3 font-semibold text-gray-800">
                      {editingPic?.code === p.code ? (
                        <input
                          type="text"
                          value={editPicName}
                          onChange={(e) => setEditPicName(e.target.value)}
                          className="h-8 w-full max-w-xs px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-300 text-xs font-semibold"
                        />
                      ) : (
                        p.name
                      )}
                    </td>
                    <td className="p-3 text-center space-x-1.5">
                      {editingPic?.code === p.code ? (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/master", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  kind: "pic",
                                  code: p.code,
                                  name: editPicName.trim(),
                                }),
                              });
                              if (res.ok) {
                                setEditingPic(null);
                                await onRefresh();
                                onNotify?.({
                                  type: "success",
                                  title: "PIC Diperbarui",
                                  message: `Nama PIC ${p.code} berhasil diperbarui.`,
                                });
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPic(null)}
                            className="px-2.5 py-1 rounded-lg bg-gray-200 text-gray-700 font-bold text-[11px] cursor-pointer"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPic(p);
                              setEditPicName(p.name);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(
                                `/api/master?kind=pic&code=${encodeURIComponent(p.code)}`,
                                { method: "DELETE" }
                              );
                              if (res.ok) {
                                await onRefresh();
                                onNotify?.({
                                  type: "success",
                                  title: "PIC Dihapus",
                                  message: `PIC ${p.code} berhasil dihapus.`,
                                });
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold text-[11px] cursor-pointer"
                          >
                            Hapus
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "owner-surveys" && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
              <tr>
                <th className="p-3 font-bold">Nama Owner</th>
                <th className="p-3 font-bold">No. WA</th>
                <th className="p-3 font-bold">Property / Unit</th>
                <th className="p-3 font-bold">Tgl & Jam Survey</th>
                <th className="p-3 font-bold">PIC</th>
                <th className="p-3 font-bold">Catatan Standardisasi</th>
                <th className="p-3 font-bold">Foto Survey</th>
                <th className="p-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(() => {
                const q = filterText.trim().toLowerCase();
                const list = ownerSurveys.filter((s) => {
                  const matchProp = filterProp === "ALL" || s.kodeProperty === filterProp;
                  const matchText =
                    !q ||
                    s.namaOwner.toLowerCase().includes(q) ||
                    s.nomorUnit.toLowerCase().includes(q) ||
                    s.kodeProperty.toLowerCase().includes(q);
                  return matchProp && matchText;
                });
                if (list.length === 0) {
                  return (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-gray-400">
                        Belum ada riwayat Survey Unit Owner.
                      </td>
                    </tr>
                  );
                }
                return list.map((s) => {
                  const validPhotos = (s.photos || []).filter((p): p is string => Boolean(p));
                  return (
                    <tr key={s.id}>
                      <td className="p-3 font-bold text-gray-900">{s.namaOwner}</td>
                      <td className="p-3 text-gray-700">{s.noWhatsapp || "-"}</td>
                      <td className="p-3 font-semibold">
                        {s.kodeProperty} - {s.nomorUnit}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {s.tanggalSurvey} {s.jamSurvey}
                      </td>
                      <td className="p-3 font-semibold">{s.picSurvey}</td>
                      <td className="p-3 text-gray-600 max-w-[200px]">
                        {s.catatanStandardisasi || "-"}
                      </td>
                      <td className="p-3">
                        {validPhotos.length === 0 ? (
                          <span className="text-gray-400">-</span>
                        ) : (
                          <div className="flex gap-1.5">
                            {validPhotos.map((src, idx) => (
                              <a
                                key={idx}
                                href={src}
                                target="_blank"
                                rel="noreferrer"
                                className="w-10 h-10 rounded-lg overflow-hidden border border-gray-200 block"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={src} alt="Survey" className="w-full h-full object-cover" />
                              </a>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            s.status === "Done"
                              ? "bg-emerald-50 text-emerald-700"
                              : s.status === "Cancelled"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      )}

      {tab === "show-units" && !detailShowUnit && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
              <tr>
                <th className="p-3 font-bold">Nama</th>
                <th className="p-3 font-bold">WhatsApp</th>
                <th className="p-3 font-bold">Property</th>
                <th className="p-3 font-bold">Tgl & Jam S.U</th>
                <th className="p-3 font-bold">PIC</th>
                <th className="p-3 font-bold">Status</th>
                <th className="p-3 font-bold">Unit Ditunjukkan</th>
                <th className="p-3 font-bold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredShowUnits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-gray-400">
                    Tidak ada riwayat Show Unit untuk filter ini.
                  </td>
                </tr>
              ) : (
                filteredShowUnits.map((su) => (
                  <tr key={su.id}>
                    <td className="p-3 font-bold text-gray-900">{su.nama}</td>
                    <td className="p-3 text-gray-600">{su.noWhatsapp}</td>
                    <td className="p-3 font-semibold">{su.kodeProperty}</td>
                    <td className="p-3">
                      {su.tanggalShowUnit} {su.jamShowUnit}
                    </td>
                    <td className="p-3 font-semibold">{su.kodePic}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          su.status === "Done"
                            ? "bg-emerald-50 text-emerald-700"
                            : su.status === "Cancelled"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {su.status}
                      </span>
                    </td>
                    <td className="p-3 text-gray-600">
                      {su.doneUnits?.map((d) => d.unitNumber).join(", ") || "-"}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => openShowUnitDetail(su)}
                        className="px-3 py-1 rounded-lg bg-[#F5B014]/20 hover:bg-[#F5B014] text-gray-900 font-bold text-[11px] transition-colors cursor-pointer"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Edit Penghuni */}
      {editingTenant && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 space-y-4 shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <h3 className="text-sm font-extrabold text-gray-900">
              Edit Data Penghuni — {editingTenant.nama}
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Nama Tenant *</label>
                <input
                  type="text"
                  value={editingTenant.nama}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, nama: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">No. WhatsApp *</label>
                <input
                  type="text"
                  value={editingTenant.noWhatsapp}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, noWhatsapp: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Email</label>
                <input
                  type="email"
                  value={editingTenant.email || ""}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, email: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">No. KTP / ID</label>
                <input
                  type="text"
                  value={editingTenant.noId || ""}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, noId: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Property</label>
                <select
                  value={editingTenant.kodeProperty}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, kodeProperty: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-bold"
                >
                  {properties.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">No. Unit</label>
                <select
                  value={editingTenant.nomorProperty}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, nomorProperty: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-bold"
                >
                  {!units.some(
                    (u) =>
                      u.propertyCode === editingTenant.kodeProperty &&
                      u.unitNumber === editingTenant.nomorProperty
                  ) && (
                    <option value={editingTenant.nomorProperty}>
                      {editingTenant.nomorProperty}
                    </option>
                  )}
                  {units
                    .filter((u) => u.propertyCode === editingTenant.kodeProperty)
                    .map((u) => (
                      <option key={u.id} value={u.unitNumber}>
                        {u.unitNumber}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Harga Sewa (Rp)</label>
                <input
                  type="text"
                  value={editingTenant.hargaSewa}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, hargaSewa: e.target.value })
                  }
                  placeholder="Contoh: 4.500.000"
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Jumlah Deposit (Rp)</label>
                <input
                  type="text"
                  value={editingTenant.depositSewa || ""}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, depositSewa: e.target.value })
                  }
                  placeholder="Contoh: 500.000"
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Sistem Bayar (Per ... Bulan)</label>
                <select
                  value={editingTenant.periodePembayaran || "1"}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, periodePembayaran: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                >
                  <option value="1">Per 1 Bulan</option>
                  <option value="3">Per 3 Bulan</option>
                  <option value="6">Per 6 Bulan</option>
                  <option value="12">Per 12 Bulan</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">No. HP Kontak Darurat</label>
                <input
                  type="text"
                  value={editingTenant.kontakDarurat || ""}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, kontakDarurat: e.target.value })
                  }
                  placeholder="0812..."
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-bold mb-1">No. Rekening Penghuni</label>
                <input
                  type="text"
                  value={editingTenant.rekeningPenghuni || ""}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, rekeningPenghuni: e.target.value })
                  }
                  placeholder="Contoh: BCA 1234567890"
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-bold mb-1">Alamat sesuai KTP</label>
                <input
                  type="text"
                  value={editingTenant.alamat || ""}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, alamat: e.target.value })
                  }
                  placeholder="Alamat lengkap sesuai KTP"
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Mulai Kontrak</label>
                <input
                  type="date"
                  value={editingTenant.tanggalMulaiKontrak || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    const auto = calcMasaSewaBulan(val, editingTenant.tanggalSelesaiKontrak);
                    setEditingTenant({
                      ...editingTenant,
                      tanggalMulaiKontrak: val,
                      masaSewa: auto || editingTenant.masaSewa,
                    });
                  }}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Selesai Kontrak</label>
                <input
                  type="date"
                  value={editingTenant.tanggalSelesaiKontrak || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    const auto = calcMasaSewaBulan(editingTenant.tanggalMulaiKontrak, val);
                    setEditingTenant({
                      ...editingTenant,
                      tanggalSelesaiKontrak: val,
                      masaSewa: auto || editingTenant.masaSewa,
                    });
                  }}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Masa Sewa (Bulan)</label>
                <input
                  type="number"
                  min={1}
                  value={editingTenant.masaSewa || ""}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, masaSewa: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Pilihan IPL</label>
                <select
                  value={editingTenant.iplOption || "Dibayar Tenant"}
                  onChange={(e) =>
                    setEditingTenant({
                      ...editingTenant,
                      iplOption: e.target.value as "Dibayar Tenant" | "Free IPL",
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                >
                  <option value="Dibayar Tenant">Dibayar Tenant</option>
                  <option value="Free IPL">Free IPL</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block font-bold mb-1">No. Kontrak</label>
                <input
                  type="text"
                  value={editingTenant.contractNumber || ""}
                  onChange={(e) =>
                    setEditingTenant({ ...editingTenant, contractNumber: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={savingEditTenant}
                onClick={() => setEditingTenant(null)}
                className="flex-1 py-2 rounded-xl bg-gray-100 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingEditTenant}
                onClick={confirmUpdateTenant}
                className="flex-1 py-2 rounded-xl bg-[#65C484] border border-[#4A9F65] text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {savingEditTenant ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Unit */}
      {editingUnit && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setEditingUnit(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-gray-900">Edit Database Unit</h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block font-bold mb-1">Property</label>
                <select
                  value={editingUnit.propertyCode}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, propertyCode: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-bold"
                >
                  {properties.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">No. Unit</label>
                <input
                  type="text"
                  value={editingUnit.unitNumber}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, unitNumber: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Tipe</label>
                <select
                  value={editingUnit.type}
                  onChange={(e) =>
                    setEditingUnit({
                      ...editingUnit,
                      type: e.target.value as "Studio" | "1 BR" | "2 BR",
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-bold"
                >
                  <option value="Studio">Studio</option>
                  <option value="1 BR">1 BR</option>
                  <option value="2 BR">2 BR</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Status</label>
                <select
                  value={editingUnit.status}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, status: e.target.value as UnitStatus })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-bold"
                >
                  <option value="Available">Available</option>
                  <option value="Active">Active</option>
                  <option value="Booking">Booking</option>
                  <option value="Standardisasi">Standardisasi</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block font-bold mb-1">Kondisi Properti</label>
                <select
                  value={editingUnit.kondisi || "Furnished"}
                  onChange={(e) =>
                    setEditingUnit({
                      ...editingUnit,
                      kondisi: e.target.value as "Furnished" | "Unfurnished" | "Semi Furnished",
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-bold"
                >
                  <option value="Furnished">Furnished</option>
                  <option value="Unfurnished">Unfurnished</option>
                  <option value="Semi Furnished">Semi Furnished</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Luas Properti</label>
                <input
                  type="text"
                  value={editingUnit.luas || ""}
                  onChange={(e) => setEditingUnit({ ...editingUnit, luas: e.target.value })}
                  placeholder="Contoh: 32 m2"
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">IPL (Rp)</label>
                <input
                  type="number"
                  value={editingUnit.ipl ?? ""}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, ipl: Number(e.target.value || 0) })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Nama Owner</label>
                <input
                  type="text"
                  value={editingUnit.ownerName || ""}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, ownerName: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Kontak Owner</label>
                <input
                  type="text"
                  value={editingUnit.ownerContact || ""}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, ownerContact: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Email Owner</label>
                <input
                  type="email"
                  value={editingUnit.ownerEmail || ""}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, ownerEmail: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-bold mb-1">Rekening Owner</label>
                <input
                  type="text"
                  value={editingUnit.ownerRekening || ""}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, ownerRekening: e.target.value })
                  }
                  placeholder="Contoh: BCA 1234567890"
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Mulai Kerjasama Owner</label>
                <input
                  type="date"
                  value={editingUnit.ownerKerjasamaMulai || ""}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, ownerKerjasamaMulai: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Selesai Kerjasama Owner</label>
                <input
                  type="date"
                  value={editingUnit.ownerKerjasamaSelesai || ""}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, ownerKerjasamaSelesai: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUnit(null)}
                className="flex-1 py-2 rounded-xl bg-gray-100 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmUpdateUnit}
                className="flex-1 py-2 rounded-xl bg-[#65C484] border border-[#4A9F65] text-xs font-bold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "show-units" && detailShowUnit && (
        <div className="space-y-4">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl border border-gray-200">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setDetailShowUnit(null);
                  setIsEditingShowUnit(false);
                }}
                className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
              >
                ← Kembali ke Riwayat Show Unit
              </button>
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Detail Show Unit — {detailShowUnit.nama}
                </h3>
                <p className="text-[11px] text-gray-500">
                  Status: <span className="font-bold">{detailShowUnit.status}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!isEditingShowUnit ? (
                <button
                  type="button"
                  onClick={() => setIsEditingShowUnit(true)}
                  className="px-4 py-1.5 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] text-xs font-bold text-gray-900 cursor-pointer"
                >
                  Edit
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openShowUnitDetail(detailShowUnit)}
                    className="px-3.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={savingShowUnit}
                    onClick={handleSaveShowUnitEdit}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                  >
                    {savingShowUnit ? "Menyimpan..." : "Simpan Perubahan"}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Same 2-Column Layout as Create Show Unit */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column: Form Fields (Read-only unless Edit) */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-200 p-5 space-y-3.5">
              <h4 className="text-xs font-bold text-gray-800 border-b border-gray-100 pb-2">
                Informasi Jadwal & Calon Penghuni
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Nama Calon</label>
                  <input
                    type="text"
                    disabled={!isEditingShowUnit}
                    value={suNama}
                    onChange={(e) => setSuNama(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">No. WhatsApp</label>
                  <input
                    type="text"
                    disabled={!isEditingShowUnit}
                    value={suWhatsapp}
                    onChange={(e) => setSuWhatsapp(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Tanggal Show Unit</label>
                  <input
                    type="date"
                    disabled={!isEditingShowUnit}
                    value={suTanggal}
                    onChange={(e) => setSuTanggal(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Jam Show Unit (WIB)</label>
                  <input
                    type="time"
                    disabled={!isEditingShowUnit}
                    value={suJam}
                    onChange={(e) => setSuJam(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Rencana Check-In</label>
                  <input
                    type="date"
                    disabled={!isEditingShowUnit}
                    value={suCheckIn}
                    onChange={(e) => setSuCheckIn(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Property</label>
                  <select
                    disabled={!isEditingShowUnit}
                    value={suProp}
                    onChange={(e) => setSuProp(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  >
                    {properties.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Kode PIC</label>
                  <input
                    type="text"
                    disabled={!isEditingShowUnit}
                    value={suPic}
                    onChange={(e) => setSuPic(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Tipe Unit Diminati</label>
                  <input
                    type="text"
                    disabled={!isEditingShowUnit}
                    value={suType}
                    onChange={(e) => setSuType(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Referral</label>
                  <input
                    type="text"
                    disabled={!isEditingShowUnit}
                    value={suReferral}
                    onChange={(e) => setSuReferral(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Nama Referral</label>
                  <input
                    type="text"
                    disabled={!isEditingShowUnit}
                    value={suNamaReferral}
                    onChange={(e) => setSuNamaReferral(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-gray-600 mb-1">Range Budget</label>
                  <input
                    type="text"
                    disabled={!isEditingShowUnit}
                    value={suBudget}
                    onChange={(e) => setSuBudget(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-gray-600 mb-1">Catatan</label>
                  <textarea
                    rows={3}
                    disabled={!isEditingShowUnit}
                    value={suCatatan}
                    onChange={(e) => setSuCatatan(e.target.value)}
                    className="w-full p-3 rounded-lg bg-[#F2F2F2] border border-gray-200 font-semibold text-gray-800 disabled:opacity-75"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Unit Ditunjukkan & Foto Hasil Show Unit */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-200 p-5 space-y-3.5">
              <h4 className="text-xs font-bold text-gray-800 border-b border-gray-100 pb-2">
                Unit Ditunjukkan & Foto Hasil Show Unit
              </h4>
              {!detailShowUnit.doneUnits || detailShowUnit.doneUnits.length === 0 ? (
                <p className="text-xs text-gray-400 italic py-4">
                  Belum ada unit atau foto hasil Show Unit yang tersimpan.
                </p>
              ) : (
                <div className="space-y-4">
                  {detailShowUnit.doneUnits.map((du, idx) => {
                    const validPhotos = (du.photos || []).filter((p): p is string => Boolean(p));
                    return (
                      <div
                        key={`${du.unitId}-${idx}`}
                        className="border border-gray-200 rounded-xl p-3 space-y-2.5 bg-gray-50/50"
                      >
                        <p className="text-xs font-bold text-gray-900">
                          Unit: {du.unitNumber}
                        </p>
                        {validPhotos.length === 0 ? (
                          <p className="text-[11px] text-gray-400">Tidak ada foto terlampir.</p>
                        ) : (
                          <div className="grid grid-cols-2 gap-2.5">
                            {validPhotos.map((src, pIdx) => (
                              <a
                                key={pIdx}
                                href={src}
                                target="_blank"
                                rel="noreferrer"
                                className="block rounded-lg overflow-hidden border border-gray-200 bg-white aspect-video hover:opacity-90"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={src}
                                  alt={`Show Unit ${du.unitNumber} #${pIdx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        danger={confirmState.danger}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
        onConfirm={async () => {
          await confirmState.action();
          setConfirmState((s) => ({ ...s, open: false }));
        }}
      />
    </div>
  );
}
