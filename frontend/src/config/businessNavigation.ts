export type BusinessTypeId =
  | "laundry"
  | "manufacturing"
  | "retail_ecommerce"
  | "wholesale_distribution"
  | "service_consulting"
  | "construction_engineering"
  | "healthcare_hospitality";

export interface BusinessTypeProfile {
  id: BusinessTypeId;
  name: string;
  shortName: string;
  description: string;
  recommendedModules: string[];
  moduleLabels: Record<string, string>;
  sidebarGroupOverrides: Record<string, string>;
  sidebarItemOverrides: Record<string, string>;
}

export const BUSINESS_TYPE_PROFILES: Record<BusinessTypeId, BusinessTypeProfile> = {
  laundry: {
    id: "laundry",
    name: "Laundry & Dry-Cleaning",
    shortName: "Laundry",
    description:
      "Single-store or hub-and-spoke laundry & dry-cleaning with garment tagging, plant station tracking, QC, assembly & rack pickup.",
    recommendedModules: [
      "CONTROL_CENTER",
      "INVOICE_CENTER",
      "INVENTORY",
      "FINANCE",
      "COMPLIANCE_CENTER",
    ],
    moduleLabels: {
      CONTROL_CENTER: "Control Center",
      INVENTORY: "Plant & Logistics",
      INVOICE_CENTER: "Counter & POS",
      COMPLIANCE_CENTER: "Quality & Aging",
      FINANCE: "Finance",
    },
    sidebarGroupOverrides: {
      "Product Master": "Services & Supplies",
      Warehouses: "Branches, Stations & Racks",
      "Stock Movement": "Branch Manifests & Tags",
      "Sales Orders": "Laundry Orders",
      "Sales Invoices": "Bills & Receipts",
    },
    sidebarItemOverrides: {
      Products: "Services & Supplies",
      Batches: "Garment Tags",
      "Product Batches": "Garment Tags",
      Warehouses: "Racks & Plant Locations",
      "Stock Transfers": "Branch Manifests",
      "Stock Ledger": "Tag Movement Log",
      "Sales Orders": "Laundry Orders",
      "Sales Invoices": "Bills & Invoices",
      "Customer Receipts": "Payments & Advances",
      "Batch Hold": "QC Hold & Rework",
      "Batch Recall": "Damage & Lost Claims",
    },
  },
  manufacturing: {
    id: "manufacturing",
    name: "Manufacturing & Production",
    shortName: "Manufacturing",
    description:
      "Managing raw materials, assembly lines, machine schedules, bill of materials (BOM), and quality checks.",
    recommendedModules: [
      "CONTROL_CENTER",
      "INVENTORY",
      "COMPLIANCE_CENTER",
      "FINANCE",
      "INVOICE_CENTER",
    ],
    moduleLabels: {
      CONTROL_CENTER: "Plant Hub",
      INVENTORY: "Materials & Production",
      INVOICE_CENTER: "Dispatch & Orders",
      COMPLIANCE_CENTER: "Quality & QA",
      FINANCE: "Costing & Finance",
    },
    sidebarGroupOverrides: {
      "Product Master": "Materials & BOM",
      Warehouses: "Factory Stores & Lines",
      "Goods Receiving": "Raw Material Intake",
      "Stock Movement": "Shop Floor Transfers",
      Customers: "Distributors & Buyers",
      "Sales Orders": "Production Orders",
      "Sales Invoices": "Factory Dispatch Invoices",
      "Batch & Quarantine": "QC Hold & Quarantine",
      "CAPA & Deviations": "Line Deviations & CAPA",
    },
    sidebarItemOverrides: {
      Products: "Raw Materials & Finished Goods",
      "Product Batches": "Production Lots & Batches",
      "Warehouses & Locations": "Stores & Assembly Bays",
      "GRN / Goods Receipt": "Raw Material Receipt",
      "Stock Transfers": "Shop Floor Issue",
      "Stock Adjustments": "Scrap & Yield Adjustments",
      "Batch Report": "Production Lot Traceability",
      "Chart of Accounts": "Manufacturing Ledger",
    },
  },
  retail_ecommerce: {
    id: "retail_ecommerce",
    name: "Retail & E-Commerce",
    shortName: "Retail & E-Commerce",
    description:
      "Syncing physical store sales with online orders, loyalty tracking, and preventing stockouts across channels.",
    recommendedModules: ["CONTROL_CENTER", "INVENTORY", "INVOICE_CENTER", "FINANCE"],
    moduleLabels: {
      CONTROL_CENTER: "Store Hub",
      INVENTORY: "Catalog & Store Stock",
      INVOICE_CENTER: "POS & Online Orders",
      COMPLIANCE_CENTER: "Store Audits",
      FINANCE: "Retail Accounts",
    },
    sidebarGroupOverrides: {
      "Product Master": "Merchandise Catalog",
      Warehouses: "Stores & Fulfillment",
      "Goods Receiving": "Vendor Deliveries",
      "Stock Movement": "Store Replenishment",
      Customers: "Shoppers & Loyalty",
      "Sales Orders": "Omnichannel Orders",
      "Sales Invoices": "POS & Web Receipts",
    },
    sidebarItemOverrides: {
      Products: "SKU & Product Catalog",
      "Product Batches": "Shelf Lots & Expiry",
      "Warehouses & Locations": "Stores & Stockrooms",
      "GRN / Goods Receipt": "Receive Store Stock",
      Customers: "Customers & Loyalty",
      "Sales Orders": "Online & Store Orders",
      "Sales Invoices": "Sales Receipts & Bills",
      "Customer Receipts": "POS & Gateway Settlements",
    },
  },
  wholesale_distribution: {
    id: "wholesale_distribution",
    name: "Wholesale & Distribution",
    shortName: "Wholesale & Distribution",
    description:
      "Moving bulk goods quickly, managing vendor contracts, warehouse management (WMS), and delivery routes.",
    recommendedModules: [
      "CONTROL_CENTER",
      "INVENTORY",
      "INVOICE_CENTER",
      "FINANCE",
      "COMPLIANCE_CENTER",
    ],
    moduleLabels: {
      CONTROL_CENTER: "Distribution Hub",
      INVENTORY: "WMS & Bulk Stock",
      INVOICE_CENTER: "Wholesale & Billing",
      COMPLIANCE_CENTER: "Trade Compliance",
      FINANCE: "Trade Finance",
    },
    sidebarGroupOverrides: {
      "Product Master": "Bulk SKU Catalog",
      Warehouses: "Distribution Centers",
      "Goods Receiving": "Container & Bulk Intake",
      "Stock Movement": "Route & Hub Transfers",
      Customers: "Retailers & Dealers",
      "Sales Orders": "Bulk Dispatch Orders",
      "Sales Invoices": "Wholesale Invoices",
    },
    sidebarItemOverrides: {
      Products: "Wholesale SKUs",
      "Product Batches": "Pallet & Lot Tracking",
      "Warehouses & Locations": "Hubs & Bin Locations",
      "GRN / Goods Receipt": "Inbound Freight (GRN)",
      "Stock Transfers": "Inter-Hub Transfers",
      Customers: "Dealers & Retailers",
      "Sales Orders": "Wholesale Orders",
      "Sales Invoices": "Tax & Trade Invoices",
    },
  },
  service_consulting: {
    id: "service_consulting",
    name: "Service & Consulting",
    shortName: "Service & Consulting",
    description:
      "Billing clients for staff hours, tracking project budgets, resource allocation, and milestone billing.",
    recommendedModules: ["CONTROL_CENTER", "INVOICE_CENTER", "FINANCE", "INVENTORY"],
    moduleLabels: {
      CONTROL_CENTER: "Practice Hub",
      INVENTORY: "Services & Resources",
      INVOICE_CENTER: "Client & Milestone Billing",
      COMPLIANCE_CENTER: "SLA & Governance",
      FINANCE: "Project Accounting",
    },
    sidebarGroupOverrides: {
      "Product Master": "Service Catalog & Rates",
      Warehouses: "Practice Offices",
      "Goods Receiving": "Vendor & Contractor Bills",
      Customers: "Clients & Retainers",
      "Sales Orders": "Project Engagements",
      "Sales Invoices": "Milestone & Time Invoices",
    },
    sidebarItemOverrides: {
      Products: "Consulting Services & Packages",
      "Product Batches": "Service Contracts & Phases",
      "Warehouses & Locations": "Offices & Delivery Teams",
      Customers: "Clients & Accounts",
      "Sales Orders": "Project Scopes & SOWs",
      "Sales Invoices": "Milestone & Retainer Invoices",
      "Customer Receipts": "Client Payments",
      "Chart of Accounts": "Project Chart of Accounts",
    },
  },
  construction_engineering: {
    id: "construction_engineering",
    name: "Construction & Engineering",
    shortName: "Construction & Engineering",
    description:
      "Handling multi-year budgets, subcontractor agreements, heavy equipment rentals, job costing, and progress billing.",
    recommendedModules: [
      "CONTROL_CENTER",
      "INVENTORY",
      "INVOICE_CENTER",
      "FINANCE",
      "COMPLIANCE_CENTER",
    ],
    moduleLabels: {
      CONTROL_CENTER: "Project Control",
      INVENTORY: "Materials & Equipment",
      INVOICE_CENTER: "Contracts & Progress Billing",
      COMPLIANCE_CENTER: "Site Safety & Permits",
      FINANCE: "Job Costing & Finance",
    },
    sidebarGroupOverrides: {
      "Product Master": "Materials & Heavy Plant",
      Warehouses: "Job Sites & Yards",
      "Goods Receiving": "Site Material Deliveries",
      "Stock Movement": "Site-to-Site Transfers",
      Customers: "Project Owners & Clients",
      "Sales Orders": "Subcontracts & Work Orders",
      "Sales Invoices": "Progress Billing & Valuations",
    },
    sidebarItemOverrides: {
      Products: "Construction Materials & Plant",
      "Product Batches": "Equipment & Material Lots",
      "Warehouses & Locations": "Job Sites & Yards",
      "GRN / Goods Receipt": "Site Delivery Notes",
      "Stock Transfers": "Site Equipment Transfers",
      Customers: "Project Clients",
      "Sales Orders": "Contracts & BOQ",
      "Sales Invoices": "Progress Certificates & Bills",
    },
  },
  healthcare_hospitality: {
    id: "healthcare_hospitality",
    name: "Healthcare & Hospitality",
    shortName: "Healthcare & Hospitality",
    description:
      "Strict regulatory compliance, patient or guest scheduling, asset maintenance, and perishable supply tracking.",
    recommendedModules: [
      "CONTROL_CENTER",
      "INVENTORY",
      "INVOICE_CENTER",
      "COMPLIANCE_CENTER",
      "FINANCE",
    ],
    moduleLabels: {
      CONTROL_CENTER: "Facility Hub",
      INVENTORY: "Supplies & Perishables",
      INVOICE_CENTER: "Patient & Guest Billing",
      COMPLIANCE_CENTER: "Regulatory & Safety",
      FINANCE: "Facility Finance",
    },
    sidebarGroupOverrides: {
      "Product Master": "Medical & Perishable Supplies",
      Warehouses: "Pharmacies, Wards & Kitchens",
      "Goods Receiving": "Specialized Procurement",
      "Stock Movement": "Ward & Department Issue",
      Customers: "Patients & Corporate Guests",
      "Sales Orders": "Care & Service Orders",
      "Sales Invoices": "Patient & Guest Bills",
      "Batch & Quarantine": "Perishable Quarantine",
    },
    sidebarItemOverrides: {
      Products: "Medical & Perishable Items",
      "Product Batches": "Lot & Expiry Tracking",
      "Warehouses & Locations": "Wards, Stores & Cold Rooms",
      "GRN / Goods Receipt": "Supply Intake (GRN)",
      Customers: "Patients & Guests",
      "Sales Invoices": "Hospital & Guest Invoices",
      "Expiry Report": "Perishable Expiry Alerts",
    },
  },
};

