import type { InvoicePrintFormatField } from "../../../types/invoice-center";

export type CanvasBlockType =
  | "rich_text"
  | "data_table"
  | "key_value_grid"
  | "image_logo"
  | "signature_box"
  | "shape_divider"
  | "qr_code";

export interface CanvasBlockStyle {
  font_size_pt: number;
  font_family: string;
  font_weight: "normal" | "semibold" | "bold";
  text_align: "left" | "center" | "right" | "justify";
  color: string;
  background_color: string;
  border_width_px: number;
  border_color: string;
  border_radius_px: number;
  padding_mm: number;
  line_height: number;
  opacity: number;
}

export interface CanvasTableColumn {
  field: string;
  label: string;
  width_percent: number;
  align: "left" | "center" | "right";
}

export interface CanvasBlock {
  id: string;
  type: CanvasBlockType;
  label: string;
  x_mm: number;
  y_mm: number;
  width_mm: number;
  height_mm: number;
  z_index: number;
  content: string;
  columns?: CanvasTableColumn[];
  style: CanvasBlockStyle;
}

export interface CanvasPage {
  page_number: number;
  blocks: CanvasBlock[];
}

export interface CanvasSchema {
  page_width_mm: number;
  page_height_mm: number;
  orientation: "portrait" | "landscape";
  paper_size: string;
  snap_grid_mm: number;
  color_mode: "brand" | "monochrome";
  margins_mm: { top: number; bottom: number; left: number; right: number };
  pages: CanvasPage[];
}

export const PAPER_DIMENSIONS_MM: Record<string, { width: number; height: number }> = {
  A4: { width: 210, height: 297 },
  A5: { width: 148, height: 210 },
  Letter: { width: 215.9, height: 279.4 },
  "Thermal 80mm": { width: 80, height: 200 },
  Custom: { width: 210, height: 297 },
};

export const MERGE_VARIABLE_GROUPS = [
  {
    group: "Company",
    items: [
      { label: "Company Name", token: "{{company.name}}" },
      { label: "Branch Name", token: "{{company.branch}}" },
      { label: "Company Phone", token: "{{company.phone}}" },
      { label: "Company Email", token: "{{company.email}}" },
      { label: "Tax / Reg No", token: "{{company.tax_id}}" },
    ],
  },
  {
    group: "Customer / Client",
    items: [
      { label: "Customer Name", token: "{{customer.name}}" },
      { label: "Customer Code", token: "{{customer.code}}" },
      { label: "Billing Address", token: "{{customer.address}}" },
      { label: "Customer Phone", token: "{{customer.phone}}" },
    ],
  },
  {
    group: "Document",
    items: [
      { label: "Document Number", token: "{{doc.number}}" },
      { label: "Document Date", token: "{{doc.date}}" },
      { label: "Due Date", token: "{{doc.due_date}}" },
      { label: "Status", token: "{{doc.status}}" },
      { label: "Reference No", token: "{{doc.reference}}" },
    ],
  },
  {
    group: "Totals",
    items: [
      { label: "Subtotal", token: "{{totals.subtotal}}" },
      { label: "Discount", token: "{{totals.discount}}" },
      { label: "Tax Amount", token: "{{totals.tax}}" },
      { label: "Grand Total", token: "{{totals.grand_total}}" },
      { label: "Paid Amount", token: "{{totals.paid}}" },
      { label: "Balance Due", token: "{{totals.balance}}" },
    ],
  },
];

export const DEFAULT_SAMPLE_MERGE_DATA: Record<string, string> = {
  "company.name": "Apex Enterprise Solutions Ltd",
  "company.branch": "Main Headquarters",
  "company.phone": "+94 11 240 0100",
  "company.email": "billing@apexenterprise.com",
  "company.tax_id": "VAT-11489201-7000",
  "customer.name": "CityCare Pharmacy & Distributors",
  "customer.code": "CUST-0042",
  "customer.address": "48 Galle Road, Colombo 03",
  "customer.phone": "+94 77 450 2211",
  "doc.number": "INV-2026-0148",
  "doc.date": "30 Nov 2026",
  "doc.due_date": "30 Dec 2026",
  "doc.status": "Approved & Posted",
  "doc.reference": "PO-9921",
  "totals.subtotal": "LKR 145,000.00",
  "totals.discount": "LKR 2,500.00",
  "totals.tax": "LKR 11,400.00",
  "totals.grand_total": "LKR 153,900.00",
  "totals.paid": "LKR 50,000.00",
  "totals.balance": "LKR 103,900.00",
};

