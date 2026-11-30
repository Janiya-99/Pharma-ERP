import React, { useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Columns3,
  Plus,
  Upload,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Card } from "../ui/card";
import { Checkbox } from "../ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../ui/popover";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

export interface ModernTableColumn<T = any> {
  key: string;
  header: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  align?: "left" | "right" | "center";
  render: (row: T) => React.ReactNode;
  defaultHidden?: boolean;
}

interface ModernDataTableProps<T = any> {
  title: string;
  addLabel?: string;
  onAdd?: () => void;
  onExport?: () => void;
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  filterContent?: React.ReactNode;
  columns: ModernTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  emptyMessage?: string;
  renderActions?: (row: T) => React.ReactNode;
  footer?: React.ReactNode;
}

export function ModernStatusPill({ status }: { status?: string }) {
  const active = (status || "").toLowerCase() === "active";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-orange-50 text-orange-700"
      }`}
    >
      {active ? (
        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
      ) : (
        <Clock className="h-3 w-3 text-orange-600" />
      )}
      {active ? "Active" : status || "Inactive"}
    </span>
  );
}

export function ModernAvatar({ name }: { name?: string }) {
  const clean = (name || "?").trim();
  const initials = clean
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  const palette = [
    "bg-indigo-100 text-indigo-700",
    "bg-sky-100 text-sky-700",
    "bg-emerald-100 text-emerald-700",
    "bg-amber-100 text-amber-700",
    "bg-rose-100 text-rose-700",
  ];
  const color = palette[clean.length % palette.length];
  return (
    <span
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${color}`}
    >
      {initials}
    </span>
  );
}

export function ModernDataTable<T = any>({
  title,
  addLabel,
  onAdd,
  onExport,
  search,
  onSearchChange,
  searchPlaceholder = "Search",
  filterContent,
  columns,
  rows,
  rowKey,
  loading = false,
  emptyMessage = "No records found.",
  renderActions,
  footer,
}: ModernDataTableProps<T>) {
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());
  const [sortBy, setSortBy] = useState<string>("latest");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(
    () => new Set(columns.filter((c) => c.defaultHidden).map((c) => c.key))
  );

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenCols.has(c.key)),
    [columns, hiddenCols]
  );

  const sortedRows = useMemo(() => {
    if (sortBy === "latest") return rows;
    const col = columns.find((c) => c.key === sortBy);
    if (!col?.sortValue) return rows;
    const copy = [...rows];
    copy.sort((a, b) => {
      const va = col.sortValue!(a);
      const vb = col.sortValue!(b);
      if (va < vb) return sortDir === "asc" ? -1 : 1;
      if (va > vb) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [rows, sortBy, sortDir, columns]);

  const allSelected =
    sortedRows.length > 0 && sortedRows.every((r) => selectedIds.has(rowKey(r)));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedRows.map((r) => rowKey(r))));
    }
  };

  const toggleRow = (id: string | number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleCol = (key: string) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="w-full space-y-4 p-4 md:p-6">
      {/* Title Card & Primary Actions */}
      <Card className="flex flex-row flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-xs">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">{title}</h1>

        <div className="flex items-center gap-2.5">
          {onExport && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onExport}
              className="h-9 rounded-xl border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              Export
            </Button>
          )}
          {onAdd && addLabel && (
            <Button
              type="button"
              size="sm"
              onClick={onAdd}
              className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              {addLabel}
            </Button>
          )}
        </div>
      </Card>

      {/* Filters & Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="relative w-64 sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-9 rounded-xl border-slate-200 bg-white pl-9 text-xs"
            />
          </div>

          {filterContent && (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-xl border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
                >
                  <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5 text-slate-400" />
                  Filter
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-72 rounded-xl p-4">
                {filterContent}
              </PopoverContent>
            </Popover>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Sort By Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-xl border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <ArrowUpDown className="mr-1.5 h-3.5 w-3.5 text-slate-400" />
                Sort By: <span className="ml-1 font-semibold">{sortBy === "latest" ? "Latest" : columns.find((c) => c.key === sortBy)?.header}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 rounded-xl">
              <DropdownMenuItem onClick={() => setSortBy("latest")}>
                Latest
              </DropdownMenuItem>
              {columns
                .filter((c) => c.sortable && c.sortValue)
                .map((c) => (
                  <DropdownMenuItem
                    key={c.key}
                    onClick={() => {
                      if (sortBy === c.key) {
                        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
                      } else {
                        setSortBy(c.key);
                        setSortDir("asc");
                      }
                    }}
                  >
                    {c.header}
                  </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Column Visibility Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-xl border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
              >
                <Columns3 className="mr-1.5 h-3.5 w-3.5 text-slate-400" />
                Column
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl">
              <DropdownMenuLabel className="text-xs">Toggle Columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {columns.map((c) => (
                <DropdownMenuCheckboxItem
                  key={c.key}
                  checked={!hiddenCols.has(c.key)}
                  onCheckedChange={() => toggleCol(c.key)}
                >
                  {c.header}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* White Rounded Data Table Card */}
      <Card className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/90 text-[11px] font-semibold text-slate-600">
              <tr>
                <th className="w-10 px-4 py-3">
                  <Checkbox checked={allSelected} onCheckedChange={toggleAll} />
                </th>
                {visibleColumns.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => {
                      if (!col.sortable || !col.sortValue) return;
                      if (sortBy === col.key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
                      else {
                        setSortBy(col.key);
                        setSortDir("asc");
                      }
                    }}
                    className={`px-4 py-3 whitespace-nowrap ${
                      col.sortable ? "cursor-pointer select-none hover:text-slate-900" : ""
                    } ${
                      col.align === "right"
                        ? "text-right"
                        : col.align === "center"
                        ? "text-center"
                        : "text-left"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.header}
                      {col.sortable && <ArrowUpDown className="h-3 w-3 text-slate-400" />}
                    </span>
                  </th>
                ))}
                {renderActions && (
                  <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={visibleColumns.length + 2} className="px-4 py-4">
                      <div className="h-5 animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : sortedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleColumns.length + 2}
                    className="px-4 py-12 text-center text-xs text-slate-400"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                sortedRows.map((row) => {
                  const id = rowKey(row);
                  const checked = selectedIds.has(id);
                  return (
                    <tr
                      key={id}
                      className={`transition-colors hover:bg-slate-50/70 ${
                        checked ? "bg-indigo-50/30" : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <Checkbox checked={checked} onCheckedChange={() => toggleRow(id)} />
                      </td>
                      {visibleColumns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-4 py-3 text-slate-700 ${
                            col.align === "right"
                              ? "text-right"
                              : col.align === "center"
                              ? "text-center"
                              : "text-left"
                          }`}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                      {renderActions && (
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {renderActions(row)}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {footer && (
          <div className="border-t border-slate-100 px-4 py-3">{footer}</div>
        )}
      </Card>
    </div>
  );
}

