import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { resolveBusinessProfile } from "../../config/businessNavigation";
import { confirmAction, notifyInfo } from "../../utils/alerts";
import {
  Building2,
  ChevronRight,
  HelpCircle,
  Landmark,
  LayoutGrid,
  LogOut,
  MapPin,
  Package,
  Receipt,
  ShieldCheck,
} from "lucide-react";

const ControlCenterIllustration = () => (
  <div className="w-24 h-24 shrink-0 pointer-events-none opacity-90 group-hover:scale-105 transition-transform duration-300">
    <svg viewBox="0 0 160 160" fill="none" className="w-full h-full drop-shadow-sm">
      <rect x="25" y="20" width="115" height="95" rx="14" fill="#EEF2FF" stroke="#E0E7FF" strokeWidth="1.5" />
      <circle cx="38" cy="32" r="3" fill="#C7D2FE" />
      <circle cx="48" cy="32" r="3" fill="#C7D2FE" />
      <circle cx="58" cy="32" r="3" fill="#C7D2FE" />
      <rect x="36" y="75" width="14" height="28" rx="4" fill="#818CF8" />
      <rect x="58" y="55" width="14" height="48" rx="4" fill="#6366F1" />
      <rect x="80" y="42" width="14" height="61" rx="4" fill="#4F46E5" />
      <rect x="102" y="60" width="14" height="43" rx="4" fill="#A5B4FC" />
      <rect x="55" y="65" width="85" height="55" rx="12" fill="white" fillOpacity="0.94" stroke="#E0E7FF" strokeWidth="1.5" />
      <path d="M68 95 L84 83 L100 89 L122 75" stroke="#4F46E5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="122" cy="75" r="4" fill="#4F46E5" />
    </svg>
  </div>
);

const FinanceIllustration = () => (
  <div className="w-24 h-24 shrink-0 pointer-events-none opacity-90 group-hover:scale-105 transition-transform duration-300">
    <svg viewBox="0 0 160 160" fill="none" className="w-full h-full drop-shadow-sm">
      <rect x="30" y="25" width="105" height="85" rx="14" fill="#F0FDF4" stroke="#DCFCE7" strokeWidth="1.5" />
      <circle cx="42" cy="36" r="3" fill="#BBF7D0" />
      <circle cx="52" cy="36" r="3" fill="#BBF7D0" />
      <path d="M42 85 Q 65 80, 80 65 T 120 40" stroke="#10B981" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <polygon points="120,40 112,40 120,48" fill="#10B981" />
      <g transform="translate(42, 60)">
        <ellipse cx="20" cy="48" rx="16" ry="6" fill="#059669" />
        <path d="M4 48 v6 c0 3.3 7.2 6 16 6 s16 -2.7 16 -6 v-6" fill="#10B981" />
        <ellipse cx="20" cy="42" rx="16" ry="6" fill="#34D399" />
        <ellipse cx="20" cy="36" rx="16" ry="6" fill="#6EE7B7" />
      </g>
      <g transform="translate(68, 48)">
        <ellipse cx="20" cy="56" rx="15" ry="5.5" fill="#047857" />
        <path d="M5 56 v6 c0 3 6.7 5.5 15 5.5 s15 -2.5 15 -5.5 v-6" fill="#059669" />
        <ellipse cx="20" cy="50" rx="15" ry="5.5" fill="#10B981" />
        <ellipse cx="20" cy="44" rx="15" ry="5.5" fill="#34D399" />
      </g>
    </svg>
  </div>
);

const InventoryIllustration = () => (
  <div className="w-24 h-24 shrink-0 pointer-events-none opacity-90 group-hover:scale-105 transition-transform duration-300">
    <svg viewBox="0 0 160 160" fill="none" className="w-full h-full drop-shadow-sm">
      <rect x="25" y="25" width="110" height="95" rx="14" fill="#F0F9FF" stroke="#E0F2FE" strokeWidth="1.5" />
      <path d="M45 35 L45 110 M115 35 L115 110" stroke="#0284C7" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M42 55 L118 55 M42 85 L118 85 M42 110 L118 110" stroke="#0369A1" strokeWidth="3" strokeLinecap="round" />
      <rect x="52" y="38" width="22" height="17" rx="3" fill="#BAE6FD" stroke="#38BDF8" strokeWidth="1.5" />
      <rect x="78" y="38" width="26" height="17" rx="3" fill="#38BDF8" />
      <rect x="50" y="66" width="30" height="19" rx="3" fill="#D97706" />
      <rect x="84" y="66" width="28" height="19" rx="3" fill="#B45309" />
      <rect x="50" y="91" width="30" height="19" rx="3" fill="#B45309" />
      <rect x="84" y="91" width="28" height="19" rx="3" fill="#D97706" />
    </svg>
  </div>
);