export interface MergedLineRow {
  line_no: string;
  product_code: string;
  product_name: string;
  quantity: string;
  unit_price: string;
  discount_amount: string;
  tax_amount: string;
  line_total: string;
}

const fmtMoney = (val: any) => {
  const num = Number(val || 0);
  return Number.isNaN(num)
    ? "0.00"
    : num.toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
};

const fmtDate = (val?: string | null) => {
  if (!val) return "—";
  const d = new Date(val);
  return Number.isNaN(d.getTime())
    ? String(val)
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

/**
 * Builds merge variables and line-item rows from a real created invoice/document + company/branch.
 */
export function buildDocumentMergeContext(
  doc: any | null,
  company?: Record<string, any> | null,
  branch?: Record<string, any> | null
): { mergeData: Record<string, string>; lineItems: MergedLineRow[] } {
  const mergeData: Record<string, string> = {
    "company.name":
      company?.company_name || company?.legal_name || "Your Company",
    "company.branch": branch?.branch_name || "Main Branch",
    "company.phone": company?.company_phone || company?.phone || "—",
    "company.email": company?.company_email || company?.email || "—",
    "company.tax_id":
      company?.tax_number || company?.registration_number || "—",

    "customer.name": doc?.customer?.customer_name || "No Invoice Selected",
    "customer.code": doc?.customer?.customer_code || "—",
    "customer.address": doc?.customer?.billing_address || "—",
    "customer.phone": doc?.customer?.primary_contact_number || "—",

    "doc.number": doc?.invoice_number || doc?.order_number || doc?.receipt_number || "—",
    "doc.date": fmtDate(doc?.invoice_date || doc?.order_date || doc?.receipt_date),
    "doc.due_date": fmtDate(doc?.due_date),
    "doc.status": doc?.payment_status
      ? `${String(doc.approval_status || "").toUpperCase()} / ${String(doc.payment_status).toUpperCase()}`
      : String(doc?.status || "—"),
    "doc.reference": doc?.customer_reference_number || doc?.reference_number || "—",

    "totals.subtotal": `LKR ${fmtMoney(doc?.subtotal_amount)}`,
    "totals.discount": `LKR ${fmtMoney(doc?.discount_amount)}`,
    "totals.tax": `LKR ${fmtMoney(doc?.tax_amount)}`,
    "totals.grand_total": `LKR ${fmtMoney(doc?.total_amount ?? doc?.received_amount)}`,
    "totals.paid": `LKR ${fmtMoney(doc?.paid_amount)}`,
    "totals.balance": `LKR ${fmtMoney(doc?.balance_amount)}`,
  };

  const rawLines =
    doc?.lines || doc?.sales_invoice_lines || doc?.order_lines || doc?.items || [];

  const lineItems: MergedLineRow[] = rawLines.map((line: any, idx: number) => ({
    line_no: String(idx + 1),
    product_code: line?.product?.product_code || line?.product_code || "—",
    product_name:
      line?.product?.product_name || line?.product_name || line?.description || "Item",
    quantity: String(line?.quantity ?? 0),
    unit_price: fmtMoney(line?.unit_price),
    discount_amount: fmtMoney(line?.discount_amount),
    tax_amount: fmtMoney(line?.tax_amount),
    line_total: fmtMoney(line?.line_total),
  }));

  return { mergeData, lineItems };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Safely interpolates {{domain.variable}} tokens with HTML-escaped values.
 */
export function mergeTemplateVariables(
  html: string,
  data: Record<string, string> = DEFAULT_SAMPLE_MERGE_DATA
): string {
  const safeHtml = typeof html === "string" ? html : "";
  return safeHtml.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (match, key) => {
    if (key in data) {
      return escapeHtml(String(data[key] ?? ""));
    }
    return match;
  });
}

export function getPageDimensions(paperSize: string, orientation: "portrait" | "landscape") {
  const base = PAPER_DIMENSIONS_MM[paperSize] || PAPER_DIMENSIONS_MM.A4;
  if (orientation === "landscape") {
    return { width: base.height, height: base.width };
  }
  return { width: base.width, height: base.height };
}

export function createDefaultCanvasSchema(
  documentType = "sales_invoice",
  paperSize = "A4",
  orientation: "portrait" | "landscape" = "portrait",
  primaryColor = "#4F46E5",
  fontFamily = "Inter",
  fields?: InvoicePrintFormatField[]
): CanvasSchema {
  const dims = getPageDimensions(paperSize, orientation);
  const titleMap: Record<string, string> = {
    sales_invoice: "TAX INVOICE",
    sales_order: "SALES ORDER",
    proforma_invoice: "PROFORMA INVOICE",
    credit_note: "CREDIT NOTE",
    debit_note: "DEBIT NOTE",
    customer_receipt: "PAYMENT RECEIPT",
    grn: "GOODS RECEIVED NOTE",
    purchase_return: "PURCHASE RETURN",
    sales_return: "SALES RETURN",
    stock_transfer: "STOCK TRANSFER",
    stock_adjustment: "STOCK ADJUSTMENT",
  };
  const docTitle = titleMap[documentType] || "DOCUMENT";

  const columns: CanvasTableColumn[] = (fields && fields.length > 0
    ? fields.filter((f) => f.is_visible).slice(0, 7)
    : [
        { field_key: "line_no", field_label: "#", column_width: 50, alignment: "center" as const },
        { field_key: "product_name", field_label: "Description", column_width: 220, alignment: "left" as const },
        { field_key: "quantity", field_label: "Qty", column_width: 70, alignment: "right" as const },
        { field_key: "unit_price", field_label: "Unit Price", column_width: 100, alignment: "right" as const },
        { field_key: "line_total", field_label: "Total", column_width: 110, alignment: "right" as const },
      ]
  ).map((f, idx, arr) => ({
    field: f.field_key,
    label: f.field_label,
    width_percent: Math.round(100 / Math.max(arr.length, 1)),
    align: f.alignment || (idx === 0 ? "center" : "left"),
  }));

  const isCompact = paperSize === "Thermal 80mm";
  const contentWidth = Math.max(dims.width - 24, 60);

  return {
    page_width_mm: dims.width,
    page_height_mm: dims.height,
    orientation,
    paper_size: paperSize,
    snap_grid_mm: 5,
    color_mode: "brand",
    margins_mm: { top: 12, bottom: 12, left: 12, right: 12 },
    pages: [
      {
        page_number: 1,
        blocks: [
          {
            id: "blk-logo",
            type: "image_logo",
            label: "Company Logo",
            x_mm: 12,
            y_mm: 12,
            width_mm: isCompact ? 24 : 30,
            height_mm: isCompact ? 16 : 22,
            z_index: 2,
            content: "COMPANY LOGO",
            style: {
              font_size_pt: 9,
              font_family: fontFamily,
              font_weight: "bold",
              text_align: "center",
              color: "#ffffff",
              background_color: primaryColor,
              border_width_px: 0,
              border_color: primaryColor,
              border_radius_px: 8,
              padding_mm: 2,
              line_height: 1.2,
              opacity: 1,
            },
          },
          {
            id: "blk-company-info",
            type: "rich_text",
            label: "Company Header",
            x_mm: isCompact ? 12 : 46,
            y_mm: isCompact ? 30 : 12,
            width_mm: isCompact ? contentWidth : 88,
            height_mm: 24,
            z_index: 2,
            content: `<div style="font-size:13pt;font-weight:700;color:#0f172a;">{{company.name}}</div><div style="font-size:8.5pt;color:#475569;">{{company.branch}} • {{company.phone}}</div><div style="font-size:8.5pt;color:#475569;">{{company.email}} • Reg: {{company.tax_id}}</div>`,
            style: {
              font_size_pt: 9.5,
              font_family: fontFamily,
              font_weight: "normal",
              text_align: "left",
              color: "#0f172a",
              background_color: "transparent",
              border_width_px: 0,
              border_color: "#cbd5e1",
              border_radius_px: 0,
              padding_mm: 1,
              line_height: 1.35,
              opacity: 1,
            },
          },
          {
            id: "blk-doc-title",
            type: "rich_text",
            label: "Document Title",
            x_mm: isCompact ? 12 : dims.width - 74,
            y_mm: isCompact ? 56 : 12,
            width_mm: isCompact ? contentWidth : 62,
            height_mm: 24,
            z_index: 3,
            content: `<div style="font-size:15pt;font-weight:800;color:${primaryColor};letter-spacing:0.04em;">${docTitle}</div><div style="font-size:9pt;font-weight:600;color:#1e293b;"># {{doc.number}}</div><div style="font-size:8pt;color:#64748b;">Date: {{doc.date}}</div>`,
            style: {
              font_size_pt: 9.5,
              font_family: fontFamily,
              font_weight: "normal",
              text_align: isCompact ? "left" : "right",
              color: "#0f172a",
              background_color: "transparent",
              border_width_px: 0,
              border_color: "#cbd5e1",
              border_radius_px: 0,
              padding_mm: 1,
              line_height: 1.35,
              opacity: 1,
            },
          },
          {
            id: "blk-divider-top",
            type: "shape_divider",
            label: "Header Divider",
            x_mm: 12,
            y_mm: isCompact ? 82 : 40,
            width_mm: contentWidth,
            height_mm: 2,
            z_index: 1,
            content: "",
            style: {
              font_size_pt: 10,
              font_family: fontFamily,
              font_weight: "normal",
              text_align: "left",
              color: primaryColor,
              background_color: primaryColor,
              border_width_px: 0,
              border_color: primaryColor,
              border_radius_px: 2,
              padding_mm: 0,
              line_height: 1,
              opacity: 1,
            },
          },
          {
            id: "blk-bill-to",
            type: "rich_text",
            label: "Bill To Details",
            x_mm: 12,
            y_mm: isCompact ? 87 : 46,
            width_mm: isCompact ? contentWidth : 102,
            height_mm: 28,
            z_index: 2,
            content: `<div style="font-size:8pt;font-weight:700;text-transform:uppercase;color:${primaryColor};margin-bottom:2px;">Bill To</div><div style="font-size:10pt;font-weight:700;color:#0f172a;">{{customer.name}} ({{customer.code}})</div><div style="font-size:8.5pt;color:#475569;">{{customer.address}}</div><div style="font-size:8.5pt;color:#475569;">Tel: {{customer.phone}}</div>`,
            style: {
              font_size_pt: 9,
              font_family: fontFamily,
              font_weight: "normal",
              text_align: "left",
              color: "#0f172a",
              background_color: "#f8fafc",
              border_width_px: 1,
              border_color: "#e2e8f0",
              border_radius_px: 6,
              padding_mm: 3,
              line_height: 1.4,
              opacity: 1,
            },
          },
          {
            id: "blk-meta-box",
            type: "key_value_grid",
            label: "Document Metadata",
            x_mm: isCompact ? 12 : dims.width - 88,
            y_mm: isCompact ? 118 : 46,
            width_mm: isCompact ? contentWidth : 76,
            height_mm: 28,
            z_index: 2,
            content: `Due Date|{{doc.due_date}}\nReference|{{doc.reference}}\nStatus|{{doc.status}}`,
            style: {
              font_size_pt: 8.5,
              font_family: fontFamily,
              font_weight: "normal",
              text_align: "left",
              color: "#0f172a",
              background_color: "#f8fafc",
              border_width_px: 1,
              border_color: "#e2e8f0",
              border_radius_px: 6,
              padding_mm: 3,
              line_height: 1.45,
              opacity: 1,
            },
          },
          {
            id: "blk-items-table",
            type: "data_table",
            label: "Line Items Table",
            x_mm: 12,
            y_mm: isCompact ? 150 : 80,
            width_mm: contentWidth,
            height_mm: 92,
            z_index: 2,
            content: "line_items",
            columns,
            style: {
              font_size_pt: 8.5,
              font_family: fontFamily,
              font_weight: "normal",
              text_align: "left",
              color: "#0f172a",
              background_color: "#ffffff",
              border_width_px: 1,
              border_color: "#cbd5e1",
              border_radius_px: 6,
              padding_mm: 2,
              line_height: 1.35,
              opacity: 1,
            },
          },
          {
            id: "blk-totals",
            type: "rich_text",
            label: "Totals Summary",
            x_mm: isCompact ? 12 : dims.width - 88,
            y_mm: isCompact ? 245 : 178,
            width_mm: isCompact ? contentWidth : 76,
            height_mm: 34,
            z_index: 2,
            content: `<div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>{{totals.subtotal}}</span></div><div style="display:flex;justify-content:space-between;"><span>Discount</span><span>{{totals.discount}}</span></div><div style="display:flex;justify-content:space-between;"><span>Tax</span><span>{{totals.tax}}</span></div><div style="border-top:1px solid #cbd5e1;margin-top:4px;padding-top:4px;display:flex;justify-content:space-between;font-weight:800;font-size:10.5pt;color:${primaryColor};"><span>Grand Total</span><span>{{totals.grand_total}}</span></div>`,
            style: {
              font_size_pt: 9,
              font_family: fontFamily,
              font_weight: "normal",
              text_align: "left",
              color: "#0f172a",
              background_color: "#f8fafc",
              border_width_px: 1,
              border_color: "#e2e8f0",
              border_radius_px: 6,
              padding_mm: 3,
              line_height: 1.45,
              opacity: 1,
            },
          },
          {
            id: "blk-terms",
            type: "rich_text",
            label: "Terms & Notes",
            x_mm: 12,
            y_mm: isCompact ? 282 : 178,
            width_mm: isCompact ? contentWidth : 102,
            height_mm: 34,
            z_index: 2,
            content: `<div style="font-size:8.5pt;font-weight:700;color:#0f172a;margin-bottom:3px;">Terms &amp; Conditions</div><div style="font-size:8pt;color:#475569;">1. Payment is due within 30 days of invoice date.<br/>2. Goods once sold will not be taken back without prior approval.<br/>3. Thank you for your business!</div>`,
            style: {
              font_size_pt: 8.5,
              font_family: fontFamily,
              font_weight: "normal",
              text_align: "left",
              color: "#334155",
              background_color: "transparent",
              border_width_px: 0,
              border_color: "#e2e8f0",
              border_radius_px: 0,
              padding_mm: 1,
              line_height: 1.4,
              opacity: 1,
            },
          },
          {
            id: "blk-qr",
            type: "qr_code",
            label: "Verification QR",
            x_mm: 12,
            y_mm: Math.min(dims.height - 40, 224),
            width_mm: 24,
            height_mm: 24,
            z_index: 2,
            content: "{{doc.number}}",
            style: {
              font_size_pt: 7.5,
              font_family: fontFamily,
              font_weight: "normal",
              text_align: "center",
              color: "#475569",
              background_color: "#ffffff",
              border_width_px: 1,
              border_color: "#cbd5e1",
              border_radius_px: 4,
              padding_mm: 1,
              line_height: 1.2,
              opacity: 1,
            },
          },
          {
            id: "blk-signature",
            type: "signature_box",
            label: "Authorized Signature",
            x_mm: isCompact ? 12 : dims.width - 74,
            y_mm: Math.min(dims.height - 40, 224),
            width_mm: 62,
            height_mm: 24,
            z_index: 2,
            content: "Authorized Signatory",
            style: {
              font_size_pt: 8.5,
              font_family: fontFamily,
              font_weight: "semibold",
              text_align: "center",
              color: "#334155",
              background_color: "transparent",
              border_width_px: 0,
              border_color: "#94a3b8",
              border_radius_px: 0,
              padding_mm: 2,
              line_height: 1.3,
              opacity: 1,
            },
          },
        ],
      },
    ],
  };
}
