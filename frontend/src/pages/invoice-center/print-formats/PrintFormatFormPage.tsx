import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../../auth/AuthContext";
import { invoiceCenterApi } from "../../../api/invoiceCenterApi";
import type { InvoicePrintFormat } from "../../../types/invoice-center";
import { PrintCanvasStudio } from "./PrintCanvasStudio";
import {
  type CanvasSchema,
  createDefaultCanvasSchema,
} from "./PrintCanvasTypes";
import {
  createDefaultPrintFormat,
  getDefaultPrintFields,
} from "./printFormatDefaults";
import { notifyError, notifySuccess } from "../../../utils/alerts";

export const PrintFormatFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const { activeBranch, company } = useAuth();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [loadedFormat, setLoadedFormat] = useState<InvoicePrintFormat | null>(null);

  const queryParams = new URLSearchParams(location.search);
  const initialDocType = queryParams.get("document_type") || "sales_invoice";

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    invoiceCenterApi
      .getPrintFormatById(id)
      .then((res) => {
        setLoadedFormat(res.data || null);
      })
      .catch(() => {
        notifyError("Failed to load print template");
        navigate("/invoice-center/settings/print-formats");
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-100">
        <div className="space-y-3 text-center">
          <div className="h-10 w-10 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-600">Loading Canva Print Studio...</p>
        </div>
      </div>
    );
  }

  let initialSchema: CanvasSchema;
  if (loadedFormat?.canvas_schema) {
    try {
      initialSchema = JSON.parse(loadedFormat.canvas_schema) as CanvasSchema;
    } catch {
      initialSchema = createDefaultCanvasSchema(
        loadedFormat.document_type,
        loadedFormat.paper_size,
        loadedFormat.orientation,
        loadedFormat.primary_color,
        loadedFormat.font_family,
        loadedFormat.fields
      );
    }
  } else if (loadedFormat) {
    initialSchema = createDefaultCanvasSchema(
      loadedFormat.document_type,
      loadedFormat.paper_size,
      loadedFormat.orientation,
      loadedFormat.primary_color,
      loadedFormat.font_family,
      loadedFormat.fields
    );
  } else {
    initialSchema = createDefaultCanvasSchema(initialDocType, "A4", "portrait", "#4F46E5", "Inter");
  }

  const handleSave = async (studioData: {
    format_name: string;
    document_type: string;
    paper_size: string;
    orientation: "portrait" | "landscape";
    primary_color: string;
    font_family: string;
    is_default: boolean;
    is_active: boolean;
    canvas_schema: CanvasSchema;
  }) => {
    try {
      setSaving(true);
      const base = loadedFormat || createDefaultPrintFormat(studioData.document_type, activeBranch?.id);
      const payload: InvoicePrintFormat = {
        ...base,
        format_name: studioData.format_name,
        document_type: studioData.document_type,
        paper_size: studioData.paper_size,
        orientation: studioData.orientation,
        primary_color: studioData.primary_color,
        font_family: studioData.font_family,
        is_default: studioData.is_default,
        is_active: studioData.is_active,
        canvas_schema: JSON.stringify(studioData.canvas_schema),
        fields:
          base.fields && base.fields.length > 0
            ? base.fields
            : getDefaultPrintFields(studioData.document_type),
      };

      const res =
        isEdit && id
          ? await invoiceCenterApi.updatePrintFormat(id, payload)
          : await invoiceCenterApi.createPrintFormat(payload);

      notifySuccess(isEdit ? "Print template updated!" : "Print template created!");
      const savedId = res.data?.id || id;
      if (savedId) {
        navigate(`/invoice-center/settings/print-formats/${savedId}/preview`);
      } else {
        navigate("/invoice-center/settings/print-formats");
      }
    } catch (err: any) {
      notifyError(err?.response?.data?.message || "Failed to save print template");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PrintCanvasStudio
      initialName={loadedFormat?.format_name || "Modern Business Invoice"}
      initialDocType={loadedFormat?.document_type || initialDocType}
      initialSchema={initialSchema}
      initialIsDefault={loadedFormat?.is_default ?? false}
      initialIsActive={loadedFormat?.is_active ?? true}
      company={company}
      branch={activeBranch}
      isSaving={saving}
      onBack={() => navigate("/invoice-center/settings/print-formats")}
      onSave={handleSave}
    />
  );
};
