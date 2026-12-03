"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/LocaleProvider";

/** the callback route lands back here with ?auth=failed&reason=…, read client
 *  side so the landing page stays fully prerendered */
export function AuthNotice() {
  const { t } = useT();
  const [reason, setReason] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const q = new URLSearchParams(window.location.search);
      if (q.get("auth") === "failed") setReason(q.get("reason"));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  if (reason === null || dismissed) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-3 z-60 mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3.5 shadow-2xl shadow-black/50 sm:inset-x-auto sm:right-5"
    >
      <svg viewBox="0 0 20 20" className="mt-0.5 h-4.5 w-4.5 shrink-0 text-white" aria-hidden="true">
        <circle cx="10" cy="10" r="8.4" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.6" />
        <path d="M10 6v5.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="10" cy="14" r="1" fill="currentColor" />
      </svg>
      <p className="flex-1 text-[0.8125rem] leading-relaxed">
        {reason === "cancelled" ? t("errors.authCancelled") : t("errors.authFailed")}
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={t("picker.close")}
        className="focus-ring -mr-1 mt-0.5 shrink-0 p-1 text-white/55 hover:text-white"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}