const InvoiceCenterIllustration = () => (
  <div className="w-24 h-24 shrink-0 pointer-events-none opacity-90 group-hover:scale-105 transition-transform duration-300">
    <svg viewBox="0 0 160 160" fill="none" className="w-full h-full drop-shadow-sm">
      <rect x="35" y="25" width="95" height="95" rx="14" fill="#FFFBEB" stroke="#FEF3C7" strokeWidth="1.5" />
      <g transform="translate(48, 30)">
        <path d="M10 5 L55 5 L65 15 L65 78 L55 75 L45 78 L35 75 L25 78 L15 75 L5 78 L5 10 C5 7.2 7.2 5 10 5 Z" fill="white" stroke="#FDE68A" strokeWidth="1.5" />
        <polygon points="55,5 65,15 55,15" fill="#FDE68A" />
        <rect x="14" y="16" width="22" height="4" rx="2" fill="#F59E0B" />
        <rect x="14" y="26" width="36" height="3" rx="1.5" fill="#E5E7EB" />
        <rect x="14" y="34" width="30" height="3" rx="1.5" fill="#E5E7EB" />
        <rect x="14" y="42" width="36" height="3" rx="1.5" fill="#E5E7EB" />
        <text x="14" y="62" fill="#D97706" fontSize="13" fontWeight="bold" fontFamily="sans-serif">$</text>
        <rect x="26" y="54" width="24" height="7" rx="2" fill="#FCD34D" />
      </g>
    </svg>
  </div>
);

