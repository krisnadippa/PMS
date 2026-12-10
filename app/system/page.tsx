"use client";
import React, { useCallback, useEffect, useState } from "react";
import {
  AdditionalRequest,
  DailyTask,
  DepositAdjustment,
  FinanceReceivable,
  InvoiceRecord,
  LogisticsItem,
  MaintenanceTicket,
  OwnerAdmission,
  OwnerSettlement,
  OwnerSurvey,
  ParkingMember,
  PicMaster,
  PropertyMaster,
  ShowUnitRequest,
  StockPurchase,
  TenantAdmission,
  UnitMaster,
  UserAccount,
  VendorPayment,
  VendorSupplier,
} from "@/lib/types";
import { LoginScreen } from "@/components/LoginScreen";
import { MENU_ITEMS, MenuKey, Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { DashboardView } from "@/components/DashboardView";
import { TenantShowUnitView } from "@/components/TenantShowUnitView";
import { TenantAdmissionView } from "@/components/TenantAdmissionView";
import { MaintenanceLogisticView } from "@/components/MaintenanceLogisticView";
import { AdditionalRequestView } from "@/components/AdditionalRequestView";
import { FinanceView } from "@/components/FinanceView";
import { DepositView } from "@/components/DepositView";
import { OwnerAdmissionView, OwnerSurveyView } from "@/components/OwnerViews";
import { ReportView } from "@/components/ReportView";
import { DatabaseView } from "@/components/DatabaseView";
import { SettingView } from "@/components/SettingView";
import { PopupFeedback, PopupState } from "@/components/PopupFeedback";

export default function HomePage() {
  const [user, setUser] = useState<Omit<UserAccount, "password"> | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeMenu, setActiveMenu] = useState<MenuKey>("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [popup, setPopup] = useState<PopupState | null>(null);

  const notify = useCallback((p: Omit<PopupState, "open">) => {
    setPopup({ ...p, open: true });
  }, []);

  const [properties, setProperties] = useState<PropertyMaster[]>([]);
  const [units, setUnits] = useState<UnitMaster[]>([]);
  const [pics, setPics] = useState<PicMaster[]>([]);
  const [showUnits, setShowUnits] = useState<ShowUnitRequest[]>([]);
  const [admissions, setAdmissions] = useState<TenantAdmission[]>([]);
  const [logistics, setLogistics] = useState<LogisticsItem[]>([]);
  const [maintenanceTickets, setMaintenanceTickets] = useState<MaintenanceTicket[]>([]);
  const [additionalRequests, setAdditionalRequests] = useState<AdditionalRequest[]>([]);
  const [ownerSurveys, setOwnerSurveys] = useState<OwnerSurvey[]>([]);
  const [ownerAdmissions, setOwnerAdmissions] = useState<OwnerAdmission[]>([]);
  const [receivables, setReceivables] = useState<FinanceReceivable[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [vendors, setVendors] = useState<VendorSupplier[]>([]);
  const [stockPurchases, setStockPurchases] = useState<StockPurchase[]>([]);
  const [vendorPayments, setVendorPayments] = useState<VendorPayment[]>([]);
  const [parkingMembers, setParkingMembers] = useState<ParkingMember[]>([]);
  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>([]);
  const [settlements, setSettlements] = useState<OwnerSettlement[]>([]);
  const [depositAdjustments, setDepositAdjustments] = useState<DepositAdjustment[]>([]);

  const loadAllData = useCallback(async () => {
    const ts = Date.now();
    const [masterRes, showRes, admRes, opsRes, finRes] = await Promise.all([
      fetch(`/api/master?t=${ts}`, { cache: "no-store" }),
      fetch(`/api/show-units?t=${ts}`, { cache: "no-store" }),
      fetch(`/api/admissions?t=${ts}`, { cache: "no-store" }),
      fetch(`/api/operations?t=${ts}`, { cache: "no-store" }),
      fetch(`/api/finance?t=${ts}`, { cache: "no-store" }),
    ]);
    if (masterRes.ok) {
      const m = await masterRes.json();
      setProperties(m.properties || []);
      setUnits(m.units || []);
      setPics(m.pics || []);
    }
    if (showRes.ok) {
      const s = await showRes.json();
      setShowUnits(s.showUnits || []);
    }
    if (admRes.ok) {
      const a = await admRes.json();
      setAdmissions(a.admissions || []);
    }
    if (opsRes.ok) {
      const o = await opsRes.json();
      setLogistics(o.logistics || []);
      setMaintenanceTickets(o.maintenanceTickets || []);
      setAdditionalRequests(o.additionalRequests || []);
      setOwnerSurveys(o.ownerSurveys || []);
      setOwnerAdmissions(o.ownerAdmissions || []);
      setVendors(o.vendors || []);
      setStockPurchases(o.stockPurchases || []);
      setVendorPayments(o.vendorPayments || []);
      setParkingMembers(o.parkingMembers || []);
      setDailyTasks(o.dailyTasks || []);
    }
    if (finRes.ok) {
      const f = await finRes.json();
      setReceivables(f.receivables || []);
      setSettlements(f.settlements || []);
      setDepositAdjustments(f.depositAdjustments || []);
      setInvoices(f.invoices || []);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      const saved = localStorage.getItem("fhl_user");
      if (saved) {
        try {
          setUser(JSON.parse(saved));
        } catch {
          localStorage.removeItem("fhl_user");
        }
      }
      setAuthChecked(true);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        void loadAllData();
      }
    });
    return () => {
      active = false;
    };
  }, [user, loadAllData]);

  if (!authChecked) {
    return null;
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={(u) => setUser(u)} />;
  }

  const pendingShowCount = showUnits.filter((s) => s.status === "Pending").length;
  const unpaidCount = receivables.filter((r) => r.status === "Unpaid (Piutang)").length;
  const currentPageTitle =
    MENU_ITEMS.find((m) => m.key === activeMenu)?.label || "Dashboard";

  const handleLogout = () => {
    localStorage.removeItem("fhl_user");
    setUser(null);
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F4F5F7]">
      <Sidebar activeMenu={activeMenu} onSelectMenu={setActiveMenu} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Topbar
          pageTitle={currentPageTitle}
          user={user}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          notificationCount={pendingShowCount + unpaidCount}
          notificationItems={[
            ...(pendingShowCount > 0
              ? [`${pendingShowCount} antrian Show Unit menunggu diproses`]
              : []),
            ...(unpaidCount > 0
              ? [`${unpaidCount} tagihan/piutang belum dipotong di Settlement`]
              : []),
          ]}
          onLogout={handleLogout}
        />

        <main className="flex-1 p-5 md:p-6 overflow-y-auto">
          {activeMenu === "dashboard" && (
            <DashboardView
              user={user}
              units={units}
              showUnits={showUnits}
              admissions={admissions}
              onNavigate={setActiveMenu}
            />
          )}

          {activeMenu === "tenant-show-unit" && (
            <TenantShowUnitView
              showUnits={showUnits}
              properties={properties}
              units={units}
              pics={pics}
              searchQuery={searchQuery}
              onRefresh={loadAllData}
              onNotify={notify}
            />
          )}

          {activeMenu === "tenant-admission" && (
            <TenantAdmissionView
              admissions={admissions}
              properties={properties}
              units={units}
              showUnits={showUnits}
              onRefresh={loadAllData}
              onNotify={notify}
              onSuccessRedirect={() => setActiveMenu("finance")}
            />
          )}

          {activeMenu === "maintenance-logistic" && (
            <MaintenanceLogisticView
              tickets={maintenanceTickets}
              logistics={logistics}
              vendors={vendors}
              stockPurchases={stockPurchases}
              vendorPayments={vendorPayments}
              dailyTasks={dailyTasks}
              properties={properties}
              units={units}
              pics={pics}
              onRefresh={loadAllData}
              onNotify={notify}
            />
          )}

          {activeMenu === "additional-request" && (
            <AdditionalRequestView
              requests={additionalRequests}
              parkingMembers={parkingMembers}
              properties={properties}
              units={units}
              onRefresh={loadAllData}
            />
          )}

          {activeMenu === "finance" && (
            <FinanceView
              receivables={receivables}
              settlements={settlements}
              invoices={invoices}
              properties={properties}
              units={units}
              admissions={admissions}
              ownerAdmissions={ownerAdmissions}
              tickets={maintenanceTickets}
              onRefresh={loadAllData}
              onNotify={notify}
            />
          )}

          {activeMenu === "deposit" && (
            <DepositView
              admissions={admissions}
              adjustments={depositAdjustments}
              onRefresh={loadAllData}
            />
          )}

          {activeMenu === "survey-unit-owner" && (
            <OwnerSurveyView
              surveys={ownerSurveys}
              properties={properties}
              pics={pics}
              onRefresh={loadAllData}
            />
          )}

          {activeMenu === "admission-owner" && (
            <OwnerAdmissionView
              ownerAdmissions={ownerAdmissions}
              properties={properties}
              surveys={ownerSurveys}
              onRefresh={loadAllData}
            />
          )}

          {activeMenu === "report" && (
            <ReportView
              units={units}
              showUnits={showUnits}
              admissions={admissions}
              tickets={maintenanceTickets}
              logistics={logistics}
              receivables={receivables}
              settlements={settlements}
            />
          )}

          {activeMenu === "database" && (
            <DatabaseView
              properties={properties}
              units={units}
              pics={pics}
              showUnits={showUnits}
              admissions={admissions}
              onRefresh={loadAllData}
              onNotify={notify}
            />
          )}

          {activeMenu === "setting" && <SettingView />}
        </main>
      </div>
      <PopupFeedback popup={popup} onClose={() => setPopup(null)} />
    </div>
  );
}
