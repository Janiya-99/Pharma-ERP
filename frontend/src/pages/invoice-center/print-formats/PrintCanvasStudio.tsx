import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Copy,
  Eye,
  FileText,
  Grid,
  Heading1,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Minus,
  PenTool,
  Plus,
  Printer,
  QrCode,
  Redo2,
  Save,
  Settings2,
  Sparkles,
  Table2,
  Trash2,
  Type,
  Undo2,
  Variable,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  type CanvasBlock,
  type CanvasBlockType,
  type CanvasSchema,
  MERGE_VARIABLE_GROUPS,
  buildDocumentMergeContext,
  createDefaultCanvasSchema,
  getPageDimensions,
  mergeTemplateVariables,
} from "./PrintCanvasTypes";
import { invoiceCenterApi } from "../../../api/invoiceCenterApi";
import { InlineWordTextBlock, WordFormattingRibbon } from "./WordRichTextEditor";
import { documentTypes, paperSizes, themePresets } from "./printFormatDefaults";
import { confirmAction, notifyInfo, notifySuccess } from "../../../utils/alerts";

const MM_TO_PX = 3.7795275591;

type LeftTab = "elements" | "templates" | "variables" | "page";

interface PrintCanvasStudioProps {
  initialName: string;
  initialDocType: string;
  initialSchema: CanvasSchema;
  initialIsDefault: boolean;
  initialIsActive: boolean;
  company?: Record<string, any> | null;
  branch?: Record<string, any> | null;
  isSaving: boolean;
  onBack: () => void;
  onSave: (payload: {
    format_name: string;
    document_type: string;
    paper_size: string;
    orientation: "portrait" | "landscape";
    primary_color: string;
    font_family: string;
    is_default: boolean;
    is_active: boolean;
    canvas_schema: CanvasSchema;
  }) => Promise<void>;
}

