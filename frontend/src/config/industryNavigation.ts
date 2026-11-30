export type IndustryKey =
  | "laundry"
  | "pharmacy"
  | "manufacturing"
  | "retail"
  | "service"
  | "construction"
  | "healthcare";

export function normalizeIndustry(raw?: string | null): IndustryKey {
  const s = (raw || "").toLowerCase().trim();
  if (s.includes("laundry") || s.includes("dry_clean") || s.includes("dry clean") || s.includes("wash")) {
    return "laundry";
  }
  if (s.includes("manufactur") || s.includes("production")) return "manufacturing";
  if (s.includes("retail") || s.includes("commerce")) return "retail";
  if (s.includes("service") || s.includes("consult")) return "service";
  if (s.includes("construct") || s.includes("engineer")) return "construction";
  if (s.includes("health") || s.includes("hospital")) return "healthcare";
  return "pharmacy";
}

export interface IndustryBranding {
  brandTitle: string;
  brandSubtitle: string;
  posTitle: string;
  posSubtitle: string;
}

const BRANDING_MAP: Record<IndustryKey, IndustryBranding> = {
  laundry: {
    brandTitle: "LaundryFlow",
    brandSubtitle: "Laundry & Dry-Clean ERP",
    posTitle: "Counter POS",
    posSubtitle: "Garment Intake, Tagging & Express Billing",
  },
  pharmacy: {
    brandTitle: "PharmaDist",
    brandSubtitle: "Pharmacy Distribution ERP",
    posTitle: "Pharmacy POS",
    posSubtitle: "Dispensing, Batch Lookup & Counter Billing",
  },
  manufacturing: {
    brandTitle: "PlantCore",
    brandSubtitle: "Manufacturing ERP",
    posTitle: "Dispatch POS",
    posSubtitle: "Factory Direct Orders & Lot Billing",
  },
  retail: {
    brandTitle: "RetailFlow",
    brandSubtitle: "Retail & Commerce ERP",
    posTitle: "Retail POS",
    posSubtitle: "Fast Checkout, Barcode Scan & Receipts",
  },
  service: {
    brandTitle: "ServiceHub",
    brandSubtitle: "Services & Billing ERP",
    posTitle: "Service POS",
    posSubtitle: "Service Booking & Client Settlement",
  },
  construction: {
    brandTitle: "BuildCore",
    brandSubtitle: "Engineering & Supply ERP",
    posTitle: "Supply POS",
    posSubtitle: "Material Dispatch & Contractor Billing",
  },
  healthcare: {
    brandTitle: "CareFlow",
    brandSubtitle: "Healthcare & Hospitality ERP",
    posTitle: "Frontdesk POS",
    posSubtitle: "Patient / Guest Services & Settlement",
  },
};

export function getIndustryBranding(rawIndustry?: string | null): IndustryBranding {
  return BRANDING_MAP[normalizeIndustry(rawIndustry)];
}

const LABEL_OVERRIDES: Partial<Record<IndustryKey, Record<string, string>>> = {
  laundry: {
    "Invoice Center": "Counter & POS",
    "Inventory": "Plant & Logistics",
    "Compliance Center": "Quality & Aging",
    "Dashboard": "Operations Hub",
    "Products": "Services & Supplies",
    "Batches": "Garment Tags",
    "Warehouses": "Branches & Plant",
    "Stock Transfers": "Branch Manifests",
    "Stock Ledger": "Tag Movement Log",
    "Stock Adjustments": "Supply Adjustments",
    "Sales Orders": "Laundry Orders",
    "Sales Invoices": "Bills & Invoices",
    "Customer Receipts": "Payments & Advances",
    "Batch Hold": "QC Hold & Rework",
    "Batch Recall": "Damage & Lost Claims",
  },
  retail: {
    "Invoice Center": "POS & Billing",
    "Inventory": "Store & Stock",
    "Products": "Catalog & SKUs",
    "Sales Orders": "Customer Orders",
  },
  manufacturing: {
    "Inventory": "Plant & Materials",
    "Batches": "Production Lots",
    "Warehouses": "Plants & Stores",
  },
  service: {
    "Invoice Center": "Client Billing & POS",
    "Inventory": "Service Catalog",
    "Products": "Services",
  },
};

const HIDDEN_PATHS_BY_INDUSTRY: Partial<Record<IndustryKey, string[]>> = {
  laundry: [
    "inventory/dosage-forms",
    "inventory/generic-names",
    "inventory/manufacturers",
    "inventory/grn",
    "inventory/stock/opening-stock",
    "inventory/returns/purchase-returns",
    "inventory/returns/sales-returns",
    "inventory/reports/expiry-report",
    "inventory/settings/product-setup",
    "invoice-center/proforma-invoices",
    "compliance/regulatory",
    "compliance/expiry-disposal",
    "compliance/capa",
    "compliance/deviations",
  ],
  retail: [
    "compliance/regulatory",
    "laundry/plant-scanner",
    "laundry/manifests",
    "laundry/assembly",
    "laundry/aging",
  ],
  pharmacy: [
    "laundry/plant-scanner",
    "laundry/manifests",
    "laundry/assembly",
    "laundry/aging",
  ],
  manufacturing: [
    "compliance/regulatory",
    "laundry/plant-scanner",
    "laundry/manifests",
    "laundry/assembly",
    "laundry/aging",
  ],
  service: [
    "compliance/regulatory",
    "laundry/plant-scanner",
    "laundry/manifests",
    "laundry/assembly",
    "laundry/aging",
  ],
};

export function humanizeLabel(rawIndustry: string | null | undefined, originalName: string): string {
  const key = normalizeIndustry(rawIndustry);
  return LABEL_OVERRIDES[key]?.[originalName] || originalName;
}

export function isRouteVisibleForIndustry(rawIndustry: string | null | undefined, path: string): boolean {
  const key = normalizeIndustry(rawIndustry);
  const hidden = HIDDEN_PATHS_BY_INDUSTRY[key] || [];
  return !hidden.some((h) => path.includes(h));
}

