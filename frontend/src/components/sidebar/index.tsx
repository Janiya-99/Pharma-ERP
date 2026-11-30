/* eslint-disable */
import React from "react";
import { HiX } from "react-icons/hi";
import Links from "./components/Links";
import routes from "routes";
import { MdLocalPharmacy, MdLocalLaundryService, MdStorefront } from "react-icons/md";
import { useAuth } from "auth/AuthContext";
import { getIndustryBranding, normalizeIndustry } from "config/industryNavigation";

const Sidebar = ({
  open,
  onClose,
}: {
  open: boolean;
  onClose: React.MouseEventHandler<HTMLSpanElement>;
}) => {
  const { user, company, activeBranch } = useAuth();
  const industry = company?.industry || user?.industry;
  const industryKey = normalizeIndustry(industry);
  const branding = getIndustryBranding(industry);

  return (
    <div
      className={`sm:none duration-175 linear sidebar-premium fixed !z-50 flex min-h-full w-[260px] flex-col pb-10 transition-all   md:!z-50 lg:!z-50 xl:!z-0 ${
        open ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      {/* Close button (mobile) */}
      <span
        className="absolute right-4 top-4 block cursor-pointer text-gray-400 hover:text-gray-600 xl:hidden"
        onClick={onClose}
      >
        <HiX size={20} />
      </span>

      {/* Logo */}
      <div className="flex items-center gap-3 px-6 pb-4 pt-8">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 shadow-md shadow-brand-500/30">
          {industryKey === "laundry" ? (
            <MdLocalLaundryService className="h-5 w-5 text-white" />
          ) : industryKey === "retail" ? (
            <MdStorefront className="h-5 w-5 text-white" />
          ) : (
            <MdLocalPharmacy className="h-5 w-5 text-white" />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold leading-tight text-navy-700 ">
            {company?.company_name || branding.brandTitle}
          </p>
          <p className="truncate text-[10px] font-medium uppercase tracking-widest text-gray-400">
            {branding.brandSubtitle}
          </p>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-6 mb-4 h-px bg-gray-100 " />

      {/* Nav Links */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <Links routes={routes} />
      </div>

      {/* Bottom User Info */}
      <div className="mx-4 mt-4 rounded-xl bg-gray-50 p-3 ">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500 ">
          Signed in as
        </p>
        <p className="truncate text-sm font-bold text-navy-700 ">
          {user?.name || "ERP User"}
        </p>
        <p className="truncate text-[11px] text-gray-400">
          {activeBranch?.branch_name || "Head Office"}
        </p>
      </div>
    </div>
  );
};

export default Sidebar;
