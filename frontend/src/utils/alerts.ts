import Swal, { type SweetAlertIcon } from "sweetalert2";
import { toast } from "sonner";

export type AlertTheme = "light" | "dark";
export type ConfirmVariant = "danger" | "warning" | "primary" | "success";

export interface ConfirmActionOptions {
  title: string;
  text: string;
  confirmText: string;
  cancelText?: string;
  variant?: ConfirmVariant;
  icon?: SweetAlertIcon;
  theme?: AlertTheme;
}

const VARIANT_COLORS: Record<ConfirmVariant, { confirm: string; icon: SweetAlertIcon }> = {
  danger: { confirm: "#dc2626", icon: "warning" },
  warning: { confirm: "#d97706", icon: "warning" },
  primary: { confirm: "#4f46e5", icon: "question" },
  success: { confirm: "#059669", icon: "question" },
};

/**
 * Displays a SweetAlert2 confirmation modal following UI/UX safety guidelines
 * (explicit verb-based buttons, clear outcome copy, de-emphasized cancel).
 */
export async function confirmAction({
  title,
  text,
  confirmText,
  cancelText = "Keep as is",
  variant = "primary",
  icon,
  theme = "light",
}: ConfirmActionOptions): Promise<boolean> {
  const isDark = theme === "dark";
  const style = VARIANT_COLORS[variant];

  const result = await Swal.fire({
    title,
    text,
    icon: icon ?? style.icon,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: style.confirm,
    cancelButtonColor: isDark ? "#334155" : "#e2e8f0",
    reverseButtons: true,
    focusCancel: variant === "danger",
    background: isDark ? "#0f172a" : "#ffffff",
    color: isDark ? "#f8fafc" : "#0f172a",
    customClass: {
      popup: isDark
        ? "rounded-2xl border border-slate-800 shadow-2xl"
        : "rounded-2xl border border-slate-200 shadow-xl",
      title: "text-lg font-semibold",
      htmlContainer: isDark ? "text-sm text-slate-300" : "text-sm text-slate-600",
      confirmButton: "rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm",
      cancelButton: isDark
        ? "rounded-xl px-4 py-2.5 text-sm font-medium text-slate-200"
        : "rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700",
    },
  });

  return result.isConfirmed;
}

/**
 * Displays a SweetAlert2 modal with a text/number input for actions that require a reason or value.
 */
export async function promptAction({
  title,
  text,
  inputLabel,
  inputPlaceholder = "",
  inputValue = "",
  confirmText = "Apply",
  cancelText = "Cancel",
  theme = "light",
}: {
  title: string;
  text?: string;
  inputLabel?: string;
  inputPlaceholder?: string;
  inputValue?: string;
  confirmText?: string;
  cancelText?: string;
  theme?: AlertTheme;
}): Promise<string | null> {
  const isDark = theme === "dark";
  const result = await Swal.fire({
    title,
    text,
    input: "text",
    inputLabel,
    inputPlaceholder,
    inputValue,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: "#4f46e5",
    cancelButtonColor: isDark ? "#334155" : "#e2e8f0",
    reverseButtons: true,
    background: isDark ? "#0f172a" : "#ffffff",
    color: isDark ? "#f8fafc" : "#0f172a",
    inputValidator: (value) => {
      if (!value || !value.trim()) {
        return "Please enter a value before continuing.";
      }
      return null;
    },
  });

  return result.isConfirmed ? String(result.value ?? "").trim() : null;
}

export function alertSuccess(title: string, text?: string, theme: AlertTheme = "light") {
  const isDark = theme === "dark";
  return Swal.fire({
    title,
    text,
    icon: "success",
    confirmButtonText: "Done",
    confirmButtonColor: "#059669",
    background: isDark ? "#0f172a" : "#ffffff",
    color: isDark ? "#f8fafc" : "#0f172a",
  });
}

export function alertError(title: string, text?: string, theme: AlertTheme = "light") {
  const isDark = theme === "dark";
  return Swal.fire({
    title,
    text,
    icon: "error",
    confirmButtonText: "Close",
    confirmButtonColor: "#dc2626",
    background: isDark ? "#0f172a" : "#ffffff",
    color: isDark ? "#f8fafc" : "#0f172a",
  });
}

export const notifySuccess = (message: string) => toast.success(message);
export const notifyError = (message: string) => toast.error(message);
export const notifyWarning = (message: string) => toast.warning(message);
export const notifyInfo = (message: string) => toast.info(message);

