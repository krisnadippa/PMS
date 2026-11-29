"use client";
import React, { useEffect, useState } from "react";
import { UserAccount } from "@/lib/types";

export function SettingView() {
  const [users, setUsers] = useState<Omit<UserAccount, "password">[]>([]);

  const loadUsers = async () => {
    const res = await fetch("/api/auth");
    const json = await res.json();
    setUsers(json.users || []);
  };

  useEffect(() => {
    let active = true;
    fetch("/api/auth")
      .then((res) => res.json())
      .then((json) => {
        if (active) setUsers(json.users || []);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleStatus = async (id: string, nextStatus: "Active" | "Pending") => {
    await fetch("/api/auth", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: nextStatus }),
    });
    await loadUsers();
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
      <div>
        <h2 className="text-base font-extrabold text-gray-900">
          Setting — Manajemen Member & Approval Super Admin
        </h2>
        <p className="text-xs text-gray-500">
          Kelola akun member dan setujui permintaan akun baru dari halaman Login.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
            <tr>
              <th className="p-3 font-bold">Nama</th>
              <th className="p-3 font-bold">Email</th>
              <th className="p-3 font-bold">Role</th>
              <th className="p-3 font-bold">Status</th>
              <th className="p-3 font-bold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3 font-bold text-gray-900">{u.name}</td>
                <td className="p-3 text-gray-600">{u.email}</td>
                <td className="p-3 font-semibold">{u.role}</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      u.status === "Active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {u.status}
                  </span>
                </td>
                <td className="p-3">
                  {u.role !== "Super Admin" && (
                    <button
                      type="button"
                      onClick={() =>
                        toggleStatus(u.id, u.status === "Active" ? "Pending" : "Active")
                      }
                      className="px-3 py-1 rounded-lg bg-[#F5B014] hover:bg-[#E09F0D] text-[11px] font-bold text-gray-900 cursor-pointer"
                    >
                      {u.status === "Pending" ? "Approve Member" : "Nonaktifkan"}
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
