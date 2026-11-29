"use client";
import React, { useState } from "react";
import { UserAccount } from "@/lib/types";

interface TopbarProps {
  pageTitle: string;
  user: Omit<UserAccount, "password">;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  notificationCount: number;
  notificationItems?: string[];
  onLogout: () => void;
}

export function Topbar({
  pageTitle,
  user,
  searchQuery,
  onSearchChange,
  notificationCount,
  notificationItems = [],
  onLogout,
}: TopbarProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotif, setShowNotif] = useState(false);

  return (
    <header className="h-16 bg-white border-b border-gray-200/80 px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Active Page Title */}
      <div className="min-w-[140px]">
        <h1 className="text-base font-extrabold text-gray-900 tracking-tight truncate">
          {pageTitle}
        </h1>
      </div>

      {/* Center: Pill Search Bar */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <svg
            className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search..."
            className="w-full pl-10 pr-4 py-2 rounded-full border border-gray-200 bg-gray-50/70 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#F5B014] focus:bg-white transition"
          />
        </div>
      </div>

      {/* Right: Notification Bell & User Profile */}
      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotif(!showNotif);
              setShowDropdown(false);
            }}
            className="relative w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200/70 text-gray-700 flex items-center justify-center transition cursor-pointer"
            title="Notifikasi"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {notificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#F5B014] text-[10px] font-extrabold text-gray-900 flex items-center justify-center shadow-xs">
                {notificationCount}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-gray-100 p-3 z-40">
              <p className="text-xs font-extrabold text-gray-900 pb-2 border-b border-gray-100">
                Notifikasi Sistem ({notificationCount})
              </p>
              <div className="mt-2 space-y-1.5 max-h-56 overflow-y-auto">
                {notificationItems.length === 0 ? (
                  <p className="text-[11px] text-gray-500 py-2">Semua tugas terkendali.</p>
                ) : (
                  notificationItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="text-[11px] text-gray-700 bg-gray-50 rounded-lg px-2.5 py-2 border border-gray-100"
                    >
                      {item}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowDropdown(!showDropdown);
              setShowNotif(false);
            }}
            className="flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-full hover:bg-gray-100 transition cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-[#F5B014]/25 border border-[#F5B014] flex items-center justify-center text-xs font-extrabold text-[#9A6B00]">
              {user.name
                .split(" ")
                .slice(0, 2)
                .map((n) => n[0])
                .join("")}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-xs font-bold text-gray-800 leading-tight">{user.name}</p>
              <p className="text-[10px] text-gray-500 leading-tight">{user.role}</p>
            </div>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-gray-400"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-1.5 z-40">
              <div className="px-3.5 py-2 border-b border-gray-100">
                <p className="text-[11px] font-semibold text-gray-800 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowDropdown(false);
                  onLogout();
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
              >
                Keluar (Logout)
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