export const PrintCanvasStudio: React.FC<PrintCanvasStudioProps> = ({
  initialName,
  initialDocType,
  initialSchema,
  initialIsDefault,
  initialIsActive,
  company,
  branch,
  isSaving,
  onBack,
  onSave,
}) => {
  const [formatName, setFormatName] = useState(initialName || "Modern Business Invoice");
  const [documentType, setDocumentType] = useState(initialDocType || "sales_invoice");
  const [isDefault, setIsDefault] = useState(initialIsDefault);
  const [isActive, setIsActive] = useState(initialIsActive);
  const [primaryColor, setPrimaryColor] = useState("#4F46E5");
  const [fontFamily, setFontFamily] = useState("Inter");

  const [schema, setSchema] = useState<CanvasSchema>(initialSchema);
  const [history, setHistory] = useState<CanvasSchema[]>([]);
  const [future, setFuture] = useState<CanvasSchema[]>([]);

  const [leftTab, setLeftTab] = useState<LeftTab>("elements");
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(0.72);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [previewMerged, setPreviewMerged] = useState<boolean>(true);
  const [createdInvoices, setCreatedInvoices] = useState<any[]>([]);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>("");
  const [activeInvoiceDoc, setActiveInvoiceDoc] = useState<any | null>(null);

  useEffect(() => {
    invoiceCenterApi
      .getSalesInvoices({ limit: 15 })
      .then((res) => {
        const list = res.data?.data?.items || res.data?.data || [];
        if (Array.isArray(list) && list.length > 0) {
          setCreatedInvoices(list);
          setSelectedInvoiceId(String(list[0].id));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedInvoiceId) {
      setActiveInvoiceDoc(null);
      return;
    }
    invoiceCenterApi
      .getSalesInvoiceById(selectedInvoiceId)
      .then((res) => {
        setActiveInvoiceDoc(res.data?.data || res.data || null);
      })
      .catch(() => {});
  }, [selectedInvoiceId]);

  const { mergeData: liveMergeData, lineItems: liveLineItems } = useMemo(
    () => buildDocumentMergeContext(activeInvoiceDoc, company, branch),
    [activeInvoiceDoc, company, branch]
  );

  const dragStateRef = useRef<{
    mode: "move" | "resize";
    blockId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const page = schema.pages[0] || { page_number: 1, blocks: [] };
  const selectedBlock = useMemo(
    () => page.blocks.find((b) => b.id === selectedBlockId) || null,
    [page.blocks, selectedBlockId]
  );

  const commitSchema = useCallback((updater: (prev: CanvasSchema) => CanvasSchema) => {
    setSchema((prev) => {
      const next = updater(prev);
      setHistory((h) => [...h.slice(-24), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [schema, ...f]);
    setSchema(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, schema]);
    setSchema(next);
  };

  const updateBlock = useCallback(
    (blockId: string, patch: Partial<CanvasBlock>, recordHistory = true) => {
      const apply = (prev: CanvasSchema): CanvasSchema => ({
        ...prev,
        pages: prev.pages.map((p, idx) =>
          idx === 0
            ? {
                ...p,
                blocks: p.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
              }
            : p
        ),
      });
      if (recordHistory) {
        commitSchema(apply);
      } else {
        setSchema(apply);
      }
    },
    [commitSchema]
  );

  const updateBlockStyle = (
    blockId: string,
    stylePatch: Partial<CanvasBlock["style"]>
  ) => {
    if (!selectedBlock) return;
    updateBlock(blockId, {
      style: { ...selectedBlock.style, ...stylePatch },
    });
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st) return;
      const dxMm = (e.clientX - st.startX) / (MM_TO_PX * zoom);
      const dyMm = (e.clientY - st.startY) / (MM_TO_PX * zoom);
      const snap = showGrid ? schema.snap_grid_mm || 5 : 1;
      const snapVal = (v: number) => Math.round(v / snap) * snap;

      if (st.mode === "move") {
        const nextX = Math.max(0, Math.min(schema.page_width_mm - st.origW, snapVal(st.origX + dxMm)));
        const nextY = Math.max(0, Math.min(schema.page_height_mm - st.origH, snapVal(st.origY + dyMm)));
        updateBlock(st.blockId, { x_mm: nextX, y_mm: nextY }, false);
      } else {
        const nextW = Math.max(12, Math.min(schema.page_width_mm - st.origX, snapVal(st.origW + dxMm)));
        const nextH = Math.max(2, Math.min(schema.page_height_mm - st.origY, snapVal(st.origH + dyMm)));
        updateBlock(st.blockId, { width_mm: nextW, height_mm: nextH }, false);
      }
    };

    const onPointerUp = () => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [zoom, showGrid, schema.snap_grid_mm, schema.page_width_mm, schema.page_height_mm, updateBlock]);

  const addBlock = (type: CanvasBlockType, presetTitle?: string, presetHtml?: string) => {
    const id = `blk-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const maxZ = page.blocks.reduce((m, b) => Math.max(m, b.z_index), 1);

    const defaults: Record<CanvasBlockType, Partial<CanvasBlock>> = {
      rich_text: {
        label: presetTitle || "Text Block",
        width_mm: 80,
        height_mm: 18,
        content: presetHtml || `<div style="font-size:10pt;">Double-click to edit text...</div>`,
      },
      data_table: {
        label: "Line Items Table",
        width_mm: Math.max(schema.page_width_mm - 24, 60),
        height_mm: 75,
        content: "line_items",
        columns: [
          { field: "line_no", label: "#", width_percent: 10, align: "center" },
          { field: "product_name", label: "Description", width_percent: 45, align: "left" },
          { field: "quantity", label: "Qty", width_percent: 15, align: "right" },
          { field: "unit_price", label: "Unit Price", width_percent: 15, align: "right" },
          { field: "line_total", label: "Total", width_percent: 15, align: "right" },
        ],
      },
      key_value_grid: {
        label: "Details Grid",
        width_mm: 75,
        height_mm: 26,
        content: "Doc Date|{{doc.date}}\nDue Date|{{doc.due_date}}\nReference|{{doc.reference}}",
      },
      image_logo: {
        label: "Company Logo",
        width_mm: 32,
        height_mm: 22,
        content: (company?.company_code || "LOGO").toUpperCase(),
      },
      signature_box: {
        label: "Signature Box",
        width_mm: 60,
        height_mm: 22,
        content: "Authorized Signature",
      },
      shape_divider: {
        label: "Divider Line",
        width_mm: Math.max(schema.page_width_mm - 24, 60),
        height_mm: 2,
        content: "",
      },
      qr_code: {
        label: "QR Verification",
        width_mm: 24,
        height_mm: 24,
        content: "{{doc.number}}",
      },
    };

    const d = defaults[type];
    const newBlock: CanvasBlock = {
      id,
      type,
      label: d.label || "Element",
      x_mm: 16,
      y_mm: 24,
      width_mm: d.width_mm || 60,
      height_mm: d.height_mm || 20,
      z_index: maxZ + 1,
      content: d.content ?? "",
      columns: d.columns,
      style: {
        font_size_pt: 10,
        font_family: fontFamily,
        font_weight: "normal",
        text_align: "left",
        color: type === "image_logo" ? "#ffffff" : "#0f172a",
        background_color:
          type === "image_logo" || type === "shape_divider" ? primaryColor : "transparent",
        border_width_px: type === "data_table" || type === "key_value_grid" || type === "qr_code" ? 1 : 0,
        border_color: "#cbd5e1",
        border_radius_px: 4,
        padding_mm: type === "shape_divider" ? 0 : 2,
        line_height: 1.4,
        opacity: 1,
      },
    };

    commitSchema((prev) => ({
      ...prev,
      pages: prev.pages.map((p, idx) =>
        idx === 0 ? { ...p, blocks: [...p.blocks, newBlock] } : p
      ),
    }));
    setSelectedBlockId(id);
    if (type === "rich_text") {
      setPreviewMerged(false);
      setEditingBlockId(id);
    }
    notifyInfo(`Added ${newBlock.label} to canvas`);
  };

  const handleDeleteBlock = async (block: CanvasBlock) => {
    const ok = await confirmAction({
      title: `Remove "${block.label}"?`,
      text: "This element will be removed from the template canvas.",
      confirmText: "Yes, Remove",
      cancelText: "Keep Element",
      variant: "danger",
    });
    if (!ok) return;

    commitSchema((prev) => ({
      ...prev,
      pages: prev.pages.map((p, idx) =>
        idx === 0 ? { ...p, blocks: p.blocks.filter((b) => b.id !== block.id) } : p
      ),
    }));
    if (selectedBlockId === block.id) setSelectedBlockId(null);
    if (editingBlockId === block.id) setEditingBlockId(null);
    notifySuccess(`Removed "${block.label}"`);
  };

  const handleDuplicateBlock = (block: CanvasBlock) => {
    const copy: CanvasBlock = {
      ...block,
      id: `blk-${Date.now()}`,
      label: `${block.label} (Copy)`,
      x_mm: Math.min(schema.page_width_mm - block.width_mm, block.x_mm + 6),
      y_mm: Math.min(schema.page_height_mm - block.height_mm, block.y_mm + 6),
      z_index: block.z_index + 1,
    };
    commitSchema((prev) => ({
      ...prev,
      pages: prev.pages.map((p, idx) =>
        idx === 0 ? { ...p, blocks: [...p.blocks, copy] } : p
      ),
    }));
    setSelectedBlockId(copy.id);
    notifySuccess("Element duplicated");
  };

  const handleApplyPreset = async (presetName: string, color: string, paper = "A4") => {
    const ok = await confirmAction({
      title: `Apply "${presetName}" Preset?`,
      text: "This will replace your current canvas layout with the selected Canva starter design.",
      confirmText: "Yes, Apply Preset",
      cancelText: "Keep Current Design",
      variant: "warning",
    });
    if (!ok) return;

    setPrimaryColor(color);
    const fresh = createDefaultCanvasSchema(
      documentType,
      paper,
      schema.orientation,
      color,
      fontFamily
    );
    commitSchema(() => fresh);
    setSelectedBlockId(null);
    setEditingBlockId(null);
    notifySuccess(`Applied ${presetName} layout`);
  };

  const handleExecWordCommand = (cmd: string, val?: string) => {
    document.execCommand(cmd, false, val);
  };

  const handleInsertVariable = (token: string) => {
    if (editingBlockId) {
      document.execCommand("insertText", false, token);
      return;
    }
    if (selectedBlock && selectedBlock.type === "rich_text") {
      updateBlock(selectedBlock.id, {
        content: `${selectedBlock.content} <span>${token}</span>`,
      });
      notifySuccess(`Inserted ${token}`);
      return;
    }
    addBlock("rich_text", "Variable Field", `<div style="font-size:10pt;">${token}</div>`);
  };

  const handlePaperChange = (paperSize: string, orientation: "portrait" | "landscape") => {
    const dims = getPageDimensions(paperSize, orientation);
    commitSchema((prev) => ({
      ...prev,
      paper_size: paperSize,
      orientation,
      page_width_mm: dims.width,
      page_height_mm: dims.height,
    }));
  };

  const handleSaveClick = async () => {
    if (!formatName.trim()) {
      notifyInfo("Please enter a template name first.");
      return;
    }
    const ok = await confirmAction({
      title: `Save "${formatName}"?`,
      text: "Your visual layout, typography, and field placements will be saved for printing.",
      confirmText: "Yes, Save Template",
      cancelText: "Continue Editing",
      variant: "primary",
    });
    if (!ok) return;

    await onSave({
      format_name: formatName.trim(),
      document_type: documentType,
      paper_size: schema.paper_size,
      orientation: schema.orientation,
      primary_color: primaryColor,
      font_family: fontFamily,
      is_default: isDefault,
      is_active: isActive,
      canvas_schema: schema,
    });
  };

  const pageWidthPx = schema.page_width_mm * MM_TO_PX;
  const pageHeightPx = schema.page_height_mm * MM_TO_PX;

  const renderBlockContent = (block: CanvasBlock, forceMerged: boolean, isEditing: boolean) => {
    const renderedHtml = forceMerged
      ? mergeTemplateVariables(block.content, liveMergeData)
      : block.content;

    if (block.type === "rich_text") {
      return (
        <InlineWordTextBlock
          html={renderedHtml}
          isEditing={isEditing}
          style={{
            fontFamily: block.style.font_family,
            fontSize: `${block.style.font_size_pt}pt`,
            textAlign: block.style.text_align,
            lineHeight: block.style.line_height,
          }}
          onChange={(nextHtml) => updateBlock(block.id, { content: nextHtml }, false)}
          onBlur={() => setEditingBlockId(null)}
        />
      );
    }

    if (block.type === "image_logo") {
      return (
        <div className="w-full h-full flex items-center justify-center font-bold tracking-wider text-xs">
          <Sparkles className="h-4 w-4 mr-1.5" />
          <span>{company?.company_code || block.content}</span>
        </div>
      );
    }

    if (block.type === "shape_divider") {
      return <div className="w-full h-full" />;
    }

    if (block.type === "qr_code") {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1">
          <QrCode className="h-10 w-10 text-slate-800" />
          <span className="text-[8px] font-mono text-slate-500">
            {forceMerged ? mergeTemplateVariables(block.content, liveMergeData) : block.content}
          </span>
        </div>
      );
    }

    if (block.type === "signature_box") {
      return (
        <div className="w-full h-full flex flex-col justify-end items-center pb-1">
          <div className="w-4/5 border-t border-slate-400 pt-1 text-center text-[9pt] font-semibold">
            {block.content}
          </div>
        </div>
      );
    }

    if (block.type === "key_value_grid") {
      return (
        <div className="w-full h-full flex flex-col justify-center gap-1 text-[8.5pt]">
          {renderedHtml.split("\n").map((row, idx) => {
            const [k, v] = row.split("|");
            return (
              <div key={idx} className="flex justify-between gap-2">
                <span className="font-semibold text-slate-500">{k}</span>
                <span className="font-medium text-slate-900">{v}</span>
              </div>
            );
          })}
        </div>
      );
    }

    if (block.type === "data_table") {
      return (
        <div className="w-full h-full overflow-hidden">
          <table className="w-full border-collapse text-[8.5pt]">
            <thead>
              <tr style={{ backgroundColor: primaryColor, color: "#ffffff" }}>
                {(block.columns || []).map((col) => (
                  <th
                    key={col.field}
                    style={{
                      width: `${col.width_percent}%`,
                      textAlign: col.align,
                    }}
                    className="px-2.5 py-2 font-semibold"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(liveLineItems.length > 0
                ? liveLineItems
                : [
                    {
                      line_no: "—",
                      product_name: "No created invoice lines available",
                      quantity: "0",
                      unit_price: "0.00",
                      line_total: "0.00",
                    },
                  ]
              ).map((row, rIdx) => (
                <tr key={rIdx} className="border-b border-slate-200/80">
                  {(block.columns || []).map((col) => (
                    <td
                      key={col.field}
                      style={{ textAlign: col.align }}
                      className="px-2.5 py-2 text-slate-700"
                    >
                      {(row as any)[col.field] || "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-50 overflow-hidden font-sans select-none">
      {/* Dedicated @media print CSS isolation */}
      <style>{`
        @media print {
          @page {
            size: ${schema.paper_size === "Thermal 80mm" ? "80mm 200mm" : `${schema.paper_size} ${schema.orientation}`};
            margin: 0;
          }
          body * {
            visibility: hidden !important;
          }
          #print-export-sheet,
          #print-export-sheet * {
            visibility: visible !important;
          }
          #print-export-sheet {
            display: block !important;
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: ${schema.page_width_mm}mm !important;
            height: ${schema.page_height_mm}mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            z-index: 999999 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {/* Hidden 1:1 Print-Ready Sheet (used by browser Print / Save as PDF) */}
      <div
        id="print-export-sheet"
        className="hidden"
        style={{
          width: `${schema.page_width_mm}mm`,
          height: `${schema.page_height_mm}mm`,
          position: "relative",
          backgroundColor: "#ffffff",
        }}
      >
        {page.blocks.map((block) => (
          <div
            key={`print-${block.id}`}
            style={{
              position: "absolute",
              left: `${block.x_mm}mm`,
              top: `${block.y_mm}mm`,
              width: `${block.width_mm}mm`,
              height: `${block.height_mm}mm`,
              zIndex: block.z_index,
              fontFamily: block.style.font_family,
              fontSize: `${block.style.font_size_pt}pt`,
              fontWeight: block.style.font_weight,
              textAlign: block.style.text_align,
              color: block.style.color,
              backgroundColor: block.style.background_color,
              borderWidth: `${block.style.border_width_px}px`,
              borderStyle: block.style.border_width_px > 0 ? "solid" : "none",
              borderColor: block.style.border_color,
              borderRadius: `${block.style.border_radius_px}px`,
              padding: `${block.style.padding_mm}mm`,
              lineHeight: block.style.line_height,
              opacity: block.style.opacity,
            }}
          >
            {renderBlockContent(block, true, false)}
          </div>
        ))}
      </div>

      {/* 1. Clean Modern Top Studio Bar */}
      <header className="h-14 bg-white px-4 flex items-center justify-between gap-3 shrink-0 border-b border-slate-200/90">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          <input
            type="text"
            value={formatName}
            onChange={(e) => setFormatName(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white w-56 truncate"
            placeholder="Template Name..."
          />

          <select
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            {documentTypes.map((dt) => (
              <option key={dt.value} value={dt.value}>
                {dt.label}
              </option>
            ))}
          </select>

          <select
            value={selectedInvoiceId}
            onChange={(e) => setSelectedInvoiceId(e.target.value)}
            className="bg-indigo-50/70 border border-indigo-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-indigo-700 focus:outline-none focus:border-indigo-500 max-w-[210px] truncate"
            title="Select Created Invoice for Preview & Print"
          >
            {createdInvoices.length === 0 ? (
              <option value="">No created invoices</option>
            ) : (
              createdInvoices.map((inv) => (
                <option key={inv.id} value={String(inv.id)}>
                  {inv.invoice_number} — {inv.customer?.customer_name || "Customer"}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 rounded-xl p-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-40 text-slate-700 cursor-pointer"
              title="Undo"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={future.length === 0}
              className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-40 text-slate-700 cursor-pointer"
              title="Redo"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              showGrid
                ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            }`}
            title="Toggle 5mm Snap Grid"
          >
            <Grid className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Snap Grid</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingBlockId(null);
              setPreviewMerged((p) => !p);
            }}
            className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              previewMerged
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-amber-50 text-amber-700 border border-amber-200"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{previewMerged ? "Live Preview" : "Showing {{Tags}}"}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Print / PDF</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveClick}
            className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60 transition-colors"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{isSaving ? "Saving..." : "Save Template"}</span>
          </button>
        </div>
      </header>

      {/* 2. Word-Style Formatting Ribbon */}
      <WordFormattingRibbon
        fontFamily={selectedBlock?.style.font_family || fontFamily}
        fontSizePt={selectedBlock?.style.font_size_pt || 10}
        textColor={selectedBlock?.style.color || "#0f172a"}
        onFontFamilyChange={(f) => {
          setFontFamily(f);
          if (selectedBlock) updateBlockStyle(selectedBlock.id, { font_family: f });
        }}
        onFontSizeChange={(s) => {
          if (selectedBlock) updateBlockStyle(selectedBlock.id, { font_size_pt: s });
        }}
        onExecCommand={handleExecWordCommand}
        onInsertToken={handleInsertVariable}
      />

      {/* 3. Balanced 3-Pane Studio */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Compact Tool Rail */}
        <aside className="w-16 bg-white text-slate-500 flex flex-col items-center py-3 gap-1.5 shrink-0 border-r border-slate-200">
          {(
            [
              { id: "elements", label: "Elements", icon: Plus },
              { id: "templates", label: "Presets", icon: LayoutTemplate },
              { id: "variables", label: "Fields", icon: Variable },
              { id: "page", label: "Page", icon: Settings2 },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLeftTab(tab.id)}
              className={`w-12 py-2.5 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold transition-all cursor-pointer ${
                leftTab === tab.id
                  ? "bg-indigo-50 text-indigo-600"
                  : "hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </aside>

        {/* Left Drawer */}
        <div className="w-60 bg-white border-r border-slate-200 overflow-y-auto p-3.5 shrink-0">
          {leftTab === "elements" && (
            <div className="space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Add Elements
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    addBlock("rich_text", "Heading", `<div style="font-size:16pt;font-weight:800;">Heading Title</div>`)
                  }
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 flex flex-col items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Heading1 className="h-4 w-4 text-indigo-600" />
                  <span>Heading</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("rich_text", "Paragraph")}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 flex flex-col items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Type className="h-4 w-4 text-indigo-600" />
                  <span>Text Box</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("data_table")}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 flex flex-col items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Table2 className="h-4 w-4 text-indigo-600" />
                  <span>Items Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("key_value_grid")}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 flex flex-col items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <FileText className="h-4 w-4 text-indigo-600" />
                  <span>Key-Value</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("image_logo")}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 flex flex-col items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <ImageIcon className="h-4 w-4 text-indigo-600" />
                  <span>Logo Box</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("signature_box")}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 flex flex-col items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <PenTool className="h-4 w-4 text-indigo-600" />
                  <span>Signature</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("shape_divider")}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 flex flex-col items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Minus className="h-4 w-4 text-indigo-600" />
                  <span>Divider</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("qr_code")}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 flex flex-col items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <QrCode className="h-4 w-4 text-indigo-600" />
                  <span>QR Code</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed pt-2">
                Drag elements anywhere on the page. Double-click any text box to edit it inline like Microsoft Word.
              </p>
            </div>
          )}

          {leftTab === "templates" && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Starter Presets
              </p>
              {themePresets.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() =>
                    handleApplyPreset(
                      preset.name,
                      preset.color,
                      preset.name.includes("Thermal") ? "Thermal 80mm" : "A4"
                    )
                  }
                  className="w-full p-3 rounded-xl border border-slate-200 hover:border-indigo-400 text-left transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600">
                      {preset.name}
                    </span>
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-slate-200"
                      style={{ backgroundColor: preset.color }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {preset.name.includes("Thermal") ? "80mm POS receipt layout" : "Full A4 business layout"}
                  </p>
                </button>
              ))}
            </div>
          )}

          {leftTab === "variables" && (
            <div className="space-y-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Insert Data Fields
              </p>
              {MERGE_VARIABLE_GROUPS.map((grp) => (
                <div key={grp.group} className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-600">{grp.group}</p>
                  <div className="flex flex-wrap gap-1">
                    {grp.items.map((item) => (
                      <button
                        key={item.token}
                        type="button"
                        onClick={() => handleInsertVariable(item.token)}
                        className="px-2 py-1 rounded-lg bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-[11px] font-medium border border-slate-200 cursor-pointer"
                        title={item.token}
                      >
                        + {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {leftTab === "page" && (
            <div className="space-y-4 text-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Page & Print Setup
              </p>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Paper Size</label>
                <select
                  value={schema.paper_size}
                  onChange={(e) => handlePaperChange(e.target.value, schema.orientation)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50"
                >
                  {paperSizes.map((ps) => (
                    <option key={ps} value={ps}>
                      {ps}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Orientation</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["portrait", "landscape"] as const).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => handlePaperChange(schema.paper_size, ori)}
                      className={`h-9 rounded-lg border font-semibold capitalize cursor-pointer ${
                        schema.orientation === ori
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-600 border-slate-200"
                      }`}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Brand Accent Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-9 w-12 rounded border border-slate-200 cursor-pointer"
                  />
                  <span className="font-mono text-slate-600">{primaryColor}</span>
                </div>
              </div>
              <label className="flex items-center justify-between pt-2 border-t border-slate-100 cursor-pointer">
                <span className="font-medium text-slate-700">Set as Default Template</span>
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-medium text-slate-700">Template Active</span>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
            </div>
          )}
        </div>

        {/* Center Recessed Canvas Well */}
        <div
          className="flex-1 overflow-auto bg-slate-100/90 p-6 flex flex-col items-center relative"
          onClick={() => {
            setSelectedBlockId(null);
            setEditingBlockId(null);
          }}
        >
          {/* Floating Zoom Pill */}
          <div
            className="sticky top-0 z-30 mb-4 flex items-center gap-2 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-full px-3.5 py-1 shadow-xs text-xs font-semibold text-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.08).toFixed(2))))}
              className="p-1 hover:bg-slate-100 rounded-full cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-11 text-center">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.08).toFixed(2))))}
              className="p-1 hover:bg-slate-100 rounded-full cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <span className="text-slate-400 pl-2 border-l border-slate-200">
              {schema.paper_size} • {schema.page_width_mm}×{schema.page_height_mm}mm
            </span>
          </div>

          {/* Paper Sheet */}
          <div
            style={{
              width: pageWidthPx * zoom,
              height: pageHeightPx * zoom,
            }}
            className="relative bg-white shadow-xl rounded-xs border border-slate-200 shrink-0 mb-8"
          >
            <div
              style={{
                width: pageWidthPx,
                height: pageHeightPx,
                transform: `scale(${zoom})`,
                transformOrigin: "top left",
                backgroundImage: showGrid
                  ? `radial-gradient(#cbd5e1 1px, transparent 1px)`
                  : undefined,
                backgroundSize: showGrid ? `${5 * MM_TO_PX}px ${5 * MM_TO_PX}px` : undefined,
              }}
              className="relative overflow-hidden"
            >
              {page.blocks.map((block) => {
                const isSelected = block.id === selectedBlockId;
                const isEditing = block.id === editingBlockId;
                const leftPx = block.x_mm * MM_TO_PX;
                const topPx = block.y_mm * MM_TO_PX;
                const widthPx = block.width_mm * MM_TO_PX;
                const heightPx = block.height_mm * MM_TO_PX;

                return (
                  <div
                    key={block.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedBlockId(block.id);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (block.type === "rich_text") {
                        setPreviewMerged(false);
                        setSelectedBlockId(block.id);
                        setEditingBlockId(block.id);
                      }
                    }}
                    onPointerDown={(e) => {
                      if (isEditing) return;
                      e.stopPropagation();
                      setSelectedBlockId(block.id);
                      dragStateRef.current = {
                        mode: "move",
                        blockId: block.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: block.x_mm,
                        origY: block.y_mm,
                        origW: block.width_mm,
                        origH: block.height_mm,
                      };
                    }}
                    style={{
                      position: "absolute",
                      left: leftPx,
                      top: topPx,
                      width: widthPx,
                      height: heightPx,
                      zIndex: block.z_index,
                      fontFamily: block.style.font_family,
                      fontSize: `${block.style.font_size_pt}pt`,
                      fontWeight: block.style.font_weight,
                      textAlign: block.style.text_align,
                      color: block.style.color,
                      backgroundColor: block.style.background_color,
                      borderWidth: `${block.style.border_width_px}px`,
                      borderStyle: block.style.border_width_px > 0 ? "solid" : "none",
                      borderColor: block.style.border_color,
                      borderRadius: `${block.style.border_radius_px}px`,
                      padding: `${block.style.padding_mm * MM_TO_PX}px`,
                      lineHeight: block.style.line_height,
                      opacity: block.style.opacity,
                    }}
                    className={`group transition-shadow ${
                      isSelected
                        ? "ring-2 ring-indigo-500 shadow-sm cursor-move"
                        : "hover:ring-1 hover:ring-indigo-300 cursor-pointer"
                    }`}
                  >
                    {renderBlockContent(block, previewMerged && !isEditing, isEditing)}

                    {isSelected && !isEditing && (
                      <div
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          dragStateRef.current = {
                            mode: "resize",
                            blockId: block.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: block.x_mm,
                            origY: block.y_mm,
                            origW: block.width_mm,
                            origH: block.height_mm,
                          };
                        }}
                        className="absolute -right-1.5 -bottom-1.5 h-3.5 w-3.5 rounded-full bg-indigo-600 border-2 border-white shadow cursor-nwse-resize"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Properties Inspector */}
        <aside className="w-64 bg-white border-l border-slate-200 overflow-y-auto p-4 shrink-0">
          {!selectedBlock ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
                <Layers className="h-6 w-6 mx-auto mb-2 text-indigo-500" />
                <p className="text-xs font-semibold text-slate-800">Canvas Inspector</p>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Click any element on the sheet to adjust position, size, borders, or columns.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Layers ({page.blocks.length})
                </p>
                <div className="space-y-1">
                  {page.blocks.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBlockId(b.id)}
                      className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center justify-between cursor-pointer"
                    >
                      <span className="truncate">{b.label}</span>
                      <span className="text-[10px] text-slate-400">{b.type}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="font-bold text-slate-800 truncate">{selectedBlock.label}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleDuplicateBlock(selectedBlock)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                    title="Duplicate"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBlock(selectedBlock)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer"
                    title="Delete Element"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">X (mm)</label>
                  <input
                    type="number"
                    value={selectedBlock.x_mm}
                    onChange={(e) => updateBlock(selectedBlock.id, { x_mm: Number(e.target.value) })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Y (mm)</label>
                  <input
                    type="number"
                    value={selectedBlock.y_mm}
                    onChange={(e) => updateBlock(selectedBlock.id, { y_mm: Number(e.target.value) })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Width (mm)</label>
                  <input
                    type="number"
                    value={selectedBlock.width_mm}
                    onChange={(e) => updateBlock(selectedBlock.id, { width_mm: Number(e.target.value) })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Height (mm)</label>
                  <input
                    type="number"
                    value={selectedBlock.height_mm}
                    onChange={(e) => updateBlock(selectedBlock.id, { height_mm: Number(e.target.value) })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <p className="font-bold text-slate-700">Appearance</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Background</label>
                    <input
                      type="color"
                      value={
                        selectedBlock.style.background_color.startsWith("#")
                          ? selectedBlock.style.background_color
                          : "#ffffff"
                      }
                      onChange={(e) =>
                        updateBlockStyle(selectedBlock.id, { background_color: e.target.value })
                      }
                      className="h-8 w-full rounded border border-slate-200 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Border Color</label>
                    <input
                      type="color"
                      value={
                        selectedBlock.style.border_color.startsWith("#")
                          ? selectedBlock.style.border_color
                          : "#cbd5e1"
                      }
                      onChange={(e) =>
                        updateBlockStyle(selectedBlock.id, { border_color: e.target.value })
                      }
                      className="h-8 w-full rounded border border-slate-200 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Border (px)</label>
                    <input
                      type="number"
                      min={0}
                      max={8}
                      value={selectedBlock.style.border_width_px}
                      onChange={(e) =>
                        updateBlockStyle(selectedBlock.id, { border_width_px: Number(e.target.value) })
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Radius (px)</label>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      value={selectedBlock.style.border_radius_px}
                      onChange={(e) =>
                        updateBlockStyle(selectedBlock.id, { border_radius_px: Number(e.target.value) })
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>
              </div>

              {(selectedBlock.type === "key_value_grid" || selectedBlock.type === "signature_box") && (
                <div className="pt-2 border-t border-slate-100">
                  <label className="block font-bold text-slate-700 mb-1">
                    {selectedBlock.type === "key_value_grid" ? "Rows (Label|Value per line)" : "Signature Label"}
                  </label>
                  <textarea
                    rows={4}
                    value={selectedBlock.content}
                    onChange={(e) => updateBlock(selectedBlock.id, { content: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-200 font-mono text-[11px]"
                  />
                </div>
              )}

              {selectedBlock.type === "data_table" && selectedBlock.columns && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <p className="font-bold text-slate-700">Table Columns</p>
                  {selectedBlock.columns.map((col, idx) => (
                    <div key={col.field} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={col.label}
                        onChange={(e) => {
                          const nextCols = [...(selectedBlock.columns || [])];
                          nextCols[idx] = { ...col, label: e.target.value };
                          updateBlock(selectedBlock.id, { columns: nextCols });
                        }}
                        className="flex-1 h-7 px-2 rounded border border-slate-200 text-[11px]"
                      />
                      <select
                        value={col.align}
                        onChange={(e) => {
                          const nextCols = [...(selectedBlock.columns || [])];
                          nextCols[idx] = {
                            ...col,
                            align: e.target.value as "left" | "center" | "right",
                          };
                          updateBlock(selectedBlock.id, { columns: nextCols });
                        }}
                        className="h-7 px-1 rounded border border-slate-200 text-[11px]"
                      >
                        <option value="left">L</option>
                        <option value="center">C</option>
                        <option value="right">R</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
