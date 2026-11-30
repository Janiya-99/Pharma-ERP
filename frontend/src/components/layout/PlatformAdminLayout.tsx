import React, { useState, Suspense } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { usePlatformAuth } from "../../auth/PlatformAuthContext";
import LoadingScreen from "../common/LoadingScreen";
import RouteProgressBar from "../common/RouteProgressBar";
import { confirmAction, notifyInfo } from "../../utils/alerts";
import {
  LayoutDashboard,
  Building2,
  Shield,
  Settings,
  Package,
  ChevronRight,
  LogOut,
  ClipboardList,
  Receipt,
  ShieldAlert,
  FileDown,
  LifeBuoy,
  Briefcase,
} from "lucide-react";

type MenuItem = {
  name: string;
  path?: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: {
    name: string;
    path: string;
  }[];
};

interface MenuSection {
  section: string;
  items: MenuItem[];
}

const PlatformAdminLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { user, logoutUser } = usePlatformAuth();
  const navigate = useNavigate();
  const [openAccordion, setOpenAccordion] = useState<string | null>("Client Businesses");

  const sections: MenuSection[] = [
    {
      section: "Workspace",
      items: [
        { name: "Overview", path: "/platform-admin/dashboard", icon: LayoutDashboard },
      ],
    },
    {
      section: "Clients & Business",
      items: [
        {
          name: "Client Businesses",
          icon: Building2,
          children: [
            { name: "All Companies", path: "/platform-admin/companies" },
            { name: "Onboard New Company", path: "/platform-admin/companies/create" },
            { name: "Company Databases", path: "/platform-admin/company-databases" },
            { name: "Suspended Accounts", path: "/platform-admin/companies?status=suspended" },
          ],
        },
        {
          name: "Plans & Licenses",
          icon: ClipboardList,
          children: [
            { name: "Pricing Plans", path: "/platform-admin/subscriptions/plans" },
            { name: "Active Licenses", path: "/platform-admin/subscriptions/licenses" },
          ],
        },
        {
          name: "Billing & Payments",
          icon: Receipt,
          children: [
            { name: "Invoices", path: "/platform-admin/billing/invoices" },
            { name: "Payments Received", path: "/platform-admin/billing/payments" },
            { name: "Overdue Balances", path: "/platform-admin/billing/outstanding" },
          ],
        },
      ],
    },
    {
      section: "Product & Team",
      items: [
        {
          name: "Modules & Releases",
          icon: Package,
          children: [
            { name: "Business Modules", path: "/platform-admin/modules" },
            { name: "Feature Catalog", path: "/platform-admin/features" },
            { name: "Release Versions", path: "/platform-admin/versions" },
            { name: "Feature Flags", path: "/platform-admin/feature-flags" },
          ],
        },
        {
          name: "Admin Team & Access",
          icon: ShieldAlert,
          children: [
            { name: "Admin Users", path: "/platform-admin/users" },
            { name: "Roles & Access", path: "/platform-admin/roles" },
            { name: "Permissions", path: "/platform-admin/permissions" },
          ],
        },
      ],
    },
    {
      section: "Support & Operations",
      items: [
        {
          name: "Help Desk",
          icon: LifeBuoy,
          children: [
            { name: "Support Tickets", path: "/platform-admin/support/tickets" },
          ],
        },
        {
          name: "Guides & Manuals",
          icon: FileDown,
          children: [
            { name: "All Manuals", path: "/platform-admin/documentation" },
            { name: "System Audit Report", path: "/platform-admin/system-fixes-audit" },
          ],
        },
        {
          name: "Platform Settings",
          icon: Settings,
          children: [
            { name: "Owner Profile", path: "/platform-admin/settings/company-profile" },
            { name: "Brand & Theme", path: "/platform-admin/settings/branding" },
            { name: "Email (SMTP)", path: "/platform-admin/settings/email" },
            { name: "Payment Gateways", path: "/platform-admin/settings/payment-gateway" },
            { name: "Backups", path: "/platform-admin/settings/backups" },
          ],
        },
        {
          name: "Security & Activity",
          icon: Shield,
          children: [
            { name: "Blocked IPs", path: "/platform-admin/blocked-ips" },
            { name: "Sign-in Activity", path: "/platform-admin/login-logs" },
            { name: "Audit Trail", path: "/platform-admin/audit-logs" },
          ],
        },
      ],
    },
  ];

  const handleLogout = async () => {
    const confirmed = await confirmAction({
      title: "Sign out of Admin Portal?",
      text: "You will need to sign in again to manage client businesses and licenses.",
      confirmText: "Yes, Sign Out",
      cancelText: "Stay Signed In",
      variant: "warning",
      theme: "dark",
    });
    if (!confirmed) return;
    logoutUser();
    notifyInfo("Signed out of Platform Admin");
    navigate("/platform-admin/login");
  };

  const toggleAccordion = (name: string) => {
    setOpenAccordion((prev) => (prev === name ? null : name));
  };

  return (
    <div className="flex h-screen bg-slate-950 font-sans text-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-68 bg-slate-950 border-r border-slate-800/80 flex flex-col justify-between shrink-0">
        <div className="flex flex-col overflow-y-auto flex-1">
          {/* Brand Header */}
          <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800/80 bg-slate-950">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
              <Briefcase className="h-4.5 w-4.5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="block font-bold text-sm text-white tracking-tight truncate">
                Pharma ERP Cloud
              </span>
              <span className="block text-[11px] font-medium text-slate-400 truncate">
                Business Admin Portal
              </span>
            </div>
          </div>

          {/* Grouped Navigation (Law of Proximity & Miller's Law) */}
          <nav className="p-3.5 space-y-5">
            {sections.map((group) => (
              <div key={group.section} className="space-y-1">
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {group.section}
                </p>
                {group.items.map((item) => {
                  const hasChildren = item.children && item.children.length > 0;
                  const isAccordionOpen = openAccordion === item.name;

                  if (!hasChildren) {
                    return (
                      <NavLink
                        key={item.name}
                        to={item.path || "#"}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3.5 min-h-[44px] rounded-xl text-sm font-medium transition-all ${
                            isActive
                              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                              : "text-slate-300 hover:bg-slate-900 hover:text-white"
                          }`
                        }
                      >
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span>{item.name}</span>
                      </NavLink>
                    );
                  }

                  return (
                    <div key={item.name} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => toggleAccordion(item.name)}
                        className="w-full flex items-center justify-between px-3.5 min-h-[44px] rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <item.icon className="h-4 w-4 shrink-0 text-slate-400" />
                          <span>{item.name}</span>
                        </div>
                        <ChevronRight
                          className={`h-4 w-4 transition-transform text-slate-500 ${
                            isAccordionOpen ? "rotate-90 text-indigo-400" : ""
                          }`}
                        />
                      </button>

                      {isAccordionOpen && (
                        <div className="ml-4 pl-3 border-l border-slate-800 py-1 space-y-1">
                          {item.children?.map((child) => (
                            <NavLink
                              key={child.name}
                              to={child.path}
                              end
                              className={({ isActive }) =>
                                `flex items-center px-3 min-h-[38px] rounded-lg text-xs font-medium transition-all ${
                                  isActive
                                    ? "text-indigo-300 bg-indigo-500/10 font-semibold"
                                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                                }`
                              }
                            >
                              {child.name}
                            </NavLink>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* User Profile Footer */}
        <div className="p-3.5 border-t border-slate-800/80 bg-slate-950 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-full bg-indigo-600/90 border border-indigo-400/30 flex items-center justify-center text-white font-bold text-sm shrink-0">
              {user?.username?.charAt(0).toUpperCase() || "A"}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {user?.username || "Admin"}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {user?.email || "admin@platform.com"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-slate-900 rounded-xl transition-all cursor-pointer"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-col flex-grow min-w-0 overflow-hidden bg-slate-900">
        {/* Topbar */}
        <header className="h-16 border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md px-6 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-base font-semibold text-white tracking-tight">
              Business & Tenant Management
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <NavLink
              to="/platform-admin/companies/create"
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all shadow-sm"
            >
              <span>+ Onboard Company</span>
            </NavLink>
            <NavLink
              to="/platform-admin/documentation"
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 rounded-xl text-xs font-medium transition-all"
              title="View Guides & Manuals"
            >
              <FileDown className="h-3.5 w-3.5 text-indigo-400" />
              <span>Guides</span>
            </NavLink>
          </div>
        </header>

        {/* Outlet Main Pane */}
        <RouteProgressBar />
        <main className="flex-grow overflow-y-auto bg-slate-900 p-6 flex flex-col justify-between">
          <div className="flex-grow max-w-[1440px] w-full mx-auto">
            <Suspense fallback={<LoadingScreen mode="page" badge="ADMIN PORTAL" />}>
              {children || <Outlet />}
            </Suspense>
          </div>
          <footer className="mt-10 pt-4 border-t border-slate-800/70 text-xs text-slate-500 flex justify-between items-center max-w-[1440px] w-full mx-auto">
            <span>© {new Date().getFullYear()} Pharma ERP Cloud. All rights reserved.</span>
            <span>
              Built by <span className="font-semibold text-indigo-400">PIXANDCO</span>
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
};

export default PlatformAdminLayout;
