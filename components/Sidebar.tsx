"use client";
import React, { useState } from "react";
import { FamilienLogo } from "./Logo";

export type MenuKey =
  | "dashboard"
  | "tenant-show-unit"
  | "tenant-admission"
  | "maintenance-logistic"
  | "additional-request"
  | "finance"
  | "deposit"
  | "survey-unit-owner"
  | "admission-owner"
  | "report"
  | "database"
  | "setting";

export const MENU_ITEMS: { key: MenuKey; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "tenant-show-unit", label: "Tenant Show Unit" },
  { key: "tenant-admission", label: "Tenant Admission" },
  { key: "additional-request", label: "Additional & Request" },
  { key: "maintenance-logistic", label: "Request & Maintenance" },
  { key: "finance", label: "Finance" },
  { key: "deposit", label: "Deposit" },
  { key: "survey-unit-owner", label: "Survey Unit Owner" },
  { key: "admission-owner", label: "Admission Owner" },
  { key: "report", label: "Report" },
  { key: "database", label: "Database" },
  { key: "setting", label: "Setting" },
];

function MenuIcon({ menuKey }: { menuKey: MenuKey }) {
  const cls = "w-4 h-4 shrink-0";
  switch (menuKey) {
    case "dashboard":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "tenant-show-unit":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "tenant-admission":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="16" y2="17" />
        </svg>
      );
    case "maintenance-logistic":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      );
    case "additional-request":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M12 18v-6" />
          <path d="M9 15h6" />
        </svg>
      );
    case "finance":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.8 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5" />
          <path d="M12 6.5v11" />
        </svg>
      );
    case "deposit":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case "survey-unit-owner":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <circle cx="12" cy="13" r="2.5" />
        </svg>
      );
    case "admission-owner":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case "report":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
    case "database":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
          <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
        </svg>
      );
    case "setting":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

interface SidebarProps {
  activeMenu: MenuKey;
  onSelectMenu: (key: MenuKey) => void;
  onLogout?: () => void;
}

export function Sidebar({ activeMenu, onSelectMenu, onLogout }: SidebarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mainItems = MENU_ITEMS.filter((m) => m.key !== "setting");
  const settingItem = MENU_ITEMS.find((m) => m.key === "setting")!;

  const mobileQuickItems: { key: MenuKey; shortLabel: string }[] = [
    { key: "dashboard", shortLabel: "Home" },
    { key: "tenant-show-unit", shortLabel: "Show Unit" },
    { key: "finance", shortLabel: "Finance" },
    { key: "maintenance-logistic", shortLabel: "Work Order" },
  ];

  return (
    <>
    <aside className="hidden md:flex w-[232px] shrink-0 bg-[#3F3F3F] h-screen sticky top-0 flex-col justify-between py-5 px-3 select-none overflow-y-auto border-r border-black/10">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2.5 pb-5 mb-4 border-b border-white/10">
          <FamilienLogo size={40} compact />
          <div className="min-w-0">
            <p className="text-[13px] font-extrabold tracking-wide text-white leading-tight truncate">
              FAMILIEN HAUS
            </p>
            <p className="text-[10px] font-semibold tracking-wider text-[#F5B014] leading-tight mt-0.5 truncate">
              HAUS LIVING
            </p>
          </div>
        </div>

        {/* Main Navigation */}
        <nav className="flex flex-col gap-1">
          {mainItems.map((item) => {
            const isActive = activeMenu === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectMenu(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold transition-all duration-150 cursor-pointer ${
                  isActive
                    ? "bg-[#F5B014] text-gray-900 font-bold shadow-sm"
                    : "text-gray-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                <MenuIcon menuKey={item.key} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Settings & Log Out */}
      <div className="pt-4 mt-4 border-t border-white/10 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => onSelectMenu("setting")}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold transition-all duration-150 cursor-pointer ${
            activeMenu === settingItem.key
              ? "bg-[#F5B014] text-gray-900 font-bold shadow-sm"
              : "text-gray-200 hover:bg-white/10 hover:text-white"
          }`}
        >
          <MenuIcon menuKey="setting" />
          <span>Setting</span>
        </button>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold text-red-300 hover:bg-red-500/15 hover:text-red-200 transition cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Log Out</span>
          </button>
        )}
      </div>
    </aside>

    {/* Mobile Sidebar Drawer (Opens from left when Menu is clicked) */}
    {mobileMenuOpen && (
      <div
        className="md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex"
        onClick={() => setMobileMenuOpen(false)}
      >
        <aside
          className="w-[252px] max-w-[82vw] bg-[#3F3F3F] h-full flex flex-col justify-between py-5 px-3 select-none overflow-y-auto shadow-2xl border-r border-white/10"
          onClick={(e) => e.stopPropagation()}
        >
          <div>
            <div className="flex items-center justify-between px-2 pb-4 mb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <FamilienLogo size={36} compact />
                <div className="min-w-0">
                  <p className="text-[13px] font-extrabold tracking-wide text-white leading-tight truncate">
                    FAMILIEN HAUS
                  </p>
                  <p className="text-[10px] font-semibold tracking-wider text-[#F5B014] leading-tight mt-0.5 truncate">
                    HAUS LIVING
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold text-gray-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <nav className="flex flex-col gap-1">
              {mainItems.map((item) => {
                const isActive = activeMenu === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onSelectMenu(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold transition-all duration-150 cursor-pointer ${
                      isActive
                        ? "bg-[#F5B014] text-gray-900 font-bold shadow-sm"
                        : "text-gray-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <MenuIcon menuKey={item.key} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 mt-4 border-t border-white/10 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                onSelectMenu("setting");
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold transition-all duration-150 cursor-pointer ${
                activeMenu === settingItem.key
                  ? "bg-[#F5B014] text-gray-900 font-bold shadow-sm"
                  : "text-gray-200 hover:bg-white/10 hover:text-white"
              }`}
            >
              <MenuIcon menuKey="setting" />
              <span>Setting</span>
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold text-red-300 hover:bg-red-500/15 hover:text-red-200 transition cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Log Out</span>
              </button>
            )}
          </div>
        </aside>
      </div>
    )}

    {/* Mobile Bottom Navbar */}
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#3F3F3F] border-t border-white/15 px-1 py-1.5 flex items-center justify-around shadow-xl">
      {mobileQuickItems.map((item) => {
        const isActive = activeMenu === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              onSelectMenu(item.key);
              setMobileMenuOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
              isActive ? "text-[#F5B014]" : "text-gray-300"
            }`}
          >
            <MenuIcon menuKey={item.key} />
            <span>{item.shortLabel}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setMobileMenuOpen((v) => !v)}
        className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
          mobileMenuOpen ? "text-[#F5B014]" : "text-gray-300"
        }`}
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
        <span>Menu</span>
      </button>
    </nav>
    </>
  );
}
