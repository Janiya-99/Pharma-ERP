import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { resolveBusinessProfile } from "../../config/businessNavigation";
import { confirmAction, notifyInfo } from "../../utils/alerts";
import {
  ArrowRight,
  Building2,
  HelpCircle,
  Landmark,
  LayoutGrid,
  LogOut,
  MapPin,
  Package,
  Receipt,
  ShieldCheck,
} from "lucide-react";

interface ModuleCardMeta {
  code: string;
  defaultName: string;
  desc: string;
  icon: React.ElementType;
  accentBg: string;
  accentText: string;
  tag: string;
}

const MODULE_META: Record<string, ModuleCardMeta> = {
  CONTROL_CENTER: {
    code: "CONTROL_CENTER",
    defaultName: "Control Center",
    desc: "Manage company profile, branches, departments, user roles, and security audit logs.",
    icon: LayoutGrid,
    accentBg: "bg-indigo-50 border-indigo-100",
    accentText: "text-indigo-600",
    tag: "Administration",
  },
  FINANCE: {
    code: "FINANCE",
    defaultName: "Finance & Accounting",
    desc: "Access chart of accounts, journal entries, banking, reconciliations, and financial statements.",
    icon: Landmark,
    accentBg: "bg-emerald-50 border-emerald-100",
    accentText: "text-emerald-600",
    tag: "Accounting",
  },
  INVENTORY: {
    code: "INVENTORY",
    defaultName: "Inventory & Stock",
    desc: "Track products, batches, expiry dates, warehouses, goods receipts, and stock transfers.",
    icon: Package,
    accentBg: "bg-sky-50 border-sky-100",
    accentText: "text-sky-600",
    tag: "Operations",
  },
  INVOICE_CENTER: {
    code: "INVOICE_CENTER",
    defaultName: "Sales & Billing",
    desc: "Create sales orders, tax invoices, customer receipts, and custom print templates.",
    icon: Receipt,
    accentBg: "bg-amber-50 border-amber-100",
    accentText: "text-amber-600",
    tag: "Revenue",
  },
  COMPLIANCE_CENTER: {
    code: "COMPLIANCE_CENTER",
    defaultName: "Compliance & QA",
    desc: "Monitor batch holds, recalls, deviations, CAPA workflows, and regulatory licenses.",
    icon: ShieldCheck,
    accentBg: "bg-violet-50 border-violet-100",
    accentText: "text-violet-600",
    tag: "Governance",
  },
};

