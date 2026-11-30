import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CalendarClock,
  ClipboardList,
  Edit,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  MoreHorizontal,
  Package,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Truck,
  Warehouse,
} from "lucide-react";

import { inventoryApi } from "@/api/inventoryApi";
import { normalizeIndustry } from "@/config/industryNavigation";
import { useAuth } from "@/auth/AuthContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageTitleCard } from "@/components/common/PageTitleCard";
import { InlineAiFormPrompt } from "@/components/common/InlineAiFormPrompt";
import { TablePagination } from "@/components/common/TablePagination";
import { exportToCsv, exportToPdf } from "@/utils/reportExportUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import InventoryDashboard from "./dashboard/InventoryDashboard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { confirmAction } from "../../utils/alerts";

type ApiRecord = Record<string, any>;
type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";
type DrawerMode = "create" | "edit" | "view";
type FieldType = "text" | "number" | "date" | "email" | "textarea" | "select" | "switch";

type Option = {
  label: string;
  value: string;
};

type FieldConfig = {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  options?: Option[];
  placeholder?: string;
  colSpan?: boolean;
};

type TableColumn = {
  header: string;
  render: (row: ApiRecord) => React.ReactNode;
  exportValue?: (row: ApiRecord) => string | number;
};

type SetupConfig = {
  key: string;
  label: string;
  singular: string;
  uniqueField?: string;
  list: (params: ApiRecord) => Promise<any>;
  get: (id: string | number) => Promise<any>;
  create: (payload: ApiRecord) => Promise<any>;
  update: (id: string | number, payload: ApiRecord) => Promise<any>;
  deactivate: (id: string | number) => Promise<any>;
  columns: TableColumn[];
  fields: FieldConfig[];
  defaults: ApiRecord;
  buildPayload: (form: ApiRecord, context: InventoryContextValue) => ApiRecord;
};

type UniqueFormConfig = {
  uniqueField?: string;
  fields: FieldConfig[];
};

type InventoryContextValue = {
  companyId?: number;
  branchId?: number;
};

const toneClasses: Record<StatusTone, string> = {
  success: "border-green-100 bg-green-50 text-green-700",
  warning: "border-amber-100 bg-amber-50 text-amber-700",
  danger: "border-red-100 bg-red-50 text-red-700",
  info: "border-indigo-100 bg-indigo-50 text-indigo-700",
  neutral: "border-slate-200 bg-slate-50 text-slate-700",
};

const statusTone = (status: unknown): StatusTone => {
  const value = String(status || "").toLowerCase();
  if (["active", "posted", "approved", "available", "good"].some((word) => value.includes(word))) return "success";
  if (["draft", "pending", "low", "soon", "hold", "blocked", "submitted"].some((word) => value.includes(word))) return "warning";
  if (["inactive", "expired", "rejected", "deleted", "out"].some((word) => value.includes(word))) return "danger";
  if (["transfer", "grn", "open"].some((word) => value.includes(word))) return "info";
  return "neutral";
};

const normalizeStatus = (value: unknown) => String(value || "active").toLowerCase();
const normalizeDate = (value: unknown) => (value ? String(value).slice(0, 10) : "");
const toNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};
const toNullableNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};
const compact = (payload: ApiRecord) =>
  Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== "" && value !== undefined));

const getId = (row?: ApiRecord) => row?.id ?? row?.ID;
const getNested = (row: ApiRecord, path: string) =>
  path.split(".").reduce<any>((current, key) => (current == null ? undefined : current[key]), row);
const valueOf = (row: ApiRecord, paths: string[], fallback = "—") => {
  for (const path of paths) {
    const value = getNested(row, path);
    if (value !== undefined && value !== null && value !== "") return String(value);
  }
  return fallback;
};
const nameOf = (row?: ApiRecord) =>
  row ? valueOf(row, ["name", "product_name", "warehouse_name", "supplier_name", "category_name", "unit_name", "dosage_form_name", "generic_name", "manufacturer_name", "batch_number", "grn_number", "opening_stock_number", "transfer_number", "adjustment_number", "purchase_return_number", "sales_return_number"], "Record") : "Record";
const makeOptions = (rows: ApiRecord[], labelPaths: string[], valuePath = "id") =>
  rows
    .map((row) => ({ label: valueOf(row, labelPaths), value: String(getNested(row, valuePath) ?? "") }))
    .filter((option) => option.value);