export const BUSINESS_TYPE_LIST: BusinessTypeProfile[] = Object.values(BUSINESS_TYPE_PROFILES);

/**
 * Resolves a company's industry string or explicit business type ID into a BusinessTypeProfile.
 */
export function resolveBusinessProfile(industryOrId?: string | null): BusinessTypeProfile {
  if (!industryOrId) return BUSINESS_TYPE_PROFILES.wholesale_distribution;
  const normalized = industryOrId.trim().toLowerCase();

  if (normalized in BUSINESS_TYPE_PROFILES) {
    return BUSINESS_TYPE_PROFILES[normalized as BusinessTypeId];
  }
  if (normalized.includes("laundry") || normalized.includes("dry_clean") || normalized.includes("dry clean") || normalized.includes("wash")) {
    return BUSINESS_TYPE_PROFILES.laundry;
  }
  if (normalized.includes("manufactur") || normalized.includes("production") || normalized.includes("bom")) {
    return BUSINESS_TYPE_PROFILES.manufacturing;
  }
  if (normalized.includes("retail") || normalized.includes("commerce") || normalized.includes("pos")) {
    return BUSINESS_TYPE_PROFILES.retail_ecommerce;
  }
  if (normalized.includes("wholesale") || normalized.includes("distribut") || normalized.includes("pharma")) {
    return BUSINESS_TYPE_PROFILES.wholesale_distribution;
  }
  if (normalized.includes("service") || normalized.includes("consult")) {
    return BUSINESS_TYPE_PROFILES.service_consulting;
  }
  if (normalized.includes("construct") || normalized.includes("engineer")) {
    return BUSINESS_TYPE_PROFILES.construction_engineering;
  }
  if (normalized.includes("health") || normalized.includes("hospital") || normalized.includes("clinic")) {
    return BUSINESS_TYPE_PROFILES.healthcare_hospitality;
  }
  return BUSINESS_TYPE_PROFILES.wholesale_distribution;
}

/**
 * Humanizes a sidebar group or item label according to the company's business profile.
 */
export function humanizeSidebarLabel(
  originalLabel: string,
  profile: BusinessTypeProfile,
  kind: "group" | "item" = "item"
): string {
  if (kind === "group" && profile.sidebarGroupOverrides[originalLabel]) {
    return profile.sidebarGroupOverrides[originalLabel];
  }
  if (kind === "item" && profile.sidebarItemOverrides[originalLabel]) {
    return profile.sidebarItemOverrides[originalLabel];
  }
  return originalLabel;
}