export const ModuleSelectionPage = () => {
  const { user, company, activeBranch, softwareModules, logoutUser, switchActiveSoftware } =
    useAuth();
  const navigate = useNavigate();
  const [switching, setSwitching] = useState<string | null>(null);

  const businessProfile = resolveBusinessProfile(company?.industry);
  const companyName =
    company?.company_name || company?.legal_name || company?.name || "Enterprise Workspace";
  const companyInitials = companyName
    .split(" ")
    .filter(Boolean)
    .map((w: string) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const userName = user?.full_name || user?.name || "User";
  const userInitials =
    userName
      .split(" ")
      .filter(Boolean)
      .map((n: string) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const handleModuleClick = async (moduleCode: string) => {
    setSwitching(moduleCode);
    const success = await switchActiveSoftware(moduleCode);
    if (success) {
      navigate(`/${moduleCode.toLowerCase().replace(/_/g, "-")}/dashboard`);
    } else {
      setSwitching(null);
    }
  };

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: "Sign out of workspace?",
      text: `You are currently signed into ${companyName}.`,
      confirmText: "Yes, Sign Out",
      cancelText: "Stay Signed In",
      variant: "warning",
    });
    if (!ok) return;
    logoutUser();
    notifyInfo("Signed out successfully");
    navigate("/login");
  };

  const activeList =
    softwareModules && softwareModules.length > 0
      ? softwareModules.map((m: any) => m.software_code)
      : ["CONTROL_CENTER", "FINANCE", "INVENTORY", "INVOICE_CENTER", "COMPLIANCE_CENTER"];

  const isLaundry = String(company?.industry || "").toLowerCase().includes("laundry");

  const cards = activeList.map((code: string) => {
    const meta = MODULE_META[code] || {
      code,
      defaultName: code.replace(/_/g, " "),
      desc: "Open this workspace to manage related operations and settings.",
      icon: LayoutGrid,
      accentBg: "bg-slate-50 border-slate-200",
      accentText: "text-slate-700",
      tag: "Module",
    };

    let desc = meta.desc;
    if (isLaundry) {
      if (code === "INVENTORY") {
        desc = "Manage garment intake, wash cycles, plant stock, and branch transfers.";
      } else if (code === "INVOICE_CENTER") {
        desc = "Handle counter POS orders, customer bills, receipts, and print templates.";
      } else if (code === "COMPLIANCE_CENTER") {
        desc = "Track unclaimed aging, quality inspections, damage logs, and facility audits.";
      }
    }

    return {
      ...meta,
      desc,
      displayName: businessProfile.moduleLabels[code] || meta.defaultName,
    };
  });

  const gridColsClass =
    cards.length === 5
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      : cards.length === 4
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-[#EEF2F9] via-[#F6F8FC] to-[#E9EFF8] flex flex-col font-sans text-slate-800 overflow-x-hidden">
      {/* Subtle Ambient Glass Background Orbs */}
      <div className="pointer-events-none fixed -top-24 -left-24 h-96 w-96 rounded-full bg-indigo-200/35 blur-3xl" />
      <div className="pointer-events-none fixed bottom-0 right-0 h-96 w-96 rounded-full bg-sky-200/35 blur-3xl" />

      {/* Clean Full-Width Glassmorphic Topbar */}
      <header className="sticky top-0 z-30 h-16 w-full border-b border-white/80 bg-white/75 backdrop-blur-xl px-6 sm:px-10 lg:px-14 shadow-2xs">
        <div className="w-full h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-[#0A1E40] text-white font-bold text-xs flex items-center justify-center shadow-sm shrink-0">
              {companyInitials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {companyName}
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-semibold">
                  {businessProfile.shortName}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                Welcome back, <span className="font-semibold text-slate-700">{userName}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                notifyInfo("Select any module card below to enter its workspace.")
              }
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white/90 hover:bg-slate-50 flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer transition-colors"
              title="Workspace Help"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <div
              className="h-9 w-9 rounded-full bg-[#0A1E40] text-white font-bold text-xs flex items-center justify-center shadow-xs"
              title={userName}
            >
              {userInitials}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white/90 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Width Main Content */}
      <main className="relative z-10 flex-1 w-full px-6 sm:px-10 lg:px-14 py-7 flex flex-col justify-between gap-7">
        {/* Clean Header Card */}
        <section className="rounded-2xl bg-white/75 backdrop-blur-2xl border border-white/90 shadow-[0_8px_30px_rgb(15,23,42,0.04)] ring-1 ring-slate-900/5 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              <Building2 className="h-3.5 w-3.5" />
              <span>Enterprise Hub</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1E40]">
              Select a Workspace
            </h2>
            <p className="text-sm text-slate-500 max-w-xl">
              Choose a module below to open its dashboard and operations tailored for{" "}
              <span className="font-semibold text-slate-700">{businessProfile.name}</span>.
            </p>
          </div>

          {activeBranch?.branch_name && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-700 self-start sm:self-auto shrink-0">
              <MapPin className="h-3.5 w-3.5 text-indigo-600" />
              <span>{activeBranch.branch_name}</span>
            </div>
          )}
        </section>

        {/* Symmetrical Full-Width Module Grid */}
        <section className={`grid ${gridColsClass} gap-5 w-full`}>
          {cards.map((mod) => {
            const Icon = mod.icon;
            const isSwitching = switching === mod.code;

            return (
              <button
                key={mod.code}
                type="button"
                disabled={isSwitching}
                onClick={() => handleModuleClick(mod.code)}
                className="group relative text-left rounded-2xl bg-white/75 backdrop-blur-2xl border border-white/90 p-6 shadow-[0_8px_30px_rgb(15,23,42,0.04)] ring-1 ring-slate-900/5 hover:bg-white/95 hover:shadow-[0_20px_40px_rgb(79,70,229,0.10)] hover:ring-indigo-300/70 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between min-h-[235px] cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div
                      className={`h-11 w-11 rounded-xl border flex items-center justify-center ${mod.accentBg} ${mod.accentText} group-hover:scale-105 transition-transform`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      {mod.tag}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 tracking-tight mb-1.5 group-hover:text-indigo-700 transition-colors">
                    {mod.displayName}
                  </h3>

                  <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                    {mod.desc}
                  </p>
                </div>

                <div className="pt-5 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#0A1E40] group-hover:text-indigo-600">
                  <span>Open Workspace</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </div>

                {isSwitching && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl bg-white/85 backdrop-blur-xs">
                    <div className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600 mb-2" />
                    <span className="text-xs font-semibold text-slate-700">
                      Opening {mod.displayName}...
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </section>

        {/* Clean Footer */}
        <footer className="pt-4 border-t border-slate-200/70 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <span>
            © {new Date().getFullYear()} {companyName}. All rights reserved.
          </span>
          <span className="flex items-center gap-2">
            <span>
              Engineered by <span className="font-semibold text-slate-800">PIXANDCO</span>
            </span>
            <span className="text-slate-300">•</span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/70">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Secure Session
            </span>
          </span>
        </footer>
      </main>
    </div>
  );
};

export default ModuleSelectionPage;
