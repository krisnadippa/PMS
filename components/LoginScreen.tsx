"use client";
import React, { useState } from "react";
import { FamilienLogo } from "./Logo";
import { UserAccount } from "@/lib/types";

interface LoginScreenProps {
  onLoginSuccess: (user: Omit<UserAccount, "password">) => void;
}

export function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState("angga@familienhaus.id");
  const [password, setPassword] = useState("admin123");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Modal Request Member ke Super Admin
  const [showReqModal, setShowReqModal] = useState(false);
  const [reqName, setReqName] = useState("");
  const [reqEmail, setReqEmail] = useState("");
  const [reqPassword, setReqPassword] = useState("");
  const [reqRole, setReqRole] = useState<"PIC" | "Admin">("PIC");
  const [reqMessage, setReqMessage] = useState("");
  const [reqError, setReqError] = useState("");

  // Modal Lupa Password
  const [showForgotModal, setShowForgotModal] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal masuk.");
      } else {
        if (rememberMe) {
          localStorage.setItem("fhl_user", JSON.stringify(json.user));
        }
        onLoginSuccess(json.user);
      }
    } catch {
      setError("Terjadi kesalahan jaringan lokal.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError("");
    setReqMessage("");
    const res = await fetch("/api/auth", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: reqName,
        email: reqEmail,
        password: reqPassword,
        role: reqRole,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setReqError(json.error || "Gagal mengirim request.");
    } else {
      setReqMessage(
        "Request Member berhasil dikirim ke Super Admin! Silakan tunggu persetujuan di menu Setting."
      );
      setReqName("");
      setReqEmail("");
      setReqPassword("");
    }
  };

  return (
    <div className="min-h-screen bg-[#ECEEF2] flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-[1040px] min-h-[600px] bg-white rounded-3xl shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-2 border border-gray-100">
        {/* Left Branding Panel */}
        <div className="relative bg-gradient-to-br from-[#FBF7EE] via-[#FDFBF6] to-[#F5EFE2] p-8 md:p-12 flex flex-col items-center justify-center text-center border-b md:border-b-0 md:border-r border-gray-100 overflow-hidden">
          <div className="relative z-10 flex flex-col items-center">
            <FamilienLogo size={116} />
            <h1 className="mt-6 text-2xl font-extrabold tracking-wide text-[#222222]">
              FAMILIEN HAUS LIVING
            </h1>
            <p className="mt-1 text-base font-medium text-[#D99B10]">
              Property Management System
            </p>
            <div className="w-10 h-0.5 bg-[#F5B014] my-5 rounded-full" />
            <p className="text-sm text-gray-600 max-w-xs leading-relaxed">
              Sistem terintegrasi untuk mengelola properti, penyewa, keuangan,
              perawatan, dan laporan secara mudah dan profesional.
            </p>
          </div>

          {/* Subtle bottom cityscape + warm accent bar matching mockup */}
          <div className="absolute bottom-0 left-0 right-0 h-2 bg-[#F5B014]" />
          <svg
            className="absolute bottom-2 right-0 w-72 h-28 text-[#E6D5B5]/60 pointer-events-none"
            viewBox="0 0 300 110"
            fill="none"
          >
            <rect x="30" y="55" width="32" height="55" stroke="currentColor" strokeWidth="1.5" />
            <rect x="70" y="30" width="38" height="80" stroke="currentColor" strokeWidth="1.5" />
            <rect x="115" y="45" width="30" height="65" stroke="currentColor" strokeWidth="1.5" />
            <rect x="155" y="18" width="44" height="92" stroke="currentColor" strokeWidth="1.5" />
            <rect x="208" y="40" width="36" height="70" stroke="currentColor" strokeWidth="1.5" />
            <rect x="252" y="60" width="30" height="50" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </div>

        {/* Right Login Form Panel */}
        <div className="p-8 md:p-12 flex flex-col justify-center bg-white">
          <div className="max-w-sm w-full mx-auto">
            <h2 className="text-2xl font-bold text-gray-900">
              Selamat Datang Kembali
            </h2>
            <p className="text-sm text-gray-500 mt-1 mb-7">
              Silakan masuk untuk melanjutkan ke sistem
            </p>

            {error && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Masukkan email Anda"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F5B014]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password Anda"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F5B014]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label="Toggle password"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-gray-300 text-[#F5B014] focus:ring-[#F5B014]"
                  />
                  Ingat saya
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-blue-600 hover:underline font-medium"
                >
                  Lupa password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-[#F5B014] hover:bg-[#E09F0D] text-gray-900 font-bold text-sm transition cursor-pointer disabled:opacity-60"
              >
                {loading ? "Memproses..." : "Masuk"}
              </button>
            </form>

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs text-gray-400">atau masuk dengan</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            <button
              type="button"
              onClick={() =>
                onLoginSuccess({
                  id: "usr-1",
                  name: "Angga Pratama",
                  email: "angga@familienhaus.id",
                  role: "Super Admin",
                  status: "Active",
                })
              }
              className="w-full py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              Login dengan SSO
            </button>

            <p className="text-center text-xs text-gray-500 mt-6">
              Belum punya akun?{" "}
              <button
                type="button"
                onClick={() => {
                  setShowReqModal(true);
                  setReqMessage("");
                  setReqError("");
                }}
                className="text-blue-600 hover:underline font-semibold cursor-pointer"
              >
                Hubungi Super Admin
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* Modal Request Member ke Super Admin */}
      {showReqModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">
                Req. Member ke Super Admin
              </h3>
              <button
                onClick={() => setShowReqModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                ×
              </button>
            </div>
            {reqMessage && (
              <div className="mb-3 p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-700">
                {reqMessage}
              </div>
            )}
            {reqError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {reqError}
              </div>
            )}
            <form onSubmit={handleRequestMember} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={reqName}
                  onChange={(e) => setReqName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={reqEmail}
                  onChange={(e) => setReqEmail(e.target.value)}
                  placeholder="nama@familienhaus.id"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={reqPassword}
                  onChange={(e) => setReqPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Role Diminta
                </label>
                <select
                  value={reqRole}
                  onChange={(e) => setReqRole(e.target.value as "PIC" | "Admin")}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                >
                  <option value="PIC">PIC Show Unit</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReqModal(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#F5B014] text-xs font-bold text-gray-900"
                >
                  Kirim Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Lupa Password */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-gray-900 mb-2">
              Reset Password
            </h3>
            <p className="text-xs text-gray-600 mb-4 leading-relaxed">
              Untuk reset password akun lokal, silakan hubungi{" "}
              <strong>Super Admin (Angga Pratama)</strong> atau gunakan akun
              default: <code>angga@familienhaus.id</code> / <code>admin123</code>.
            </p>
            <button
              onClick={() => setShowForgotModal(false)}
              className="w-full py-2 rounded-xl bg-[#F5B014] text-xs font-bold text-gray-900"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