const ComplianceCenterIllustration = () => (
  <div className="w-24 h-24 shrink-0 pointer-events-none opacity-90 group-hover:scale-105 transition-transform duration-300">
    <svg viewBox="0 0 160 160" fill="none" className="w-full h-full drop-shadow-sm">
      <rect x="30" y="25" width="100" height="95" rx="14" fill="#FAF5FF" stroke="#F3E8FF" strokeWidth="1.5" />
      <rect x="42" y="40" width="46" height="60" rx="8" fill="white" stroke="#E9D5FF" strokeWidth="1.5" />
      <rect x="50" y="50" width="30" height="4" rx="2" fill="#C084FC" />
      <rect x="50" y="60" width="24" height="3" rx="1.5" fill="#E9D5FF" />
      <rect x="50" y="68" width="28" height="3" rx="1.5" fill="#E9D5FF" />
      <path d="M98 46 L122 54 V72 C122 86 110 96 98 102 C86 96 74 86 74 72 V54 L98 46 Z" fill="#A855F7" />
      <path d="M90 73 L96 79 L107 66" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

interface ModuleCardMeta {
  code: string;
  defaultName: string;
  desc: string;
  icon: React.ElementType;
  badgeBg: string;
  badgeText: string;
  ctaBg: string;
  ctaText: string;
  ringHover: string;
  illustration: React.ReactNode;
}

const MODULE_META: Record<string, ModuleCardMeta> = {
  CONTROL_CENTER: {
    code: "CONTROL_CENTER",
    defaultName: "Control Center",
    desc: "Centralized command for enterprise configuration, branches, roles, and audit logs.",
    icon: LayoutGrid,
    badgeBg: "bg-indigo-50",
    badgeText: "text-indigo-600",
    ctaBg: "bg-indigo-50/90 group-hover:bg-indigo-100/90",
    ctaText: "text-indigo-700",
    ringHover: "hover:ring-indigo-300/70",
    illustration: <ControlCenterIllustration />,
  },
  FINANCE: {
    code: "FINANCE",
    defaultName: "Finance",
    desc: "Access general ledgers, reconcile bank accounts, and generate financial reports.",
    icon: Landmark,
    badgeBg: "bg-emerald-50",
    badgeText: "text-emerald-600",
    ctaBg: "bg-emerald-50/90 group-hover:bg-emerald-100/90",
    ctaText: "text-emerald-700",
    ringHover: "hover:ring-emerald-300/70",
    illustration: <FinanceIllustration />,
  },
  INVENTORY: {
    code: "INVENTORY",
    defaultName: "Inventory",
    desc: "Track stock levels, manage multi-warehouse logistics, and automate replenishment.",
    icon: Package,
    badgeBg: "bg-sky-50",
    badgeText: "text-sky-600",
    ctaBg: "bg-sky-50/90 group-hover:bg-sky-100/90",
    ctaText: "text-sky-700",
    ringHover: "hover:ring-sky-300/70",
    illustration: <InventoryIllustration />,
  },
  INVOICE_CENTER: {
    code: "INVOICE_CENTER",
    defaultName: "Invoice Center",
    desc: "Process sales orders, tax invoices, customer receipts, and custom print templates.",
    icon: Receipt,
    badgeBg: "bg-amber-50",
    badgeText: "text-amber-600",
    ctaBg: "bg-amber-50/90 group-hover:bg-amber-100/90",
    ctaText: "text-amber-700",
    ringHover: "hover:ring-amber-300/70",
    illustration: <InvoiceCenterIllustration />,
  },
  COMPLIANCE_CENTER: {
    code: "COMPLIANCE_CENTER",
    defaultName: "Compliance Center",
    desc: "Monitor quality holds, recalls, CAPA workflows, and regulatory compliance audits.",
    icon: ShieldCheck,
    badgeBg: "bg-purple-50",
    badgeText: "text-purple-600",
    ctaBg: "bg-purple-50/90 group-hover:bg-purple-100/90",
    ctaText: "text-purple-700",
    ringHover: "hover:ring-purple-300/70",
    illustration: <ComplianceCenterIllustration />,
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
      badgeBg: "bg-slate-50",
      badgeText: "text-slate-700",
      ctaBg: "bg-slate-100 group-hover:bg-slate-200",
      ctaText: "text-slate-700",
      ringHover: "hover:ring-slate-300",
      illustration: <ControlCenterIllustration />,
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
              onClick={() => notifyInfo("Select any module card below to enter its workspace.")}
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

        {/* Symmetrical Full-Width Module Grid with 3D Illustrations */}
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
                className={`group relative text-left rounded-[26px] bg-white/80 backdrop-blur-2xl border border-white/90 p-6 shadow-[0_8px_30px_rgb(15,23,42,0.04)] ring-1 ring-slate-900/5 hover:bg-white hover:shadow-[0_20px_40px_rgb(15,23,42,0.08)] hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between min-h-[290px] cursor-pointer ${mod.ringHover}`}
              >
                <div>
                  {/* Top Row: Small Icon Tile + 3D Vector Illustration */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div
                      className={`h-11 w-11 rounded-2xl border border-slate-100/80 flex items-center justify-center ${mod.badgeBg} ${mod.badgeText} shadow-2xs group-hover:scale-105 transition-transform`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    {mod.illustration}
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 tracking-tight mb-1.5">
                    {mod.displayName}
                  </h3>

                  <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                    {mod.desc}
                  </p>
                </div>

                {/* Colored Launch Workspace Pill */}
                <div className="mt-6">
                  <div
                    className={`w-full ${mod.ctaBg} ${mod.ctaText} font-bold text-xs py-2 pl-4 pr-2 rounded-full flex items-center justify-between transition-colors shadow-2xs`}
                  >
                    <span>Launch Workspace</span>
                    <div className="h-7 w-7 rounded-full bg-white flex items-center justify-center shadow-xs group-hover:translate-x-0.5 transition-transform">
                      <ChevronRight className="h-4 w-4 stroke-[2.5]" />
                    </div>
                  </div>
                </div>

                {isSwitching && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-[26px] bg-white/85 backdrop-blur-xs">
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
