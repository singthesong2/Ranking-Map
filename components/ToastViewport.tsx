"use client";

import { useEffect } from "react";
import {
  IconHeartFilled,
  IconCircleCheck,
  IconInfoCircle,
  IconAlertCircle,
  IconX,
} from "@tabler/icons-react";
import { useToastStore } from "@/stores/useToastStore";

export default function ToastViewport() {
  const toast = useToastStore((state) => state.toast);
  const dismissToast = useToastStore((state) => state.dismissToast);

  useEffect(() => {
    if (!toast) return;

    const duration = toast.description ? 5000 : 3000;
    const timer = window.setTimeout(() => {
      dismissToast(toast.id);
    }, duration);
    return () => {
      window.clearTimeout(timer);
    };
  }, [toast, dismissToast]);

  if (!toast) return null;

  const handleCloseToast = () => {
    dismissToast(toast.id);
  };

  return (
    <div className="app-safe-area pointer-events-none fixed inset-x-3 top-8 z-[200] flex justify-center sm:inset-x-4">
      <div
        key={toast.id}
        role="status"
        aria-live="polite"
        className="custom-toast-lifecycle pointer-events-auto flex w-fit max-w-full items-start gap-2 rounded-xl border border-[#F5E8DF] bg-[#FFF9F5] px-3 py-3 text-gray-900 shadow-lg sm:gap-3 sm:px-4"
      >
        {toast.variant === "favorite" && (
          <IconHeartFilled size={22} className="shrink-0 text-red-500" />
        )}
        {toast.variant === "success" && (
          <IconCircleCheck size={22} className="shrink-0 text-green-600" />
        )}
        {toast.variant === "info" && (
          <IconInfoCircle size={22} className="shrink-0 text-blue-600" />
        )}
        {toast.variant === "error" && (
          <IconAlertCircle size={22} className="shrink-0 text-red-600" />
        )}
        <div className="min-w-0 self-center">
          <p className="text-[13px] font-semibold break-words sm:text-sm">
            {toast.message}
          </p>
          {toast.description && (
            <p className="mt-1 hidden text-xs leading-5 text-gray-600 break-words sm:block">
              {toast.description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleCloseToast}
          aria-label="알림 닫기"
          className="ml-1 shrink-0 self-center rounded-md p-1 text-gray-500 transition-colors hover:bg-[#FBE4D4] hover:text-gray-900"
        >
          <IconX size={17} />
        </button>
      </div>
    </div>
  );
}