const unwrapBody = (response: any) => response?.data ?? response;
const unwrapData = (response: any) => {
  const body = unwrapBody(response);
  return body?.data?.data ?? body?.data ?? body;
};
const unwrapList = (response: any): ApiRecord[] => {
  const data = unwrapData(response);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

const getErrorMessage = (error: any) => {
  const status = error?.response?.status;
  if (status === 403) return "You do not have permission to perform this action.";
  if (status === 404) return "Record not found.";
  if (status >= 500) return "Something went wrong. Please try again.";
  return error?.response?.data?.message || error?.message || "Something went wrong. Please try again.";
};

const normalizeComparable = (value: unknown) => String(value ?? "").trim().toLowerCase();

const fieldLabel = (fields: FieldConfig[], name: string) =>
  fields.find((field) => field.name === name)?.label || name.replaceAll("_", " ");

const duplicateFieldError = (field: string, fields: FieldConfig[]) => {
  const label = fieldLabel(fields, field);
  return `${label} already exists. Use a different ${label.toLowerCase()}.`;
};

const backendResponseMessages = (error: any) => {
  const body = error?.response?.data;
  const messages: string[] = [];
  const collect = (value: any) => {
    if (!value) return;
    if (typeof value === "string") {
      messages.push(value);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(collect);
      return;
    }
    if (typeof value === "object") {
      Object.values(value).forEach(collect);
    }
  };
  collect(body?.errors);
  collect(body?.error);
  collect(body?.message);
  collect(error?.message);
  return messages.length ? messages : [getErrorMessage(error)];
};

const backendValidationErrors = (error: any, config: UniqueFormConfig) => {
  const messages = backendResponseMessages(error);
  const combined = normalizeComparable(messages.join(" "));
  const errors: Record<string, string> = {};

  for (const field of config.fields) {
    const fieldKey = normalizeComparable(field.name);
    const labelKey = normalizeComparable(field.label);
    const normalizedField = fieldKey.replaceAll("_", " ");
    const matchingMessage = messages.find((message) => {
      const normalizedMessage = normalizeComparable(message);
      return normalizedMessage.includes(fieldKey) || normalizedMessage.includes(labelKey) || normalizedMessage.includes(normalizedField);
    });
    if (matchingMessage) errors[field.name] = matchingMessage;
  }

  const firstCodeField = config.fields.find((field) => field.name.endsWith("_code"))?.name;
  const duplicateField = config.uniqueField || firstCodeField;
  if (duplicateField && combined.includes("exists") && !errors[duplicateField]) {
    if (combined.includes(duplicateField) || combined.includes("code exists") || combined.includes("already exists")) {
      errors[duplicateField] = duplicateFieldError(duplicateField, config.fields);
    }
  }

  return errors;
};

function StatusBadge({ status }: { status: unknown }) {
  const label = String(status || "—").replaceAll("_", " ");
  return (
    <Badge variant="outline" className={toneClasses[statusTone(label)]}>
      {label}
    </Badge>
  );
}

function useInventoryContext(): InventoryContextValue {
  const { company, activeBranch } = useAuth();
  return {
    companyId: company?.id ?? company?.company_id,
    branchId: activeBranch?.id ?? activeBranch?.branch_id,
  };
}

function useBackendList(
  loader: (params: ApiRecord) => Promise<any>,
  params: ApiRecord = {},
  enabled = true,
) {
  const [rows, setRows] = useState<ApiRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError("");
    try {
      const response = await loader(params);
      setRows(unwrapList(response));
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [enabled, loader, JSON.stringify(params)]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { rows, loading, error, refresh, setRows };
}

function useBackendRecord(
  loader: (params: ApiRecord) => Promise<any>,
  params: ApiRecord = {},
  enabled = true,
) {
  const [record, setRecord] = useState<ApiRecord>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError("");
    try {
      const response = await loader(params);
      const data = unwrapData(response);
      setRecord(Array.isArray(data) ? data[0] || {} : data || {});
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [enabled, loader, JSON.stringify(params)]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { record, loading, error, refresh };
}

function requireCompany(context: InventoryContextValue) {
  if (!context.companyId) {
    toast.error("Please select a company first.");
    return false;
  }
  return true;
}

function requireBranch(context: InventoryContextValue) {
  if (!context.branchId) {
    toast.error("Please select a branch first.");
    return false;
  }
  return true;
}

async function runBackendAction(
  action: () => Promise<any>,
  successMessage: string,
  refresh?: () => Promise<void> | void,
) {
  try {
    await action();
    toast.success(successMessage);
    await refresh?.();
    return true;
  } catch (error) {
    toast.error(getErrorMessage(error));
    return false;
  }
}

function InventoryPage({
  title,
  description,
  icon: Icon,
  actions,
  children,
}: {
  title: string;
  description: string;
  icon?: any;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { company, user } = useAuth();
  const industryKey = normalizeIndustry(company?.industry || user?.industry);
  const moduleMeta =
    industryKey === "laundry"
      ? {
          tag: "Laundry & Plant Logistics",
          quoteText:
            "End-to-end garment tagging, plant station tracking, QC gates, and rack pickup.",
          quoteAuthor: "Laundry Operations Control",
        }
      : industryKey === "retail"
      ? {
          tag: "Store & Stock Management",
          quoteText: "Real-time SKU pricing, stock transfers, and counter replenishment.",
          quoteAuthor: "Retail Operations",
        }
      : industryKey === "manufacturing"
      ? {
          tag: "Plant & Materials Management",
          quoteText: "Raw material traceability, lot tracking, and production store control.",
          quoteAuthor: "Manufacturing Operations",
        }
      : {
          tag: "Pharmaceutical Supply Chain & Inventory",
          quoteText:
            "Strict batch traceability, cold-chain temperature monitoring, and FEFO inventory rotation.",
          quoteAuthor: "Good Distribution Practices (GDP / NMRA)",
        };

  return (
    <div className="w-full text-slate-900 animate-in fade-in-50 duration-300">
      <div className="flex w-full flex-col gap-5">
        <PageTitleCard
          title={title}
          description={description}
          moduleTag={moduleMeta.tag}
          icon={Icon}
          accent="indigo"
          quote={{
            text: moduleMeta.quoteText,
            author: moduleMeta.quoteAuthor,
          }}
          actions={actions}
        />
        {children}
      </div>
    </div>
  );
}

function SearchToolbar({
  search,
  setSearch,
  children,
}: {
  search: string;
  setSearch: (value: string) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="relative min-w-0 flex-1 sm:max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search"
          className="h-9 rounded-lg border-slate-200 bg-white pl-9 tracking-normal"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function DataGrid({
  columns,
  data,
  loading,
  error,
  emptyText = "No records found.",
  defaultPageSize = 10,
}: {
  columns: TableColumn[];
  data: ApiRecord[];
  loading?: boolean;
  error?: string;
  emptyText?: string;
  defaultPageSize?: number;
}) {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  useEffect(() => {
    if (pageIndex > 0 && pageIndex * pageSize >= data.length) {
      setPageIndex(0);
    }
  }, [data.length, pageIndex, pageSize]);

  const pagedData = useMemo(() => {
    const start = pageIndex * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, pageIndex, pageSize]);

  if (loading && data.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Top animated linear progress bar */}
        <div className="h-0.5 w-full bg-slate-100 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-indigo-500 via-sky-400 to-indigo-600 animate-pulse w-full" />
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-b border-slate-100">
              {columns.map((column) => (
                <TableHead key={column.header} className="px-4 text-xs font-semibold uppercase tracking-normal text-slate-500">
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-slate-100 relative">
            {Array.from({ length: 6 }).map((_, rIdx) => (
              <TableRow key={rIdx} className="hover:bg-transparent">
                {columns.map((col, cIdx) => (
                  <TableCell key={col.header} className="px-4 py-3.5">
                    <Skeleton
                      className="h-3.5 rounded-md"
                      style={{
                        width: `${Math.max(45, ((rIdx + cIdx) * 23 + 45) % 85)}%`,
                      }}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* Centered Modern Floating Loading Badge */}
        <div className="absolute inset-0 top-10 flex flex-col items-center justify-center bg-white/70 backdrop-blur-[1px] z-10 transition-all">
          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white/95 px-5 py-3 shadow-xl ring-1 ring-slate-900/5">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600 shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-800">Loading Report Records...</span>
              <span className="text-[11px] text-slate-400">Querying stock balances & inventory ledger</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive" className="border-red-100 bg-red-50">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Unable to load data</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
      {/* Top animated linear progress bar during background loading / filter updates */}
      {loading && (
        <div className="absolute top-0 inset-x-0 h-0.5 bg-slate-100 overflow-hidden z-20">
          <div className="h-full bg-gradient-to-r from-indigo-500 via-sky-400 to-indigo-600 animate-pulse w-full" />
        </div>
      )}

      {/* Non-intrusive syncing indicator when updating data in background */}
      {loading && (
        <div className="absolute top-2.5 right-3 z-20 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 bg-white/90 backdrop-blur-md border border-indigo-100 px-2.5 py-1 rounded-full shadow-sm">
            <Loader2 className="h-3 w-3 animate-spin text-indigo-600 shrink-0" />
            Syncing...
          </span>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
            {columns.map((column) => (
              <TableHead key={column.header} className="px-4 text-xs font-semibold uppercase tracking-normal text-slate-500">
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-sm text-slate-500">
                {emptyText}
              </TableCell>
            </TableRow>
          ) : (
            pagedData.map((row, index) => (
              <TableRow key={getId(row) || index} className="hover:bg-indigo-50/30">
                {columns.map((column) => (
                  <TableCell key={column.header} className="px-4 py-3 text-sm tracking-normal text-slate-700">
                    {column.render(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {data.length > 0 && (
        <TablePagination
          pageIndex={pageIndex}
          pageSize={pageSize}
          totalItems={data.length}
          onPageChange={setPageIndex}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPageIndex(0);
          }}
        />
      )}
    </div>
  );
}

function ActionMenu({
  onView,
  onEdit,
  onDeactivate,
  onPost,
  onHold,
  onRelease,
  deactivateLabel = "Deactivate",
}: {
  onView?: () => void;
  onEdit?: () => void;
  onDeactivate?: () => void;
  onPost?: () => void;
  onHold?: () => void;
  onRelease?: () => void;
  deactivateLabel?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="More actions">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {onView ? (
          <DropdownMenuItem onClick={onView}>
            <Eye className="mr-2 h-4 w-4" />
            View
          </DropdownMenuItem>
        ) : null}
        {onEdit ? (
          <DropdownMenuItem onClick={onEdit}>
            <Edit className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>
        ) : null}
        {onPost ? <DropdownMenuItem onClick={onPost}>Post</DropdownMenuItem> : null}
        {onHold ? <DropdownMenuItem onClick={onHold}>Hold Batch</DropdownMenuItem> : null}
        {onRelease ? <DropdownMenuItem onClick={onRelease}>Release Batch</DropdownMenuItem> : null}
        {onDeactivate ? (
          <DropdownMenuItem onClick={onDeactivate} className="text-red-600 focus:text-red-600">
            <Trash2 className="mr-2 h-4 w-4" />
            {deactivateLabel}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FormField({
  field,
  value,
  error,
  disabled,
  onChange,
}: {
  field: FieldConfig;
  value: any;
  error?: string;
  disabled?: boolean;
  onChange: (name: string, value: any) => void;
}) {
  const id = `field-${field.name}`;
  return (
    <div className={`min-w-0 space-y-1.5 ${field.colSpan ? "sm:col-span-2" : ""}`}>
      <Label htmlFor={id} className="text-xs font-medium tracking-normal text-slate-600">
        {field.label}
        {field.required ? <span className="text-red-500"> *</span> : null}
      </Label>
      {field.type === "textarea" ? (
        <Textarea
          id={id}
          value={value ?? ""}
          disabled={disabled}
          placeholder={field.placeholder || field.label}
          onChange={(event) => onChange(field.name, event.target.value)}
          className="min-h-20 w-full rounded-lg border-slate-200 tracking-normal"
        />
      ) : field.type === "select" ? (
        <Select
          value={value ? String(value) : ""}
          disabled={disabled}
          onValueChange={(selected) => onChange(field.name, selected)}
        >
          <SelectTrigger id={id} className="h-9 w-full min-w-0 overflow-hidden rounded-lg border-slate-200 tracking-normal [&>span]:truncate">
            <SelectValue placeholder={field.placeholder || `Select ${field.label}`} />
          </SelectTrigger>
          <SelectContent>
            {(field.options || []).map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : field.type === "switch" ? (
        <div className="flex h-9 items-center justify-between rounded-lg border border-slate-200 px-3">
          <span className="text-sm text-slate-600">{value ? "Enabled" : "Disabled"}</span>
          <Switch checked={!!value} disabled={disabled} onCheckedChange={(checked) => onChange(field.name, checked)} />
        </div>
      ) : (
        <Input
          id={id}
          type={field.type || "text"}
          value={value ?? ""}
          disabled={disabled}
          placeholder={field.placeholder || field.label}
          onChange={(event) => onChange(field.name, field.type === "number" ? event.target.value : event.target.value)}
          className="h-9 w-full rounded-lg border-slate-200 tracking-normal"
        />
      )}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

function DrawerForm({
  open,
  onOpenChange,
  title,
  description,
  fields,
  form,
  setForm,
  errors,
  mode,
  submitting,
  onSubmit,
  primaryLabel,
  secondaryAction,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  fields: FieldConfig[];
  form: ApiRecord;
  setForm: (next: ApiRecord) => void;
  errors: Record<string, string>;
  mode: DrawerMode;
  submitting: boolean;
  onSubmit: () => void;
  primaryLabel: string;
  secondaryAction?: React.ReactNode;
}) {
  const readOnly = mode === "view";
  const [showAiPrompt, setShowAiPrompt] = useState(false);

  // Inferred form type for AI presets and mapping
  const inferredFormType = title.toLowerCase().includes("batch")
    ? "product_batch"
    : title.toLowerCase().includes("transfer")
    ? "stock_transfer"
    : title.toLowerCase().includes("adjust")
    ? "stock_adjustment"
    : title.toLowerCase().includes("warehouse") || title.toLowerCase().includes("location")
    ? "warehouse"
    : "product";

  const handleApplyAiData = (aiData: any) => {
    const updated = { ...form };
    Object.keys(aiData).forEach((key) => {
      if (key in updated || fields.some((f) => f.name === key)) {
        updated[key] = aiData[key];
      }
    });
    if (aiData.product_name && "name" in updated) updated.name = aiData.product_name;
    if (aiData.product_name && "product_name" in updated) updated.product_name = aiData.product_name;
    if (aiData.item_name && "name" in updated) updated.name = aiData.item_name;
    if (aiData.sku && "code" in updated) updated.code = aiData.sku;
    if (aiData.unit_cost && "purchase_rate" in updated) updated.purchase_rate = aiData.unit_cost;
    if (aiData.selling_price && "selling_rate" in updated) updated.selling_rate = aiData.selling_price;
    if (aiData.mrp && "mrp" in updated) updated.mrp = aiData.mrp;
    setForm(updated);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        onInteractOutside={(event) => event.preventDefault()}
        className="max-w-full overflow-hidden border-slate-200 bg-white p-0 data-[side=right]:w-full data-[side=right]:max-w-full sm:data-[side=right]:w-[min(96vw,1080px)] sm:data-[side=right]:max-w-[1080px] lg:data-[side=right]:w-[68vw] lg:data-[side=right]:max-w-[1120px] xl:data-[side=right]:w-[64vw]"
      >
        <SheetHeader className="shrink-0 select-none border-b border-slate-200 px-6 py-5 sm:px-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <SheetTitle className="text-xl font-semibold tracking-normal text-slate-950">{title}</SheetTitle>
              <SheetDescription className="max-w-2xl text-sm leading-5 tracking-normal text-slate-500">
                {description}
              </SheetDescription>
            </div>
            {!readOnly && (
              <button
                type="button"
                onClick={() => setShowAiPrompt((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold text-xs shadow-md transition-all cursor-pointer shrink-0 ${
                  showAiPrompt
                    ? "bg-purple-700 text-white shadow-purple-500/30 ring-2 ring-purple-400/50"
                    : "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-indigo-500/20 hover:shadow-indigo-500/40 hover:scale-[1.02] active:scale-[0.98]"
                }`}
                title="Toggle AI Copilot prompt to auto-fill form"
              >
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-amber-300" />
                <span>{showAiPrompt ? "AI Prompt Open" : "AI Auto-Fill"}</span>
              </button>
            )}
          </div>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          {/* Inline AI Prompt - keeps the form completely open and visible */}
          {showAiPrompt && !readOnly && (
            <InlineAiFormPrompt
              formType={inferredFormType}
              title={title}
              fields={fields.map((f) => ({ key: f.name, name: f.name, label: f.label }))}
              onApply={handleApplyAiData}
              onClose={() => setShowAiPrompt(false)}
            />
          )}

          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            {fields.map((field) => (
              <FormField
                key={field.name}
                field={field}
                value={form[field.name]}
                error={errors[field.name]}
                disabled={readOnly || submitting}
                onChange={(name, value) => setForm({ ...form, [name]: value })}
              />
            ))}
          </div>
        </div>
        <SheetFooter className="shrink-0 border-t border-slate-200 bg-white px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Close
          </Button>
          {secondaryAction}
          {readOnly ? null : (
            <Button type="button" onClick={onSubmit} disabled={submitting} className="bg-indigo-600 text-white hover:bg-indigo-700">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {primaryLabel}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function validateForm(fields: FieldConfig[], form: ApiRecord) {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.required && (form[field.name] === undefined || form[field.name] === null || form[field.name] === "")) {
      errors[field.name] = `${field.label} is required`;
    }
    if (field.type === "email" && form[field.name] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form[field.name]))) {
      errors[field.name] = "Enter a valid email address";
    }
    if (field.type === "number" && form[field.name] !== "" && Number(form[field.name]) < 0) {
      errors[field.name] = `${field.label} cannot be negative`;
    }
  }
  return errors;
}

const inventoryRefsCache: Record<string, { data: any; timestamp: number }> = {};
const reportFilterRefsCache: Record<string, { warehouses: ApiRecord[]; products: ApiRecord[]; timestamp: number }> = {};

function useReportFilterReferences() {
  const context = useInventoryContext();
  const cacheKey = `${context.companyId || ""}_${context.branchId || ""}`;

  const [refs, setRefs] = useState<{ warehouses: ApiRecord[]; products: ApiRecord[] }>(() => {
    if (cacheKey && reportFilterRefsCache[cacheKey] && Date.now() - reportFilterRefsCache[cacheKey].timestamp < 5 * 60 * 1000) {
      return {
        warehouses: reportFilterRefsCache[cacheKey].warehouses,
        products: reportFilterRefsCache[cacheKey].products,
      };
    }
    return { warehouses: [], products: [] };
  });

  const refresh = useCallback(async (force = false) => {
    if (!context.companyId) return;
    if (!force && reportFilterRefsCache[cacheKey] && Date.now() - reportFilterRefsCache[cacheKey].timestamp < 5 * 60 * 1000) {
      setRefs(reportFilterRefsCache[cacheKey]);
      return;
    }
    try {
      const params = { limit: 500, company_id: context.companyId, branch_id: context.branchId };
      const [warehouses, products] = await Promise.all([
        inventoryApi.getWarehouses(params),
        inventoryApi.getProducts(params),
      ]);
      const data = {
        warehouses: unwrapList(warehouses),
        products: unwrapList(products),
        timestamp: Date.now(),
      };
      reportFilterRefsCache[cacheKey] = data;
      setRefs(data);
    } catch (err) {
      console.warn("Failed to load report filter references", err);
    }
  }, [context.companyId, context.branchId, cacheKey]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { refs, refresh };
}

function useReferenceData() {
  const context = useInventoryContext();
  const cacheKey = `${context.companyId || ""}_${context.branchId || ""}`;
  const [refs, setRefs] = useState(() => {
    if (cacheKey && inventoryRefsCache[cacheKey] && Date.now() - inventoryRefsCache[cacheKey].timestamp < 3 * 60 * 1000) {
      return inventoryRefsCache[cacheKey].data;
    }
    return {
      categories: [] as ApiRecord[],
      units: [] as ApiRecord[],
      dosageForms: [] as ApiRecord[],
      genericNames: [] as ApiRecord[],
      manufacturers: [] as ApiRecord[],
      suppliers: [] as ApiRecord[],
      products: [] as ApiRecord[],
      warehouses: [] as ApiRecord[],
      batches: [] as ApiRecord[],
      grns: [] as ApiRecord[],
    };
  });

  const refresh = useCallback(async (force = false) => {
    if (!context.companyId) return;
    if (!force && inventoryRefsCache[cacheKey] && Date.now() - inventoryRefsCache[cacheKey].timestamp < 3 * 60 * 1000) {
      setRefs(inventoryRefsCache[cacheKey].data);
      return;
    }
    const params = { limit: 500, company_id: context.companyId, branch_id: context.branchId };
    try {
      const [
        categories,
        units,
        dosageForms,
        genericNames,
        manufacturers,
        suppliers,
        products,
        warehouses,
        batches,
        grns,
      ] = await Promise.all([
        inventoryApi.getProductCategories(params),
        inventoryApi.getProductUnits(params),
        inventoryApi.getDosageForms(params),
        inventoryApi.getGenericNames(params),
        inventoryApi.getManufacturers(params),
        inventoryApi.getSuppliers(params),
        inventoryApi.getProducts(params),
        inventoryApi.getWarehouses(params),
        inventoryApi.getProductBatches(params),
        inventoryApi.getGRNs(params),
      ]);
      const nextRefs = {
        categories: unwrapList(categories),
        units: unwrapList(units),
        dosageForms: unwrapList(dosageForms),
        genericNames: unwrapList(genericNames),
        manufacturers: unwrapList(manufacturers),
        suppliers: unwrapList(suppliers),
        products: unwrapList(products),
        warehouses: unwrapList(warehouses),
        batches: unwrapList(batches),
        grns: unwrapList(grns),
      };
      inventoryRefsCache[cacheKey] = { data: nextRefs, timestamp: Date.now() };
      setRefs(nextRefs);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, [context.companyId, context.branchId, cacheKey]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { refs, refresh };
}

function KpiCard({
  title,
  value,
  subtext,
  icon: Icon,
  tone = "info",
}: {
  title: string;
  value: React.ReactNode;
  subtext: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: StatusTone;
}) {
  const toneStyles: Record<string, { card: string; iconBg: string; text: string }> = {
    info: { card: "border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-white shadow-md ring-1 ring-inset ring-indigo-100", iconBg: "bg-indigo-100 text-indigo-600 group-hover:bg-indigo-200", text: "text-indigo-600" },
    success: { card: "border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-white shadow-md ring-1 ring-inset ring-emerald-100", iconBg: "bg-emerald-100 text-emerald-600 group-hover:bg-emerald-200", text: "text-emerald-600" },
    warning: { card: "border-amber-100 bg-gradient-to-br from-amber-50/80 to-white shadow-md ring-1 ring-inset ring-amber-100", iconBg: "bg-amber-100 text-amber-600 group-hover:bg-amber-200", text: "text-amber-600" },
    danger: { card: "border-rose-100 bg-gradient-to-br from-rose-50/80 to-white shadow-md ring-1 ring-inset ring-rose-100", iconBg: "bg-rose-100 text-rose-600 group-hover:bg-rose-200", text: "text-rose-600" },
    neutral: { card: "border-slate-100 bg-gradient-to-br from-slate-50/80 to-white shadow-md ring-1 ring-inset ring-slate-100", iconBg: "bg-slate-100 text-slate-600 group-hover:bg-slate-200", text: "text-slate-600" },
  };
  const t = toneStyles[tone] || toneStyles.neutral;

  return (
    <div className={`group relative overflow-hidden rounded-3xl border p-4 sm:p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${t.card}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate mb-1 block">
          {title}
        </span>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${t.iconBg}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between">
        <h3 className={`text-2xl font-semibold tracking-tight truncate ${t.text}`}>
          {value}
        </h3>
      </div>
      {subtext && (
        <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-3 text-[11px]">
          <span className="text-slate-400 truncate flex-1 text-right" title={subtext}>{subtext}</span>
        </div>
      )}
    </div>
  );
}

export function InventoryDashboardPage() {
  return <InventoryDashboard />;
}

function setupConfigs(context: InventoryContextValue): SetupConfig[] {
  return [
    {
      key: "categories",
      label: "Categories",
      singular: "Category",
      uniqueField: "category_code",
      list: inventoryApi.getProductCategories,
      get: inventoryApi.getProductCategoryById,
      create: inventoryApi.createProductCategory,
      update: inventoryApi.updateProductCategory,
      deactivate: inventoryApi.deactivateProductCategory,
      defaults: { category_code: "", category_name: "", description: "", level: 1, status: "active" },
      fields: [
        { name: "category_code", label: "Category Code", required: true },
        { name: "category_name", label: "Category Name", required: true },
        { name: "description", label: "Description" },
        { name: "level", label: "Level", type: "number", required: true },
        { name: "status", label: "Status", type: "select", required: true, options: statusOptions },
      ],
      columns: [
        { header: "Code", render: (row) => valueOf(row, ["category_code"]) },
        { header: "Name", render: (row) => valueOf(row, ["category_name"]) },
        { header: "Description", render: (row) => valueOf(row, ["description"]) },
        { header: "Status", render: (row) => <StatusBadge status={row.status} /> },
      ],
      buildPayload: (form) => compact({ ...form, company_id: context.companyId, level: toNumber(form.level) || 1, status: normalizeStatus(form.status) }),
    },
    {
      key: "units",
      label: "Units",
      singular: "Unit",
      uniqueField: "unit_code",
      list: inventoryApi.getProductUnits,
      get: inventoryApi.getProductUnitById,
      create: inventoryApi.createProductUnit,
      update: inventoryApi.updateProductUnit,
      deactivate: inventoryApi.deactivateProductUnit,
      defaults: { unit_code: "", unit_name: "", description: "", status: "active" },
      fields: [
        { name: "unit_code", label: "Unit Code", required: true },
        { name: "unit_name", label: "Unit Name", required: true },
        { name: "description", label: "Description" },
        { name: "status", label: "Status", type: "select", required: true, options: statusOptions },
      ],
      columns: [
        { header: "Code", render: (row) => valueOf(row, ["unit_code"]) },
        { header: "Name", render: (row) => valueOf(row, ["unit_name"]) },
        { header: "Description", render: (row) => valueOf(row, ["description"]) },
        { header: "Status", render: (row) => <StatusBadge status={row.status} /> },
      ],
      buildPayload: (form) => compact({ ...form, company_id: context.companyId, status: normalizeStatus(form.status) }),
    },
    {
      key: "dosageForms",
      label: "Dosage Forms",
      singular: "Dosage Form",
      uniqueField: "dosage_form_code",
      list: inventoryApi.getDosageForms,
      get: inventoryApi.getDosageFormById,
      create: inventoryApi.createDosageForm,
      update: inventoryApi.updateDosageForm,
      deactivate: inventoryApi.deactivateDosageForm,
      defaults: { dosage_form_code: "", dosage_form_name: "", description: "", status: "active" },
      fields: [
        { name: "dosage_form_code", label: "Dosage Form Code", required: true },
        { name: "dosage_form_name", label: "Dosage Form Name", required: true },
        { name: "description", label: "Description" },
        { name: "status", label: "Status", type: "select", required: true, options: statusOptions },
      ],
      columns: [
        { header: "Code", render: (row) => valueOf(row, ["dosage_form_code"]) },
        { header: "Name", render: (row) => valueOf(row, ["dosage_form_name"]) },
        { header: "Description", render: (row) => valueOf(row, ["description"]) },
        { header: "Status", render: (row) => <StatusBadge status={row.status} /> },
      ],
      buildPayload: (form) => compact({ ...form, company_id: context.companyId, status: normalizeStatus(form.status) }),
    },
    {
      key: "genericNames",
      label: "Generic Names",
      singular: "Generic Name",
      uniqueField: "generic_code",
      list: inventoryApi.getGenericNames,
      get: inventoryApi.getGenericNameById,
      create: inventoryApi.createGenericName,
      update: inventoryApi.updateGenericName,
      deactivate: inventoryApi.deactivateGenericName,
      defaults: { generic_code: "", generic_name: "", description: "", status: "active" },
      fields: [
        { name: "generic_code", label: "Generic Code", required: true },
        { name: "generic_name", label: "Generic Name", required: true },
        { name: "description", label: "Description" },
        { name: "status", label: "Status", type: "select", required: true, options: statusOptions },
      ],
      columns: [
        { header: "Code", render: (row) => valueOf(row, ["generic_code"]) },
        { header: "Name", render: (row) => valueOf(row, ["generic_name"]) },
        { header: "Description", render: (row) => valueOf(row, ["description"]) },
        { header: "Status", render: (row) => <StatusBadge status={row.status} /> },
      ],
      buildPayload: (form) => compact({ ...form, company_id: context.companyId, status: normalizeStatus(form.status) }),
    },
    {
      key: "manufacturers",
      label: "Manufacturers",
      singular: "Manufacturer",
      uniqueField: "manufacturer_code",
      list: inventoryApi.getManufacturers,
      get: inventoryApi.getManufacturerById,
      create: inventoryApi.createManufacturer,
      update: inventoryApi.updateManufacturer,
      deactivate: inventoryApi.deactivateManufacturer,
      defaults: { manufacturer_code: "", manufacturer_name: "", country: "", contact_person: "", contact_number: "", email: "", address: "", status: "active" },
      fields: [
        { name: "manufacturer_code", label: "Manufacturer Code", required: true },
        { name: "manufacturer_name", label: "Manufacturer Name", required: true },
        { name: "country", label: "Country" },
        { name: "contact_person", label: "Contact Person" },
        { name: "contact_number", label: "Contact Number" },
        { name: "email", label: "Email", type: "email" },
        { name: "address", label: "Address", type: "textarea", colSpan: true },
        { name: "status", label: "Status", type: "select", required: true, options: statusOptions },
      ],
      columns: [
        { header: "Code", render: (row) => valueOf(row, ["manufacturer_code"]) },
        { header: "Name", render: (row) => valueOf(row, ["manufacturer_name"]) },
        { header: "Country", render: (row) => valueOf(row, ["country"]) },
        { header: "Email", render: (row) => valueOf(row, ["email"]) },
        { header: "Status", render: (row) => <StatusBadge status={row.status} /> },
      ],
      buildPayload: (form) => compact({ ...form, company_id: context.companyId, status: normalizeStatus(form.status) }),
    },
  ];
}

const statusOptions = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

function BackendCrudPage({
  title,
  description,
  icon,
  rows,
  loading,
  error,
  refresh,
  fields,
  columns,
  defaults,
  buildPayload,
  create,
  update,
  get,
  deactivate,
  permissionContext,
  requireBranchForSubmit = false,
  addLabel = "Add New",
  uniqueField,
  createPermission,
  updatePermission,
  deletePermission,
}: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  rows: ApiRecord[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  fields: FieldConfig[];
  columns: TableColumn[];
  defaults: ApiRecord;
  buildPayload: (form: ApiRecord, context: InventoryContextValue) => ApiRecord;
  create: (payload: ApiRecord) => Promise<any>;
  update: (id: string | number, payload: ApiRecord) => Promise<any>;
  get: (id: string | number) => Promise<any>;
  deactivate: (id: string | number) => Promise<any>;
  permissionContext: InventoryContextValue;
  requireBranchForSubmit?: boolean;
  addLabel?: string;
  uniqueField?: string;
  createPermission?: string;
  updatePermission?: string;
  deletePermission?: string;
}) {
  const { hasPermission } = useAuth();
  const [search, setSearch] = useState("");
  const [drawer, setDrawer] = useState<{ open: boolean; mode: DrawerMode; id?: string | number }>({ open: false, mode: "create" });
  const [form, setForm] = useState<ApiRecord>(defaults);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(
    () => rows.filter((row) => JSON.stringify(row).toLowerCase().includes(search.toLowerCase())),
    [rows, search],
  );

  const openCreate = () => {
    setErrors({});
    setForm(defaults);
    setDrawer({ open: true, mode: "create" });
  };

  const openRecord = async (row: ApiRecord, mode: DrawerMode) => {
    const id = getId(row);
    if (!id) return;
    setSubmitting(true);
    setErrors({});
    try {
      const response = await get(id);
      setForm({ ...defaults, ...unwrapData(response) });
      setDrawer({ open: true, mode, id });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const submit = async () => {
    if (!requireCompany(permissionContext)) return;
    if (requireBranchForSubmit && !requireBranch(permissionContext)) return;
    const nextErrors = validateForm(fields, form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitting(true);
    try {
      const payload = buildPayload(form, permissionContext);
      if (drawer.mode === "edit" && drawer.id) {
        await update(drawer.id, payload);
        toast.success(`${title} updated`);
      } else {
        await create(payload);
        toast.success(`${title} created`);
      }
      setDrawer({ open: false, mode: "create" });
      setForm(defaults);
      await refresh();
    } catch (err) {
      const fieldErrors = backendValidationErrors(err, { uniqueField, fields });
      if (Object.keys(fieldErrors).length) {
        setErrors(fieldErrors);
        toast.error(Object.values(fieldErrors)[0]);
      } else {
        toast.error(getErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const deactivateRecord = async (row: ApiRecord) => {
    const id = getId(row);
    if (!id || !(await confirmAction({ title: "Deactivate Record?", text: `Are you sure you want to deactivate ${nameOf(row)}?`, confirmText: "Yes, Deactivate", variant: "danger" }))) return;
    await runBackendAction(() => deactivate(id), `${nameOf(row)} deactivated`, refresh);
  };

  return (
    <InventoryPage title={title} description={description} icon={icon}>
      <SearchToolbar search={search} setSearch={setSearch}>
        {(!createPermission || hasPermission(createPermission)) && (
          <Button onClick={openCreate} className="rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">
            <Plus className="h-4 w-4" />
            {addLabel}
          </Button>
        )}
      </SearchToolbar>
      <DataGrid
        loading={loading}
        error={error}
        data={filtered}
        columns={[
          ...columns,
          {
            header: "Actions",
            render: (row) => (
              <ActionMenu
                onView={() => openRecord(row, "view")}
                onEdit={!updatePermission || hasPermission(updatePermission) ? () => openRecord(row, "edit") : undefined}
                onDeactivate={!deletePermission || hasPermission(deletePermission) ? () => deactivateRecord(row) : undefined}
              />
            ),
          },
        ]}
      />
      <DrawerForm
        open={drawer.open}
        onOpenChange={(open) => setDrawer((current) => ({ ...current, open }))}
        title={drawer.mode === "create" ? addLabel : drawer.mode === "edit" ? `Update ${title}` : `${title} Details`}
        description="Enter the details and save your changes."
        fields={fields}
        form={form}
        setForm={setForm}
        errors={errors}
        mode={drawer.mode}
        submitting={submitting}
        onSubmit={submit}
        primaryLabel={drawer.mode === "edit" ? "Update" : "Save"}
      />
    </InventoryPage>
  );
}

export function ProductSetupPage() {
  const { hasPermission } = useAuth();
  const context = useInventoryContext();
  const configs = useMemo(() => setupConfigs(context), [context.companyId, context.branchId]);
  const [activeTab, setActiveTab] = useState(configs[0].key);
  const [search, setSearch] = useState("");
  const [drawer, setDrawer] = useState<{ open: boolean; mode: DrawerMode; id?: string | number; config: SetupConfig }>({
    open: false,
    mode: "create",
    config: configs[0],
  });
  const [form, setForm] = useState<ApiRecord>(configs[0].defaults);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const activeConfig = configs.find((config) => config.key === activeTab) || configs[0];
  const list = useBackendList(activeConfig.list, { company_id: context.companyId, limit: 1000, search }, !!context.companyId);

  useEffect(() => {
    setForm(activeConfig.defaults);
  }, [activeConfig.key]);

  const openSetup = async (mode: DrawerMode, row?: ApiRecord) => {
    setErrors({});
    if (!row) {
      setForm(activeConfig.defaults);
      setDrawer({ open: true, mode: "create", config: activeConfig });
      return;
    }
    const id = getId(row);
    if (!id) return;
    setSubmitting(true);
    try {
      const response = await activeConfig.get(id);
      setForm({ ...activeConfig.defaults, ...unwrapData(response) });
      setDrawer({ open: true, mode, id, config: activeConfig });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const submit = async () => {
    if (!requireCompany(context)) return;
    const nextErrors = validateForm(drawer.config.fields, form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitting(true);
    try {
      const payload = drawer.config.buildPayload(form, context);
      if (drawer.mode === "edit" && drawer.id) {
        await drawer.config.update(drawer.id, payload);
        toast.success(`${drawer.config.singular} updated`);
      } else {
        await drawer.config.create(payload);
        toast.success(`${drawer.config.singular} created`);
      }
      setDrawer((current) => ({ ...current, open: false }));
      await list.refresh();
    } catch (error) {
      const fieldErrors = backendValidationErrors(error, drawer.config);
      if (Object.keys(fieldErrors).length) {
        setErrors(fieldErrors);
        toast.error(Object.values(fieldErrors)[0]);
      } else {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const deactivateSetup = async (config: SetupConfig, row: ApiRecord) => {
    const id = getId(row);
    if (!id || !(await confirmAction({ title: "Deactivate Record?", text: `Are you sure you want to deactivate ${nameOf(row)}?`, confirmText: "Yes, Deactivate", variant: "danger" }))) return;
    await runBackendAction(() => config.deactivate(id), `${config.singular} deactivated`, list.refresh);
  };

  return (
    <InventoryPage title="Product Setup" description="Manage product-related setup data in one screen." icon={Settings}>
      <Card className="border border-slate-200 bg-white shadow-sm">
        <CardHeader className="border-b border-slate-200">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <CardTitle className="text-base font-semibold tracking-normal text-slate-950">Setup Library</CardTitle>
              <p className="mt-1 text-sm tracking-normal text-slate-500">
                Maintain product categories, units, dosage forms, generic names, and manufacturers.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative min-w-0 sm:w-72">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${activeConfig.label.toLowerCase()}`}
                  className="h-9 w-full rounded-lg border-slate-200 bg-white pl-9 tracking-normal"
                />
              </div>
              {hasPermission("inventory.product_category.create") && (
                <Button onClick={() => openSetup("create")} className="h-9 rounded-lg bg-indigo-600 px-3 text-white hover:bg-indigo-700">
                  <Plus className="h-4 w-4" />
                  Add {activeConfig.singular}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col gap-4">
            <TabsList className="inline-flex h-auto w-fit max-w-full flex-wrap items-center justify-start gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {configs.map((config) => (
                <TabsTrigger
                  key={config.key}
                  value={config.key}
                  className="h-8 flex-none rounded-lg px-3 py-1 text-sm focus-visible:ring-2 focus-visible:ring-indigo-200 focus-visible:outline-none data-active:bg-white data-active:text-indigo-700 data-active:shadow-sm"
                >
                  {config.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {configs.map((config) => (
              <TabsContent key={config.key} value={config.key} className="mt-0">
                <DataGrid
                  loading={list.loading && activeTab === config.key}
                  error={list.error}
                  data={list.rows}
                  columns={[
                    ...config.columns,
                    {
                      header: "Actions",
                      render: (row) => (
                        <ActionMenu
                          onView={() => openSetup("view", row)}
                          onEdit={() => openSetup("edit", row)}
                          onDeactivate={() => deactivateSetup(config, row)}
                        />
                      ),
                    },
                  ]}
                />
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
      <DrawerForm
        open={drawer.open}
        onOpenChange={(open) => setDrawer((current) => ({ ...current, open }))}
        title={drawer.mode === "create" ? `Add ${drawer.config.singular}` : drawer.mode === "edit" ? `Update ${drawer.config.singular}` : `${drawer.config.singular} Details`}
        description="Enter the setup details and save your changes."
        fields={drawer.config.fields}
        form={form}
        setForm={setForm}
        errors={errors}
        mode={drawer.mode}
        submitting={submitting}
        onSubmit={submit}
        primaryLabel={drawer.mode === "edit" ? "Update" : "Save"}
      />
    </InventoryPage>
  );
}

export function SuppliersPage() {
  const context = useInventoryContext();
  const list = useBackendList(inventoryApi.getSuppliers, { company_id: context.companyId, limit: 1000 }, !!context.companyId);
  const fields: FieldConfig[] = [
    { name: "supplier_code", label: "Supplier Code", required: true },
    { name: "supplier_name", label: "Supplier Name", required: true },
    { name: "contact_person", label: "Contact Person" },
    { name: "contact_number", label: "Phone" },
    { name: "email", label: "Email", type: "email" },
    { name: "payment_terms_days", label: "Payment Terms Days", type: "number" },
    { name: "address", label: "Address", type: "textarea", colSpan: true },
    { name: "status", label: "Status", type: "select", required: true, options: statusOptions },
  ];

  return (
    <BackendCrudPage
      title="Suppliers"
      description="Create and manage suppliers."
      icon={Truck}
      rows={list.rows}
      loading={list.loading}
      error={list.error}
      refresh={list.refresh}
      fields={fields}
      columns={[
        { header: "Supplier Code", render: (row) => valueOf(row, ["supplier_code"]) },
        { header: "Supplier Name", render: (row) => valueOf(row, ["supplier_name"]) },
        { header: "Contact Person", render: (row) => valueOf(row, ["contact_person"]) },
        { header: "Phone", render: (row) => valueOf(row, ["contact_number", "phone"]) },
        { header: "Email", render: (row) => valueOf(row, ["email"]) },
        { header: "Status", render: (row) => <StatusBadge status={row.status} /> },
      ]}
      defaults={{ supplier_code: "", supplier_name: "", contact_person: "", contact_number: "", email: "", address: "", payment_terms_days: 0, status: "active" }}
      buildPayload={(form, ctx) => compact({ ...form, company_id: ctx.companyId, payment_terms_days: toNumber(form.payment_terms_days), status: normalizeStatus(form.status) })}
      create={inventoryApi.createSupplier}
      update={inventoryApi.updateSupplier}
      get={inventoryApi.getSupplierById}
      deactivate={inventoryApi.deactivateSupplier}
      permissionContext={context}
      addLabel="Add Supplier"
      uniqueField="supplier_code"
    />
  );
}

export function ProductsPage() {
  const { company, user } = useAuth();
  const industryKey = normalizeIndustry(company?.industry || user?.industry);
  const isLaundry = industryKey === "laundry";
  const isPharma = industryKey === "pharmacy";
  const context = useInventoryContext();
  const { refs, refresh: refreshRefs } = useReferenceData();
  const list = useBackendList(inventoryApi.getProducts, { company_id: context.companyId, limit: 1000 }, !!context.companyId);

  const fields: FieldConfig[] = [
    { name: "product_code", label: isLaundry ? "Service / Item Code" : "Product Code", required: true },
    { name: "product_name", label: isLaundry ? "Service / Item Name" : "Product Name", required: true },
    ...(isPharma
      ? [{ name: "generic_name_id", label: "Generic Name", type: "select" as const, options: makeOptions(refs.genericNames, ["generic_name"]) }]
      : []),
    { name: "product_category_id", label: "Category", type: "select", required: true, options: makeOptions(refs.categories, ["category_name"]) },
    ...(isPharma
      ? [{ name: "dosage_form_id", label: "Dosage Form", type: "select" as const, options: makeOptions(refs.dosageForms, ["dosage_form_name"]) }]
      : []),
    { name: "base_unit_id", label: isLaundry ? "Pricing Unit (PCS / KG / SQFT)" : "Unit", type: "select", required: true, options: makeOptions(refs.units, ["unit_name"]) },
    ...(isPharma
      ? [{ name: "manufacturer_id", label: "Manufacturer", type: "select" as const, options: makeOptions(refs.manufacturers, ["manufacturer_name"]) }]
      : []),
    { name: "barcode", label: "Barcode" },
    ...(isPharma
      ? [
          { name: "strength", label: "Strength", placeholder: "e.g. 500 mg, 250 mg/5 ml" },
          { name: "pack_size", label: "Pack Size", placeholder: "e.g. 10 tablets, 100 ml" },
        ]
      : []),
    {
      name: "product_type",
      label: isLaundry ? "Service / Supply Type" : "Product Type",
      type: "select",
      required: true,
      options: isLaundry
        ? [
            { label: "Laundry / Dry-Clean Service", value: "laundry_service" },
            { label: "Detergent / Solvent", value: "chemical" },
            { label: "Packaging / Hanger", value: "packaging" },
            { label: "Other", value: "other" },
          ]
        : isPharma
        ? [
            { label: "Medicine", value: "medicine" },
            { label: "Medical Device", value: "medical_device" },
            { label: "Other", value: "other" },
          ]
        : [
            { label: "Standard Item", value: "standard" },
            { label: "Service", value: "service" },
            { label: "Other", value: "other" },
          ],
    },
    { name: "requires_batch_tracking", label: isLaundry ? "Garment Tag Tracking" : "Batch Tracking Required", type: "switch" },
    ...(isPharma ? [{ name: "requires_expiry_tracking", label: "Expiry Tracking Required", type: "switch" as const }] : []),
    {
      name: "storage_condition",
      label: isLaundry ? "Care / Handling Rule" : "Storage Condition",
      type: "select",
      options: isLaundry
        ? [
            { label: "Standard Wash / Press", value: "normal" },
            { label: "Delicate / Cold Care", value: "cold_storage" },
            { label: "Special Hydrocarbon Solvent", value: "controlled" },
          ]
        : [
            { label: "Room Temperature", value: "room_temperature" },
            { label: "Cold Storage", value: "cold_storage" },
            { label: "Controlled", value: "controlled" },
          ],
    },
    { name: "reorder_level", label: "Reorder Level", type: "number" },
    { name: "reorder_quantity", label: "Reorder Quantity", type: "number" },
    { name: "status", label: "Status", type: "select", required: true, options: statusOptions },
  ];
  const defaults = {
    product_code: "",
    product_name: "",
    product_category_id: "",
    generic_name_id: "",
    dosage_form_id: "",
    manufacturer_id: "",
    base_unit_id: "",
    barcode: "",
    strength: "",
    pack_size: "",
    product_type: isLaundry ? "laundry_service" : isPharma ? "medicine" : "standard",
    requires_batch_tracking: true,
    requires_expiry_tracking: isPharma,
    storage_condition: isLaundry ? "normal" : "room_temperature",
    reorder_level: 0,
    reorder_quantity: 0,
    status: "active",
  };

  return (
    <BackendCrudPage
      title={isLaundry ? "Services & Supplies" : isPharma ? "Products" : "Catalog & Items"}
      description={
        isLaundry
          ? "Manage laundry services (per piece, kg, sq.ft), care rules, and chemical supplies."
          : isPharma
          ? "Manage product master records, pharma details, stock rules, and pricing."
          : "Manage item master records, pricing units, stock rules, and categories."
      }
      icon={Package}
      rows={list.rows}
      loading={list.loading}
      error={list.error}
      refresh={async () => {
        await list.refresh();
        await refreshRefs();
      }}
      fields={fields}
      columns={[
        { header: isLaundry ? "Service Code" : "Product Code", render: (row) => valueOf(row, ["product_code"]) },
        { header: isLaundry ? "Service / Item Name" : "Product Name", render: (row) => valueOf(row, ["product_name"]) },
        ...(isPharma ? [{ header: "Generic Name", render: (row: any) => valueOf(row, ["generic_name.generic_name", "generic_name"]) }] : []),
        { header: "Category", render: (row) => valueOf(row, ["product_category.category_name", "category.category_name", "category_name"]) },
        { header: "Unit", render: (row) => valueOf(row, ["base_unit.unit_name", "unit.unit_name", "unit_name"]) },
        ...(isPharma ? [{ header: "Manufacturer", render: (row: any) => valueOf(row, ["manufacturer.manufacturer_name", "manufacturer_name"]) }] : []),
        { header: "Status", render: (row) => <StatusBadge status={row.status} /> },
      ]}
      defaults={defaults}
      buildPayload={(form, ctx) =>
        compact({
          ...form,
          company_id: ctx.companyId,
          product_category_id: toNullableNumber(form.product_category_id),
          generic_name_id: toNullableNumber(form.generic_name_id),
          dosage_form_id: toNullableNumber(form.dosage_form_id),
          manufacturer_id: toNullableNumber(form.manufacturer_id),
          base_unit_id: toNumber(form.base_unit_id),
          reorder_level: toNumber(form.reorder_level),
          reorder_quantity: toNumber(form.reorder_quantity),
          status: normalizeStatus(form.status),
          barcodes: form.barcode ? [{ barcode: form.barcode, barcode_type: "primary" }] : [],
        })
      }
      create={inventoryApi.createProduct}
      update={inventoryApi.updateProduct}
      get={inventoryApi.getProductById}
      deactivate={inventoryApi.deactivateProduct}
      permissionContext={context}
      addLabel={isLaundry ? "Add Service / Supply" : "Add Product"}
      uniqueField="product_code"
      createPermission="inventory.product.create"
      updatePermission="inventory.product.update"
      deletePermission="inventory.product.delete"
    />
  );
}

export function ProductBatchesPage() {
  const { hasPermission } = useAuth();
  const context = useInventoryContext();
  const { refs } = useReferenceData();
  const list = useBackendList(inventoryApi.getProductBatches, { company_id: context.companyId, limit: 1000 }, !!context.companyId);
  const [drawer, setDrawer] = useState<{ open: boolean; mode: DrawerMode; id?: string | number }>({ open: false, mode: "view" });
  const [form, setForm] = useState<ApiRecord>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const fields: FieldConfig[] = [
    { name: "batch_number", label: "Batch Number", required: true },
    { name: "manufacture_date", label: "Manufacture Date", type: "date" },
    { name: "expiry_date", label: "Expiry Date", type: "date" },
    { name: "supplier_id", label: "Supplier", type: "select", options: makeOptions(refs.suppliers, ["supplier_name"]) },
    { name: "manufacturer_id", label: "Manufacturer", type: "select", options: makeOptions(refs.manufacturers, ["manufacturer_name"]) },
    { name: "purchase_rate", label: "Purchase Rate", type: "number" },
    { name: "selling_price", label: "Selling Price", type: "number" },
    { name: "mrp", label: "MRP", type: "number" },
    { name: "batch_status", label: "Status", type: "select", required: true, options: statusOptions },
  ];

  const openBatch = async (row: ApiRecord, mode: DrawerMode) => {
    const id = getId(row);
    if (!id) return;
    setSubmitting(true);
    setErrors({});
    try {
      const response = await inventoryApi.getProductBatchById(id);
      setForm({ batch_status: "active", ...unwrapData(response) });
      setDrawer({ open: true, mode, id });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const submit = async () => {
    const nextErrors = validateForm(fields, form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || !drawer.id) return;
    setSubmitting(true);
    try {
      await inventoryApi.updateProductBatch(drawer.id, compact({
        batch_number: form.batch_number,
        manufacture_date: form.manufacture_date || null,
        expiry_date: form.expiry_date || null,
        supplier_id: toNullableNumber(form.supplier_id),
        manufacturer_id: toNullableNumber(form.manufacturer_id),
        purchase_rate: toNumber(form.purchase_rate),
        selling_price: toNumber(form.selling_price),
        mrp: toNumber(form.mrp),
        batch_status: normalizeStatus(form.batch_status),
      }));
      toast.success("Batch updated");
      setDrawer((current) => ({ ...current, open: false }));
      await list.refresh();
    } catch (error) {
      const fieldErrors = backendValidationErrors(error, { uniqueField: "batch_number", fields });
      if (Object.keys(fieldErrors).length) {
        setErrors(fieldErrors);
        toast.error(Object.values(fieldErrors)[0]);
      } else {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const holdBatch = async (row: ApiRecord) => {
    const id = getId(row);
    if (!id || !(await confirmAction({ title: "Hold Batch?", text: `Hold batch ${nameOf(row)}?`, confirmText: "Yes, Hold Batch", variant: "warning" }))) return;
    await runBackendAction(() => inventoryApi.holdProductBatch(id, { block_reason: "Held from inventory module" }), "Batch held", list.refresh);
  };

  const releaseBatch = async (row: ApiRecord) => {
    const id = getId(row);
    if (!id || !(await confirmAction({ title: "Release Batch?", text: `Release batch ${nameOf(row)}?`, confirmText: "Yes, Release Batch", variant: "primary" }))) return;
    await runBackendAction(() => inventoryApi.releaseProductBatch(id), "Batch released", list.refresh);
  };

  return (
    <InventoryPage title="Product Batches" description="View and manage product batch records created by GRNs." icon={Boxes}>
      <DataGrid
        loading={list.loading}
        error={list.error}
        data={list.rows}
        columns={[
          { header: "Product", render: (row) => valueOf(row, ["product.product_name", "product_name", "product_id"]) },
          { header: "Batch Number", render: (row) => valueOf(row, ["batch_number"]) },
          { header: "Manufacture Date", render: (row) => normalizeDate(row.manufacture_date) || "—" },
          { header: "Expiry Date", render: (row) => normalizeDate(row.expiry_date) || "—" },
          { header: "Status", render: (row) => <StatusBadge status={row.is_blocked ? "On Hold" : row.batch_status || row.status} /> },
          {
            header: "Actions",
            render: (row) => (
              <ActionMenu
                onView={() => openBatch(row, "view")}
                onEdit={hasPermission("inventory.product_batch.update") ? () => openBatch(row, "edit") : undefined}
                onHold={hasPermission("inventory.product_batch.block") ? () => holdBatch(row) : undefined}
                onRelease={hasPermission("inventory.product_batch.unblock") ? () => releaseBatch(row) : undefined}
              />
            ),
          },
        ]}
      />
      <DrawerForm
        open={drawer.open}
        onOpenChange={(open) => setDrawer((current) => ({ ...current, open }))}
        title={drawer.mode === "edit" ? "Update Batch" : "Batch Details"}
        description="Update the batch details and save your changes."
        fields={fields}
        form={form}
        setForm={setForm}
        errors={errors}
        mode={drawer.mode}
        submitting={submitting}
        onSubmit={submit}
        primaryLabel="Update"
      />
    </InventoryPage>
  );
}

export function WarehousesAndLocationsPage() {
  const { hasPermission } = useAuth();
  const context = useInventoryContext();
  const warehouses = useBackendList(inventoryApi.getWarehouses, { company_id: context.companyId, branch_id: context.branchId, limit: 1000 }, !!context.companyId);
  const [selected, setSelected] = useState<ApiRecord | null>(null);
  const locations = useBackendList(inventoryApi.getWarehouseLocations, { warehouse_id: getId(selected), company_id: context.companyId, limit: 1000 }, !!getId(selected));
  const [drawerType, setDrawerType] = useState<"warehouse" | "location" | null>(null);
  const [warehouseDrawerRequest, setWarehouseDrawerRequest] = useState<{ row: ApiRecord; mode: DrawerMode; nonce: number } | null>(null);

  useEffect(() => {
    if (!selected && warehouses.rows.length) setSelected(warehouses.rows[0]);
  }, [warehouses.rows, selected]);

  const warehouseFields: FieldConfig[] = [
    { name: "warehouse_code", label: "Warehouse Code", required: true },
    { name: "warehouse_name", label: "Warehouse Name", required: true },
    { name: "warehouse_type", label: "Warehouse Type", type: "select", required: true, options: [{ label: "Primary", value: "primary" }, { label: "Branch", value: "branch" }, { label: "Cold Storage", value: "cold_storage" }, { label: "Quarantine", value: "quarantine" }] },
    { name: "address", label: "Address" },
    { name: "contact_person", label: "Responsible Person" },
    { name: "contact_number", label: "Contact Number" },
    { name: "is_default", label: "Default Warehouse", type: "switch" },
    { name: "status", label: "Status", type: "select", required: true, options: statusOptions },
  ];
  const locationFields: FieldConfig[] = [
    { name: "location_code", label: "Location Code", required: true },
    { name: "location_name", label: "Location Name" },
    { name: "rack", label: "Rack" },
    { name: "shelf", label: "Shelf" },
    { name: "bin", label: "Bin" },
    { name: "storage_condition", label: "Storage Condition", type: "select", required: true, options: [{ label: "Room Temperature", value: "room_temperature" }, { label: "Cold Storage", value: "cold_storage" }, { label: "Controlled", value: "controlled" }] },
    { name: "status", label: "Status", type: "select", required: true, options: statusOptions },
  ];

  const loadWarehouse = async (warehouse: ApiRecord) => {
    const id = getId(warehouse);
    if (!id) {
      setSelected(warehouse);
      return warehouse;
    }
    const response = await inventoryApi.getWarehouseById(id);
    const data = unwrapData(response);
    setSelected(data);
    return data;
  };

  const openWarehouse = async (warehouse: ApiRecord, mode: DrawerMode) => {
    try {
      const data = await loadWarehouse(warehouse);
      setWarehouseDrawerRequest({ row: data, mode, nonce: Date.now() });
      setDrawerType("warehouse");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const deleteWarehouse = async (warehouse: ApiRecord) => {
    const id = getId(warehouse);
    if (!id || !(await confirmAction({ title: "Delete Warehouse?", text: `Delete ${nameOf(warehouse)}?`, confirmText: "Yes, Delete", variant: "danger" }))) return;
    const deletedSelected = String(id) === String(getId(selected || {}));
    await runBackendAction(async () => {
      await inventoryApi.deactivateWarehouse(id);
      if (deletedSelected) setSelected(null);
    }, "Warehouse deleted", warehouses.refresh);
  };

  return (
    <InventoryPage
      title="Warehouses & Locations"
      description="Manage warehouses, branch stock locations, racks, shelves, and bins."
      icon={Warehouse}
      actions={
        hasPermission("inventory.warehouse.create") ? (
          <Button
            onClick={() => {
              setWarehouseDrawerRequest(null);
              setDrawerType("warehouse");
            }}
            className="rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Warehouse
          </Button>
        ) : undefined
      }
    >
      <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="border border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold tracking-normal text-slate-950">Warehouse List</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {warehouses.loading ? <Skeleton className="h-20 rounded-xl" /> : null}
            {warehouses.rows.map((warehouse) => (
              <div
                key={getId(warehouse)}
                role="button"
                tabIndex={0}
                onClick={() => loadWarehouse(warehouse)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") loadWarehouse(warehouse);
                }}
                className={`w-full rounded-xl border p-4 text-left transition ${getId(selected || {}) === getId(warehouse) ? "border-indigo-200 bg-indigo-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold tracking-normal text-slate-950">{valueOf(warehouse, ["warehouse_name"])}</p>
                    <p className="mt-1 text-xs tracking-normal text-slate-500">{valueOf(warehouse, ["warehouse_code"])} | {valueOf(warehouse, ["branch.branch_name", "branch_id"])}</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <StatusBadge status={warehouse.status} />
                    <div onClick={(event) => event.stopPropagation()}>
                      <ActionMenu
                        onView={() => openWarehouse(warehouse, "view")}
                        onEdit={hasPermission("inventory.warehouse.update") ? () => openWarehouse(warehouse, "edit") : undefined}
                        onDeactivate={hasPermission("inventory.warehouse.delete") ? () => deleteWarehouse(warehouse) : undefined}
                        deactivateLabel="Delete"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <div className="space-y-4">
          <Card className="border border-slate-200 bg-white shadow-sm">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base font-semibold tracking-normal text-slate-950">{selected ? valueOf(selected, ["warehouse_name"]) : "Select a warehouse"}</CardTitle>
              {selected ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" className="h-8 rounded-lg border-slate-200 px-3" onClick={() => openWarehouse(selected, "view")}>
                    <Eye className="h-4 w-4" />
                    View
                  </Button>
                  {hasPermission("inventory.warehouse.update") && (
                    <Button variant="outline" className="h-8 rounded-lg border-slate-200 px-3" onClick={() => openWarehouse(selected, "edit")}>
                      <Edit className="h-4 w-4" />
                      Edit
                    </Button>
                  )}
                  {hasPermission("inventory.warehouse.delete") && (
                    <Button variant="outline" className="h-8 rounded-lg border-red-200 px-3 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => deleteWarehouse(selected)}>
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  )}
                </div>
              ) : null}
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {selected ? (
                [
                  ["Warehouse Code", valueOf(selected, ["warehouse_code"])],
                  ["Branch", valueOf(selected, ["branch.branch_name", "branch_id"])],
                  ["Warehouse Type", valueOf(selected, ["warehouse_type"])],
                  ["Address", valueOf(selected, ["address"])],
                  ["Responsible Person", valueOf(selected, ["contact_person"])],
                  ["Status", <StatusBadge key="status" status={selected.status} />],
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-xl border border-slate-200 p-3">
                    <p className="text-xs font-medium tracking-normal text-slate-500">{label}</p>
                    <div className="mt-1 text-sm font-semibold tracking-normal text-slate-950">{value}</div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No warehouse selected.</p>
              )}
            </CardContent>
          </Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold tracking-normal text-slate-950">Internal Locations</h2>
            {hasPermission("inventory.warehouse.create") && (
              <Button onClick={() => setDrawerType("location")} variant="outline" className="rounded-lg border-slate-200" disabled={!selected}>
                <Plus className="h-4 w-4" />
                Add Location
              </Button>
            )}
          </div>
          <LocationManager
            context={context}
            selected={selected}
            locations={locations}
            warehouseFields={warehouseFields}
            locationFields={locationFields}
            drawerType={drawerType}
            setDrawerType={setDrawerType}
            refreshWarehouses={warehouses.refresh}
            warehouseRequest={warehouseDrawerRequest}
            setSelectedWarehouse={setSelected}
          />
        </div>
      </div>
      <Card className="border border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold tracking-normal text-slate-950">Warehouse Table View</CardTitle>
        </CardHeader>
        <CardContent>
          <DataGrid
            loading={warehouses.loading}
            error={warehouses.error}
            data={warehouses.rows}
            columns={[
              { header: "Warehouse Code", render: (row) => valueOf(row, ["warehouse_code"]) },
              { header: "Warehouse Name", render: (row) => valueOf(row, ["warehouse_name"]) },
              { header: "Branch", render: (row) => valueOf(row, ["branch.branch_name", "branch_id"]) },
              { header: "Type", render: (row) => valueOf(row, ["warehouse_type"]) },
              { header: "Status", render: (row) => <StatusBadge status={row.status} /> },
              {
                header: "Actions",
                render: (row) => (
                  <ActionMenu
                    onView={() => openWarehouse(row, "view")}
                    onEdit={() => openWarehouse(row, "edit")}
                    onDeactivate={() => deleteWarehouse(row)}
                    deactivateLabel="Delete"
                  />
                ),
              },
            ]}
          />
        </CardContent>
      </Card>
    </InventoryPage>
  );
}

function LocationManager({
  context,
  selected,
  locations,
  warehouseFields,
  locationFields,
  drawerType,
  setDrawerType,
  refreshWarehouses,
  warehouseRequest,
  setSelectedWarehouse,
}: {
  context: InventoryContextValue;
  selected: ApiRecord | null;
  locations: ReturnType<typeof useBackendList>;
  warehouseFields: FieldConfig[];
  locationFields: FieldConfig[];
  drawerType: "warehouse" | "location" | null;
  setDrawerType: (type: "warehouse" | "location" | null) => void;
  refreshWarehouses: () => Promise<void>;
  warehouseRequest: { row: ApiRecord; mode: DrawerMode; nonce: number } | null;
  setSelectedWarehouse: (warehouse: ApiRecord | null) => void;
}) {
  const [drawer, setDrawer] = useState<{ open: boolean; mode: DrawerMode; id?: string | number }>({ open: false, mode: "create" });
  const [form, setForm] = useState<ApiRecord>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!drawerType) return;
    if (drawerType === "warehouse") {
      if (warehouseRequest) {
        setForm({
          warehouse_code: warehouseRequest.row.warehouse_code || "",
          warehouse_name: warehouseRequest.row.warehouse_name || "",
          warehouse_type: warehouseRequest.row.warehouse_type || "primary",
          address: warehouseRequest.row.address || "",
          contact_person: warehouseRequest.row.contact_person || "",
          contact_number: warehouseRequest.row.contact_number || "",
          is_default: !!warehouseRequest.row.is_default,
          status: normalizeStatus(warehouseRequest.row.status),
        });
        setDrawer({ open: true, mode: warehouseRequest.mode, id: getId(warehouseRequest.row) });
      } else {
        setForm({ warehouse_code: "", warehouse_name: "", warehouse_type: "primary", address: "", contact_person: "", contact_number: "", is_default: false, status: "active" });
        setDrawer({ open: true, mode: "create" });
      }
    }
    if (drawerType === "location" && selected) {
      setForm({ location_code: "", location_name: "", rack: "", shelf: "", bin: "", storage_condition: "room_temperature", status: "active" });
      setDrawer({ open: true, mode: "create" });
    }
  }, [drawerType, warehouseRequest?.nonce]);

  const fields = drawerType === "warehouse" ? warehouseFields : locationFields;

  const submit = async () => {
    if (!requireCompany(context)) return;
    if (drawerType === "warehouse" && !requireBranch(context)) return;
    if (drawerType === "location" && !selected) {
      toast.error("Please select a warehouse first.");
      return;
    }
    const nextErrors = validateForm(fields, form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitting(true);
    try {
      if (drawerType === "warehouse") {
        const payload = compact({ ...form, company_id: context.companyId, branch_id: context.branchId, status: normalizeStatus(form.status) });
        const response = drawer.mode === "edit" && drawer.id ? await inventoryApi.updateWarehouse(drawer.id, payload) : await inventoryApi.createWarehouse(payload);
        setSelectedWarehouse(unwrapData(response));
        toast.success(drawer.mode === "edit" ? "Warehouse updated" : "Warehouse created");
        await refreshWarehouses();
      } else {
        const payload = compact({ ...form, company_id: context.companyId, warehouse_id: getId(selected || {}), status: normalizeStatus(form.status) });
        if (drawer.mode === "edit" && drawer.id) await inventoryApi.updateWarehouseLocation(drawer.id, payload);
        else await inventoryApi.createWarehouseLocation(payload);
        toast.success(drawer.mode === "edit" ? "Location updated" : "Location created");
        await locations.refresh();
      }
      setDrawer((current) => ({ ...current, open: false }));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const openLocation = async (row: ApiRecord, mode: DrawerMode) => {
    setDrawerType("location");
    setForm({ location_code: row.location_code, location_name: row.location_name, rack: row.rack, shelf: row.shelf, bin: row.bin, storage_condition: row.storage_condition || "room_temperature", status: normalizeStatus(row.status) });
    setDrawer({ open: true, mode, id: getId(row) });
  };

  const deactivateLocation = async (row: ApiRecord) => {
    const id = getId(row);
    if (!id || !(await confirmAction({ title: "Deactivate Record?", text: `Are you sure you want to deactivate ${nameOf(row)}?`, confirmText: "Yes, Deactivate", variant: "danger" }))) return;
    await runBackendAction(() => inventoryApi.deactivateWarehouseLocation(id), "Location deactivated", locations.refresh);
  };

  return (
    <>
      <DataGrid
        loading={locations.loading}
        error={locations.error}
        data={locations.rows}
        columns={[
          { header: "Location Code", render: (row) => valueOf(row, ["location_code"]) },
          { header: "Location Name", render: (row) => valueOf(row, ["location_name"]) },
          { header: "Rack", render: (row) => valueOf(row, ["rack"]) },
          { header: "Shelf", render: (row) => valueOf(row, ["shelf"]) },
          { header: "Bin", render: (row) => valueOf(row, ["bin"]) },
          { header: "Status", render: (row) => <StatusBadge status={row.status} /> },
          {
            header: "Actions",
            render: (row) => <ActionMenu onView={() => openLocation(row, "view")} onEdit={() => openLocation(row, "edit")} onDeactivate={() => deactivateLocation(row)} deactivateLabel="Delete" />,
          },
        ]}
      />
      <DrawerForm
        open={drawer.open}
        onOpenChange={(open) => {
          setDrawer((current) => ({ ...current, open }));
          if (!open) setDrawerType(null);
        }}
        title={`${drawer.mode === "edit" ? "Update" : drawer.mode === "view" ? "View" : "Add"} ${drawerType === "warehouse" ? "Warehouse" : "Location"}`}
        description="Enter the warehouse or location details and save your changes."
        fields={fields}
        form={form}
        setForm={setForm}
        errors={errors}
        mode={drawer.mode}
        submitting={submitting}
        onSubmit={submit}
        primaryLabel={drawer.mode === "edit" ? "Update" : "Save"}
      />
    </>
  );
}

type WorkflowKind = "opening" | "grn" | "transfer" | "adjustment" | "purchaseReturn" | "salesReturn";

function workflowConfig(kind: WorkflowKind, refs: ReturnType<typeof useReferenceData>["refs"], context: InventoryContextValue) {
  const productOptions = makeOptions(refs.products, ["product_name"]);
  const warehouseOptions = makeOptions(refs.warehouses, ["warehouse_name"]);
  const batchOptions = makeOptions(refs.batches, ["batch_number"]);
  const supplierOptions = makeOptions(refs.suppliers, ["supplier_name"]);
  const grnOptions = makeOptions(refs.grns, ["grn_number"]);
  const baseLineFields: FieldConfig[] = [
    { name: "product_id", label: "Product", type: "select", required: true, options: productOptions },
    { name: "product_batch_id", label: "Batch", type: "select", options: batchOptions },
    { name: "quantity", label: "Quantity", type: "number", required: true },
    { name: "remarks", label: "Line Remarks" },
  ];
  const configs = {
    opening: {
      title: "Opening Stock",
      description: "Enter starting stock when implementing the ERP.",
      icon: FileText,
      list: inventoryApi.getOpeningStockEntries,
      get: inventoryApi.getOpeningStockEntryById,
      create: inventoryApi.createOpeningStockEntry,
      update: inventoryApi.updateOpeningStockEntry,
      post: inventoryApi.postOpeningStockEntry,
      cancel: inventoryApi.cancelOpeningStockEntry,
      numberPath: "opening_stock_number",
      datePath: "opening_stock_date",
      fields: [
        { name: "opening_stock_date", label: "Opening Date", type: "date", required: true },
        { name: "warehouse_id", label: "Warehouse", type: "select", required: true, options: warehouseOptions },
        { name: "reference_number", label: "Reference Number" },
        { name: "remarks", label: "Notes", type: "textarea", colSpan: true },
        ...baseLineFields,
        { name: "unit_cost", label: "Cost Price", type: "number" },
      ],
      defaults: { opening_stock_date: "", warehouse_id: "", reference_number: "", remarks: "", product_id: "", product_batch_id: "", quantity: 1, unit_cost: 0 },
      payload: (form: ApiRecord) => compact({
        company_id: context.companyId,
        branch_id: context.branchId,
        opening_stock_date: form.opening_stock_date,
        warehouse_id: toNumber(form.warehouse_id),
        reference_number: form.reference_number,
        remarks: form.remarks,
        lines: [{ product_id: toNumber(form.product_id), product_batch_id: toNullableNumber(form.product_batch_id), quantity: toNumber(form.quantity), unit_cost: toNumber(form.unit_cost), line_remarks: form.remarks }],
      }),
    },
    grn: {
      title: "GRN / Goods Receipt",
      description: "Receive supplier stock, record batches, and update inventory.",
      icon: ClipboardList,
      list: inventoryApi.getGRNs,
      get: inventoryApi.getGRNById,
      create: inventoryApi.createGRN,
      update: inventoryApi.updateGRN,
      post: inventoryApi.postGRN,
      cancel: inventoryApi.cancelGRN,
      numberPath: "grn_number",
      datePath: "grn_date",
      fields: [
        { name: "grn_date", label: "GRN Date", type: "date", required: true },
        { name: "supplier_id", label: "Supplier", type: "select", required: true, options: supplierOptions },
        { name: "warehouse_id", label: "Warehouse", type: "select", required: true, options: warehouseOptions },
        { name: "purchase_order_number", label: "Purchase Order Number" },
        { name: "remarks", label: "Notes", type: "textarea", colSpan: true },
        { name: "product_id", label: "Product", type: "select", required: true, options: productOptions },
        { name: "batch_number", label: "Batch Number" },
        { name: "manufacture_date", label: "Manufacture Date", type: "date" },
        { name: "expiry_date", label: "Expiry Date", type: "date" },
        { name: "quantity_received", label: "Quantity", type: "number", required: true },
        { name: "free_quantity", label: "Free Quantity", type: "number" },
        { name: "unit_cost", label: "Purchase Price", type: "number" },
        { name: "selling_price", label: "Selling Price", type: "number" },
        { name: "tax_amount", label: "Tax Amount", type: "number" },
      ],
      defaults: { grn_date: "", supplier_id: "", warehouse_id: "", purchase_order_number: "", remarks: "", product_id: "", batch_number: "", manufacture_date: "", expiry_date: "", quantity_received: 1, free_quantity: 0, unit_cost: 0, selling_price: 0, tax_amount: 0 },
      payload: (form: ApiRecord) => compact({
        company_id: context.companyId,
        branch_id: context.branchId,
        supplier_id: toNumber(form.supplier_id),
        warehouse_id: toNumber(form.warehouse_id),
        grn_date: form.grn_date,
        purchase_order_number: form.purchase_order_number,
        remarks: form.remarks,
        lines: [{
          product_id: toNumber(form.product_id),
          batch_number: form.batch_number,
          manufacture_date: form.manufacture_date,
          expiry_date: form.expiry_date,
          quantity_received: toNumber(form.quantity_received),
          free_quantity: toNumber(form.free_quantity),
          unit_cost: toNumber(form.unit_cost),
          selling_price: toNumber(form.selling_price),
          tax_amount: toNumber(form.tax_amount),
        }],
      }),
    },
    transfer: {
      title: "Stock Transfers",
      description: "Transfer stock between warehouses or branches.",
      icon: Repeat,
      list: inventoryApi.getStockTransfers,
      get: inventoryApi.getStockTransferById,
      create: inventoryApi.createStockTransfer,
      update: inventoryApi.updateStockTransfer,
      post: inventoryApi.postStockTransfer,
      cancel: inventoryApi.cancelStockTransfer,
      numberPath: "transfer_number",
      datePath: "transfer_date",
      fields: [
        { name: "transfer_date", label: "Transfer Date", type: "date", required: true },
        { name: "from_warehouse_id", label: "From Warehouse", type: "select", required: true, options: warehouseOptions },
        { name: "to_warehouse_id", label: "To Warehouse", type: "select", required: true, options: warehouseOptions },
        { name: "reference_number", label: "Reference Number" },
        { name: "remarks", label: "Notes", type: "textarea", colSpan: true },
        ...baseLineFields,
      ],
      defaults: { transfer_date: "", from_warehouse_id: "", to_warehouse_id: "", reference_number: "", remarks: "", product_id: "", product_batch_id: "", quantity: 1 },
      payload: (form: ApiRecord) => compact({
        company_id: context.companyId,
        branch_id: context.branchId,
        transfer_date: form.transfer_date,
        from_warehouse_id: toNumber(form.from_warehouse_id),
        to_warehouse_id: toNumber(form.to_warehouse_id),
        reference_number: form.reference_number,
        remarks: form.remarks,
        lines: [{ product_id: toNumber(form.product_id), product_batch_id: toNullableNumber(form.product_batch_id), quantity: toNumber(form.quantity), line_remarks: form.remarks }],
      }),
    },
    adjustment: {
      title: "Stock Adjustments",
      description: "Correct stock differences for damage, expiry, and physical count variance.",
      icon: SlidersHorizontal,
      list: inventoryApi.getStockAdjustments,
      get: inventoryApi.getStockAdjustmentById,
      create: inventoryApi.createStockAdjustment,
      update: inventoryApi.updateStockAdjustment,
      post: inventoryApi.postStockAdjustment,
      cancel: inventoryApi.cancelStockAdjustment,
      numberPath: "adjustment_number",
      datePath: "adjustment_date",
      fields: [
        { name: "adjustment_date", label: "Adjustment Date", type: "date", required: true },
        { name: "warehouse_id", label: "Warehouse", type: "select", required: true, options: warehouseOptions },
        { name: "adjustment_type", label: "Adjustment Type", type: "select", required: true, options: ["increase", "decrease", "damage", "expiry", "correction"].map((value) => ({ label: value, value })) },
        { name: "reason", label: "Reason" },
        { name: "remarks", label: "Notes", type: "textarea", colSpan: true },
        ...baseLineFields,
      ],
      defaults: { adjustment_date: "", warehouse_id: "", adjustment_type: "increase", reason: "", remarks: "", product_id: "", product_batch_id: "", quantity: 1 },
      payload: (form: ApiRecord) => compact({
        company_id: context.companyId,
        branch_id: context.branchId,
        adjustment_date: form.adjustment_date,
        warehouse_id: toNumber(form.warehouse_id),
        adjustment_type: form.adjustment_type,
        reason: form.reason,
        remarks: form.remarks,
        lines: [{
          product_id: toNumber(form.product_id),
          product_batch_id: toNullableNumber(form.product_batch_id),
          adjustment_direction: ["decrease", "damage", "expiry"].includes(String(form.adjustment_type)) ? "out" : "in",
          quantity: toNumber(form.quantity),
          line_reason: form.reason,
          line_remarks: form.remarks,
        }],
      }),
    },
    purchaseReturn: {
      title: "Purchase Returns",
      description: "Return goods to suppliers and reduce stock after posting.",
      icon: RotateCcw,
      list: inventoryApi.getPurchaseReturns,
      get: inventoryApi.getPurchaseReturnById,
      create: inventoryApi.createPurchaseReturn,
      update: inventoryApi.updatePurchaseReturn,
      post: inventoryApi.postPurchaseReturn,
      cancel: inventoryApi.cancelPurchaseReturn,
      numberPath: "purchase_return_number",
      datePath: "return_date",
      fields: [
        { name: "return_date", label: "Return Date", type: "date", required: true },
        { name: "supplier_id", label: "Supplier", type: "select", required: true, options: supplierOptions },
        { name: "warehouse_id", label: "Warehouse", type: "select", required: true, options: warehouseOptions },
        { name: "goods_receipt_note_id", label: "Related GRN", type: "select", options: grnOptions },
        { name: "remarks", label: "Notes", type: "textarea", colSpan: true },
        ...baseLineFields,
      ],
      defaults: { return_date: "", supplier_id: "", warehouse_id: "", goods_receipt_note_id: "", remarks: "", product_id: "", product_batch_id: "", quantity: 1 },
      payload: (form: ApiRecord) => compact({
        company_id: context.companyId,
        branch_id: context.branchId,
        return_date: form.return_date,
        supplier_id: toNumber(form.supplier_id),
        warehouse_id: toNumber(form.warehouse_id),
        goods_receipt_note_id: toNullableNumber(form.goods_receipt_note_id),
        remarks: form.remarks,
        lines: [{ product_id: toNumber(form.product_id), product_batch_id: toNullableNumber(form.product_batch_id), return_quantity: toNumber(form.quantity), return_reason: form.remarks, line_remarks: form.remarks }],
      }),
    },
    salesReturn: {
      title: "Sales Returns",
      description: "Receive returned stock from customers.",
      icon: RotateCcw,
      list: inventoryApi.getSalesReturns,
      get: inventoryApi.getSalesReturnById,
      create: inventoryApi.createSalesReturn,
      update: inventoryApi.updateSalesReturn,
      post: inventoryApi.postSalesReturn,
      cancel: inventoryApi.cancelSalesReturn,
      numberPath: "sales_return_number",
      datePath: "sales_return_date",
      fields: [
        { name: "sales_return_date", label: "Return Date", type: "date", required: true },
        { name: "customer_name", label: "Customer" },
        { name: "sales_invoice_number", label: "Related Invoice" },
        { name: "warehouse_id", label: "Warehouse", type: "select", required: true, options: warehouseOptions },
        { name: "return_condition", label: "Condition", type: "select", required: true, options: ["good", "damaged", "expired"].map((value) => ({ label: value, value })) },
        { name: "return_reason", label: "Reason", required: true },
        { name: "remarks", label: "Notes", type: "textarea", colSpan: true },
        ...baseLineFields,
      ],
      defaults: { sales_return_date: "", customer_name: "", sales_invoice_number: "", warehouse_id: "", return_condition: "good", return_reason: "", remarks: "", product_id: "", product_batch_id: "", quantity: 1 },
      payload: (form: ApiRecord) => compact({
        company_id: context.companyId,
        branch_id: context.branchId,
        sales_return_date: form.sales_return_date,
        customer_name: form.customer_name,
        sales_invoice_number: form.sales_invoice_number,
        warehouse_id: toNumber(form.warehouse_id),
        return_condition: form.return_condition,
        return_reason: form.return_reason,
        remarks: form.remarks,
        lines: [{ product_id: toNumber(form.product_id), product_batch_id: toNullableNumber(form.product_batch_id), return_quantity: toNumber(form.quantity), return_condition: form.return_condition, return_reason: form.return_reason, line_remarks: form.remarks }],
      }),
    },
  } as const;
  return configs[kind];
}

function WorkflowPage({ kind }: { kind: WorkflowKind }) {
  const context = useInventoryContext();
  const references = useReferenceData();
  const config = workflowConfig(kind, references.refs, context);
  const list = useBackendList(config.list, { company_id: context.companyId, branch_id: context.branchId, limit: 1000 }, !!context.companyId);
  const [drawer, setDrawer] = useState<{ open: boolean; mode: DrawerMode; id?: string | number }>({ open: false, mode: "create" });
  const [form, setForm] = useState<ApiRecord>(config.defaults);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const openCreate = () => {
    setErrors({});
    setForm(config.defaults);
    setDrawer({ open: true, mode: "create" });
  };

  const openRecord = async (row: ApiRecord, mode: DrawerMode) => {
    const id = getId(row);
    if (!id) return;
    setSubmitting(true);
    try {
      const response = await config.get(id);
      setForm({ ...config.defaults, ...unwrapData(response) });
      setDrawer({ open: true, mode, id });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const save = async (postAfterSave = false) => {
    if (!requireCompany(context) || !requireBranch(context)) return;
    if (kind === "transfer" && form.from_warehouse_id && form.to_warehouse_id && form.from_warehouse_id === form.to_warehouse_id) {
      setErrors({ to_warehouse_id: "From and To warehouse cannot be the same" });
      return;
    }
    const nextErrors = validateForm(config.fields, form);
    if (toNumber(form.quantity) <= 0) nextErrors.quantity = "Quantity must be greater than 0";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitting(true);
    try {
      const payload = config.payload(form);
      const response = drawer.mode === "edit" && drawer.id ? await config.update(drawer.id, payload) : await config.create(payload);
      const saved = unwrapData(response);
      const savedId = drawer.id || getId(saved);
      if (postAfterSave) {
        if (!savedId) throw new Error("Backend did not return a record id to post.");
        await config.post(savedId);
        toast.success(`${config.title} posted`);
      } else {
        toast.success(drawer.mode === "edit" ? `${config.title} updated` : `${config.title} saved`);
      }
      setDrawer((current) => ({ ...current, open: false }));
      await list.refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const postRecord = async (row: ApiRecord) => {
    const id = getId(row);
    if (!id || !(await confirmAction({ title: "Post Record?", text: `Post ${nameOf(row)}?`, confirmText: "Yes, Post", variant: "primary" }))) return;
    await runBackendAction(() => config.post(id), `${config.title} posted`, list.refresh);
  };

  const cancelRecord = async (row: ApiRecord) => {
    const id = getId(row);
    if (!id || !(await confirmAction({ title: "Deactivate Record?", text: `Are you sure you want to deactivate ${nameOf(row)}?`, confirmText: "Yes, Deactivate", variant: "danger" }))) return;
    await runBackendAction(() => config.cancel(id, { remarks: "Cancelled from inventory module" }), `${config.title} deactivated`, list.refresh);
  };

  const { hasPermission } = useAuth();
  const createPermMap: Record<WorkflowKind, string> = {
    grn: "inventory.grn.create",
    opening_stock: "inventory.opening_stock.create",
    transfer: "inventory.stock_transfer.create",
    adjustment: "inventory.stock_adjustment.create",
    purchase_return: "inventory.purchase_return.create",
    sales_return: "inventory.sales_return.create",
  };
  const createPerm = createPermMap[kind];

  return (
    <InventoryPage
      title={config.title}
      description={config.description}
      icon={config.icon}
      actions={
        (!createPerm || hasPermission(createPerm)) ? (
          <Button onClick={openCreate} className="rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">
            <Plus className="h-4 w-4" />
            New
          </Button>
        ) : undefined
      }
    >
      <DataGrid
        loading={list.loading}
        error={list.error}
        data={list.rows}
        columns={[
          { header: "Number", render: (row) => valueOf(row, [config.numberPath, "reference_number", "id"]) },
          { header: "Date", render: (row) => normalizeDate(valueOf(row, [config.datePath], "")) },
          { header: "Warehouse", render: (row) => valueOf(row, ["warehouse.warehouse_name", "warehouse_name", "warehouse_id", "from_warehouse_id"]) },
          { header: "Quantity", render: (row) => valueOf(row, ["total_quantity", "quantity"], "—") },
          { header: "Approval", render: (row) => <StatusBadge status={valueOf(row, ["approval_status"], "draft")} /> },
          { header: "Posted", render: (row) => <StatusBadge status={valueOf(row, ["posted_status"], "draft")} /> },
          {
            header: "Actions",
            render: (row) => <ActionMenu onView={() => openRecord(row, "view")} onEdit={() => openRecord(row, "edit")} onPost={() => postRecord(row)} onDeactivate={() => cancelRecord(row)} />,
          },
        ]}
      />
      <DrawerForm
        open={drawer.open}
        onOpenChange={(open) => setDrawer((current) => ({ ...current, open }))}
        title={drawer.mode === "create" ? `New ${config.title}` : drawer.mode === "edit" ? `Update ${config.title}` : `${config.title} Details`}
        description="Save a draft or post the document. The list refreshes after success."
        fields={config.fields}
        form={form}
        setForm={setForm}
        errors={errors}
        mode={drawer.mode}
        submitting={submitting}
        onSubmit={() => save(false)}
        primaryLabel={drawer.mode === "edit" ? "Update Draft" : "Save Draft"}
        secondaryAction={
          drawer.mode === "view" ? null : (
            <Button type="button" variant="outline" disabled={submitting} onClick={() => save(true)}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Post
            </Button>
          )
        }
      />
    </InventoryPage>
  );
}

export function GRNPage() {
  return <WorkflowPage kind="grn" />;
}

export function OpeningStockPage() {
  return <WorkflowPage kind="opening" />;
}

export function StockTransfersPage() {
  return <WorkflowPage kind="transfer" />;
}

export function StockAdjustmentsPage() {
  return <WorkflowPage kind="adjustment" />;
}

export function PurchaseReturnsPage() {
  return <WorkflowPage kind="purchaseReturn" />;
}

export function SalesReturnsPage() {
  return <WorkflowPage kind="salesReturn" />;
}

// ==========================================
// High-Performance Reports In-Memory Cache & Prefetcher
// ==========================================
interface ReportCacheEntry {
  rows: ApiRecord[];
  timestamp: number;
}

const reportDataCache = new Map<string, ReportCacheEntry>();
const reportInFlightRequests = new Map<string, Promise<ApiRecord[]>>();

function makeReportCacheKey(title: string, params: ApiRecord): string {
  const sortedParams: Record<string, any> = {};
  Object.keys(params)
    .sort()
    .forEach((key) => {
      sortedParams[key] = params[key];
    });
  return `${title}::${params.company_id || ""}::${params.branch_id || ""}::${JSON.stringify(sortedParams)}`;
}

async function requestReportData(
  title: string,
  loader: (params: ApiRecord) => Promise<any>,
  params: ApiRecord,
  force = false
): Promise<ApiRecord[]> {
  const cacheKey = makeReportCacheKey(title, params);
  const cached = reportDataCache.get(cacheKey);

  // Return fresh cache (valid for 5 minutes) if not forced
  if (!force && cached && Date.now() - cached.timestamp < 300_000) {
    return cached.rows;
  }

  // Deduplicate concurrent requests
  if (reportInFlightRequests.has(cacheKey)) {
    return reportInFlightRequests.get(cacheKey)!;
  }

  const promise = (async () => {
    try {
      const response = await loader(params);
      const rows = unwrapList(response);
      reportDataCache.set(cacheKey, { rows, timestamp: Date.now() });
      return rows;
    } finally {
      reportInFlightRequests.delete(cacheKey);
    }
  })();

  reportInFlightRequests.set(cacheKey, promise);
  return promise;
}

// Prefetch sister reports in background to make tab switching 100% instant
function prefetchSisterReports(
  currentTitle: string,
  companyId: string | number | undefined,
  branchId: string | number | undefined
) {
  if (!companyId) return;
  const baseParams = { company_id: companyId, branch_id: branchId, limit: 500 };

  const targets = [
    { title: "Stock Balance", loader: inventoryApi.getStockBalances, params: baseParams },
    { title: "Stock Ledger", loader: inventoryApi.getStockLedgerEntries, params: baseParams },
    { title: "Expiry Report", loader: inventoryApi.getExpiryReport, params: { ...baseParams, days: 90, near_expiry_days: 90 } },
    { title: "Batch Report", loader: inventoryApi.getBatchReport, params: baseParams },
  ];

  targets.forEach((target, index) => {
    if (target.title === currentTitle) return;
    const key = makeReportCacheKey(target.title, target.params);
    const existing = reportDataCache.get(key);
    if (!existing || Date.now() - existing.timestamp >= 300_000) {
      setTimeout(() => {
        requestReportData(target.title, target.loader, target.params).catch(() => {});
      }, 100 * (index + 1));
    }
  });
}

function useReportData(
  title: string,
  loader: (params: ApiRecord) => Promise<any>,
  params: ApiRecord,
  enabled = true
) {
  const cacheKey = makeReportCacheKey(title, params);
  const cached = reportDataCache.get(cacheKey);
  const isFresh = Boolean(cached && Date.now() - cached.timestamp < 300_000);

  const [rows, setRows] = useState<ApiRecord[]>(() => (cached ? cached.rows : []));
  const [loading, setLoading] = useState<boolean>(() => !cached && enabled);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const refresh = useCallback(
    async (force = false) => {
      if (!enabled) return;
      const currentCache = reportDataCache.get(cacheKey);
      if (!currentCache) {
        setLoading(true);
      } else {
        setIsUpdating(true);
      }
      setError("");
      try {
        const data = await requestReportData(title, loader, params, force);
        setRows(data);
      } catch (err) {
        const message = getErrorMessage(err);
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
        setIsUpdating(false);
      }
    },
    [enabled, title, loader, cacheKey]
  );

  useEffect(() => {
    const current = reportDataCache.get(cacheKey);
    if (current) {
      setRows(current.rows);
      setLoading(false);
      if (Date.now() - current.timestamp >= 300_000) {
        refresh(true);
      }
    } else {
      refresh(false);
    }
  }, [cacheKey]);

  return { rows, loading, isUpdating, error, refresh: () => refresh(true), setRows };
}

function ReportPage({
  title,
  description,
  loader,
  columns,
  icon = BarChart3,
  extraParams = {},
}: {
  title: string;
  description: string;
  loader: (params: ApiRecord) => Promise<any>;
  columns: TableColumn[];
  icon?: React.ComponentType<{ className?: string }>;
  extraParams?: ApiRecord;
}) {
  const context = useInventoryContext();
  const references = useReportFilterReferences();
  const [searchParams] = useSearchParams();
  const urlFilter = searchParams.get("filter") || searchParams.get("status") || "";
  const [filters, setFilters] = useState<ApiRecord>(() => {
    const init: ApiRecord = {
      warehouse_id: searchParams.get("warehouse_id") || "",
      product_id: searchParams.get("product_id") || "",
      status: "",
    };
    if (urlFilter === "low_stock" || urlFilter === "low-stock") {
      init.low_stock_only = "true";
      init.status = "low_stock";
    } else if (urlFilter === "out_of_stock" || urlFilter === "out-of-stock") {
      init.out_of_stock_only = "true";
      init.status = "out_of_stock";
    }
    return init;
  });

  const params = useMemo(() => {
    const p: ApiRecord = {
      company_id: context.companyId,
      branch_id: context.branchId,
      limit: 500,
      ...extraParams,
      ...compact(filters),
    };
    if (filters.date_from) {
      p.transaction_date_from = filters.date_from;
      p.expiry_date_from = filters.date_from;
    }
    if (filters.date_to) {
      p.transaction_date_to = filters.date_to;
      p.expiry_date_to = filters.date_to;
    }
    return p;
  }, [context.companyId, context.branchId, JSON.stringify(extraParams), JSON.stringify(filters)]);

  const report = useReportData(title, loader, params, !!context.companyId);

  // Background prefetch the remaining reports so tab switches are instantaneous
  useEffect(() => {
    prefetchSisterReports(title, context.companyId, context.branchId);
  }, [title, context.companyId, context.branchId]);

  const warehouseOptions = useMemo(
    () => [{ label: "All Warehouses", value: "all" }, ...makeOptions(references.refs.warehouses, ["warehouse_name"])],
    [references.refs.warehouses]
  );
  const productOptions = useMemo(
    () => [{ label: "All Products", value: "all" }, ...makeOptions(references.refs.products, ["product_name"])],
    [references.refs.products]
  );

  const setFilter = (name: string, value: string) => {
    setFilters((current) => ({ ...current, [name]: value === "all" ? "" : value }));
  };

  const handlePresetChange = (val: string) => {
    const today = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const formatDate = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (val === "this_month") {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      setFilters((prev) => ({
        ...prev,
        date_from: formatDate(startOfMonth),
        date_to: formatDate(today),
      }));
    } else if (val === "last_month") {
      const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
      setFilters((prev) => ({
        ...prev,
        date_from: formatDate(startOfLastMonth),
        date_to: formatDate(endOfLastMonth),
      }));
    } else if (val === "ytd") {
      const startOfYear = new Date(today.getFullYear(), 0, 1);
      setFilters((prev) => ({
        ...prev,
        date_from: formatDate(startOfYear),
        date_to: formatDate(today),
      }));
    } else if (val === "clear") {
      setFilters({ warehouse_id: "", product_id: "", date_from: "", date_to: "", status: "" });
    }
  };

  const displayRows = useMemo(() => {
    let rows = report.rows;
    if (filters.status === "low_stock" || filters.low_stock_only === "true") {
      rows = rows.filter((r) => {
        const avail = Number(valueOf(r, ["quantity_available"], 0));
        const reorder = Number(valueOf(r, ["product.reorder_level", "reorder_level"], 0));
        return avail <= reorder;
      });
    } else if (filters.status === "out_of_stock" || filters.out_of_stock_only === "true") {
      rows = rows.filter((r) => {
        const avail = Number(valueOf(r, ["quantity_available"], 0));
        return avail === 0;
      });
    }
    return rows;
  }, [report.rows, filters.status, filters.low_stock_only, filters.out_of_stock_only]);

  const handleExportCsv = () => {
    try {
      const headers = columns.map((c) => c.header);
      const rows = displayRows.map((row) => {
        return columns.map((c) => {
          if (c.exportValue) {
            return c.exportValue(row);
          }
          const defaultKey = c.header.toLowerCase().replace(/ /g, "_");
          return valueOf(row, [defaultKey, c.header.toLowerCase()], "—");
        });
      });
      exportToCsv(`${title.toLowerCase().replace(/ /g, "-")}-report`, headers, rows);
      toast.success("Excel report exported successfully");
    } catch {
      toast.error("Failed to export Excel report");
    }
  };

  const handleExportPdf = () => {
    try {
      const headers = columns.map((c) => c.header);
      const rows = displayRows.map((row) => {
        return columns.map((c) => {
          if (c.exportValue) {
            return String(c.exportValue(row));
          }
          const defaultKey = c.header.toLowerCase().replace(/ /g, "_");
          return valueOf(row, [defaultKey, c.header.toLowerCase()], "—");
        });
      });
      exportToPdf({
        title: `${title} Report`,
        filename: `${title.toLowerCase().replace(/ /g, "-")}-report`,
        headers,
        rows,
        orientation: headers.length > 6 ? "landscape" : "portrait",
      });
      toast.success("PDF report generated successfully");
    } catch {
      toast.error("Failed to export PDF report");
    }
  };

  return (
    <InventoryPage
      title={title}
      description={description}
      icon={icon}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {filters.status && (
            <span className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
              Filtered: {filters.status.replace("_", " ")}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={report.loading || displayRows.length === 0}
            className="gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Export Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            disabled={report.loading || displayRows.length === 0}
            className="gap-1.5 border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
          >
            <FileText className="h-4 w-4 text-rose-600" />
            Export PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setFilters({ warehouse_id: "", product_id: "", date_from: "", date_to: "", status: "", low_stock_only: "", out_of_stock_only: "" })
            }
          >
            Clear Filters
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={report.refresh}
            disabled={report.loading || report.isUpdating}
            className="gap-1.5"
          >
            <RefreshCw className={`h-4 w-4 ${report.loading || report.isUpdating ? "animate-spin text-indigo-600" : ""}`} />
            Refresh
          </Button>
        </div>
      }
    >
      <Card className="border border-slate-200 bg-white shadow-sm">
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-600">Warehouse</Label>
            <Select value={filters.warehouse_id || "all"} onValueChange={(value) => setFilter("warehouse_id", value)}>
              <SelectTrigger className="h-9 w-full rounded-lg border-slate-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {warehouseOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-600">Product</Label>
            <Select value={filters.product_id || "all"} onValueChange={(value) => setFilter("product_id", value)}>
              <SelectTrigger className="h-9 w-full rounded-lg border-slate-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {productOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-600">Quick Period</Label>
            <Select value="custom" onValueChange={handlePresetChange}>
              <SelectTrigger className="h-9 w-full rounded-lg border-slate-200">
                <SelectValue placeholder="Quick Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="custom">Quick Range...</SelectItem>
                <SelectItem value="this_month">This Month</SelectItem>
                <SelectItem value="last_month">Last Month</SelectItem>
                <SelectItem value="ytd">Year to Date (YTD)</SelectItem>
                <SelectItem value="clear">Reset Dates</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <FormField
            field={{ name: "date_from", label: "Date From", type: "date" }}
            value={filters.date_from || ""}
            onChange={setFilter}
          />
          <FormField
            field={{ name: "date_to", label: "Date To", type: "date" }}
            value={filters.date_to || ""}
            onChange={setFilter}
          />
        </CardContent>
      </Card>
      <DataGrid
        loading={report.loading || report.isUpdating}
        error={report.error}
        data={displayRows}
        columns={columns}
        defaultPageSize={25}
      />
    </InventoryPage>
  );
}

export function StockBalanceReportPage() {
  return (
    <ReportPage
      title="Stock Balance"
      description="Current available, reserved, and valued stock by product, batch, and warehouse."
      loader={inventoryApi.getStockBalances}
      columns={[
        {
          header: "Product",
          exportValue: (r) => valueOf(r, ["product.product_name", "product_name"]),
          render: (row) => {
            const name = valueOf(row, ["product.product_name", "product_name"]);
            const avail = Number(valueOf(row, ["quantity_available"], 0));
            const reorder = Number(valueOf(row, ["product.reorder_level", "reorder_level"], 0));
            const isOut = avail === 0;
            const isLow = !isOut && reorder > 0 && avail <= reorder;
            return (
              <div className="flex flex-col gap-0.5">
                <span className={`font-semibold ${isOut ? "text-rose-700 font-bold" : isLow ? "text-amber-700 font-bold" : "text-slate-800"}`}>
                  {name}
                </span>
                {isOut && <span className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded w-fit">Out of Stock</span>}
                {isLow && <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded w-fit">Low Stock (Reorder: {reorder})</span>}
              </div>
            );
          },
        },
        {
          header: "Batch",
          exportValue: (r) => valueOf(r, ["product_batch.batch_number", "batch_number"]),
          render: (row) => <span className="font-mono text-xs text-slate-600">{valueOf(row, ["product_batch.batch_number", "batch_number"])}</span>,
        },
        {
          header: "Warehouse",
          exportValue: (r) => valueOf(r, ["warehouse.warehouse_name", "warehouse_name"]),
          render: (row) => valueOf(row, ["warehouse.warehouse_name", "warehouse_name"]),
        },
        {
          header: "On Hand",
          exportValue: (r) => valueOf(r, ["quantity_on_hand"]),
          render: (row) => <span className="font-medium text-slate-700">{valueOf(row, ["quantity_on_hand"])}</span>,
        },
        {
          header: "Available",
          exportValue: (r) => valueOf(r, ["quantity_available"], "0"),
          render: (row) => {
            const avail = Number(valueOf(row, ["quantity_available"], 0));
            const reorder = Number(valueOf(row, ["product.reorder_level", "reorder_level"], 0));
            if (avail === 0) {
              return (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
                  0
                </span>
              );
            }
            if (reorder > 0 && avail <= reorder) {
              return (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  {avail}
                </span>
              );
            }
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {avail}
              </span>
            );
          },
        },
        {
          header: "Allocated",
          exportValue: (r) => valueOf(r, ["quantity_allocated"]),
          render: (row) => valueOf(row, ["quantity_allocated"]),
        },
        {
          header: "Stock Value",
          exportValue: (r) => valueOf(r, ["total_stock_value", "stock_value"], "0"),
          render: (row) => <span className="font-mono font-bold text-slate-900">{valueOf(row, ["total_stock_value", "stock_value"])}</span>,
        },
        {
          header: "Status",
          exportValue: (r) => (Number(valueOf(r, ["quantity_available"], 0)) === 0 ? "Out of Stock" : "In Stock"),
          render: (row) => {
            const avail = Number(valueOf(row, ["quantity_available"], 0));
            const reorder = Number(valueOf(row, ["product.reorder_level", "reorder_level"], 0));
            if (avail === 0) {
              return <StatusBadge status="Out of Stock" />;
            }
            if (reorder > 0 && avail <= reorder) {
              return <StatusBadge status="Low Stock" />;
            }
            return <StatusBadge status="In Stock" />;
          },
        },
      ]}
    />
  );
}

export function StockLedgerReportPage() {
  return (
    <ReportPage
      title="Stock Ledger"
      description="Every stock movement with references, in quantities, out quantities, and running balance."
      loader={inventoryApi.getStockLedgerEntries}
      columns={[
        {
          header: "Date",
          exportValue: (r) => normalizeDate(valueOf(r, ["transaction_date", "created_at"], "")),
          render: (row) => normalizeDate(valueOf(row, ["transaction_date", "created_at"], "")),
        },
        {
          header: "Product",
          exportValue: (r) => valueOf(r, ["product.product_name", "product_name"]),
          render: (row) => valueOf(row, ["product.product_name", "product_name"]),
        },
        {
          header: "Batch",
          exportValue: (r) => valueOf(r, ["product_batch.batch_number", "batch_number"]),
          render: (row) => valueOf(row, ["product_batch.batch_number", "batch_number"]),
        },
        {
          header: "Movement Type",
          exportValue: (r) => valueOf(r, ["movement_type", "source_type"]),
          render: (row) => valueOf(row, ["movement_type", "source_type"]),
        },
        {
          header: "Reference",
          exportValue: (r) => valueOf(r, ["reference_number", "source_number"]),
          render: (row) => valueOf(row, ["reference_number", "source_number"]),
        },
        {
          header: "In Qty",
          exportValue: (r) => valueOf(r, ["quantity_in"], "0"),
          render: (row) => valueOf(row, ["quantity_in"], "0"),
        },
        {
          header: "Out Qty",
          exportValue: (r) => valueOf(r, ["quantity_out"], "0"),
          render: (row) => valueOf(row, ["quantity_out"], "0"),
        },
        {
          header: "Balance",
          exportValue: (r) => valueOf(r, ["balance_quantity", "running_balance"]),
          render: (row) => valueOf(row, ["balance_quantity", "running_balance"]),
        },
      ]}
    />
  );
}

export function ExpiryReportPage() {
  return (
    <ReportPage
      title="Expiry Report"
      description="Track expired and near-expiry pharma batches by product, category, and warehouse."
      loader={inventoryApi.getExpiryReport}
      extraParams={{ days: 90 }}
      columns={[
        {
          header: "Product",
          exportValue: (r) => valueOf(r, ["product.product_name", "product_name"]),
          render: (row) => valueOf(row, ["product.product_name", "product_name"]),
        },
        {
          header: "Batch",
          exportValue: (r) => valueOf(r, ["batch_number", "product_batch.batch_number"]),
          render: (row) => valueOf(row, ["batch_number", "product_batch.batch_number"]),
        },
        {
          header: "Expiry Date",
          exportValue: (r) => normalizeDate(valueOf(r, ["expiry_date", "product_batch.expiry_date"], "")),
          render: (row) => normalizeDate(valueOf(row, ["expiry_date", "product_batch.expiry_date"], "")),
        },
        {
          header: "Purchase Rate",
          exportValue: (r) => valueOf(r, ["purchase_rate"], "—"),
          render: (row) => valueOf(row, ["purchase_rate"], "—"),
        },
        {
          header: "Selling Price",
          exportValue: (r) => valueOf(r, ["selling_price"], "—"),
          render: (row) => valueOf(row, ["selling_price"], "—"),
        },
        {
          header: "Status",
          exportValue: (r) => (r.is_blocked ? "On Hold" : r.batch_status || r.status || "monitor"),
          render: (row) => <StatusBadge status={row.is_blocked ? "On Hold" : row.batch_status || row.status || "monitor"} />,
        },
      ]}
    />
  );
}

export function BatchReportPage() {
  return (
    <ReportPage
      title="Batch Report"
      description="Batch movement summary with received quantity, sold quantity, balance, and status."
      loader={inventoryApi.getBatchReport}
      columns={[
        {
          header: "Product",
          exportValue: (r) => valueOf(r, ["product.product_name", "product_name", "product_id"]),
          render: (row) => valueOf(row, ["product.product_name", "product_name", "product_id"]),
        },
        {
          header: "Batch Number",
          exportValue: (r) => valueOf(r, ["batch_number"]),
          render: (row) => valueOf(row, ["batch_number"]),
        },
        {
          header: "Manufacture Date",
          exportValue: (r) => normalizeDate(row.manufacture_date) || "—",
          render: (row) => normalizeDate(row.manufacture_date) || "—",
        },
        {
          header: "Expiry Date",
          exportValue: (r) => normalizeDate(row.expiry_date) || "—",
          render: (row) => normalizeDate(row.expiry_date) || "—",
        },
        {
          header: "Purchase Rate",
          exportValue: (r) => valueOf(r, ["purchase_rate"]),
          render: (row) => valueOf(row, ["purchase_rate"]),
        },
        {
          header: "Selling Price",
          exportValue: (r) => valueOf(r, ["selling_price"]),
          render: (row) => valueOf(row, ["selling_price"]),
        },
        {
          header: "Status",
          exportValue: (r) => (r.is_blocked ? "On Hold" : r.batch_status || r.status),
          render: (row) => <StatusBadge status={row.is_blocked ? "On Hold" : row.batch_status || row.status} />,
        },
      ]}
    />
  );
}
