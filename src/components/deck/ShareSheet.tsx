"use client";

/**
 * Share sheet for a single beat.
 *
 * Two honest paths: the native sheet (Web Share Level 2, which is the only way to
 * attach the rendered PNG directly), and per-network composers opened with the
 * caption. Networks whose web composer cannot take a local attachment get the card
 * downloaded first, and the sheet says so instead of pretending otherwise.
 */

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useT } from "@/components/LocaleProvider";
import { cue } from "@/lib/audio";
import { saveBlob, shareBlob } from "./share";

type Target = "whatsapp" | "instagram" | "x" | "threads" | "facebook" | "telegram";

const ORDER: Target[] = ["whatsapp", "instagram", "x", "threads", "facebook", "telegram"];

/** composer that accepts a text + link from the URL alone */
function composeUrl(target: Target, text: string, link: string) {
  const t = encodeURIComponent(text);
  const u = encodeURIComponent(link);
  switch (target) {
    case "whatsapp":
      return `https://wa.me/?text=${t}%0A${u}`;
    case "x":
      return `https://x.com/intent/post?text=${t}&url=${u}`;
    case "threads":
      return `https://www.threads.net/intent/post?text=${t}`;
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${t}`;
    case "telegram":
      return `https://t.me/share/url?url=${u}&text=${t}`;
    case "instagram":
      return "https://www.instagram.com/";
  }
}

const captionText = (text: string, link: string) => text + String.fromCharCode(10) + link;

function Glyph({ target }: { target: Target }) {
  const common = { fill: "currentColor" } as const;
  switch (target) {
    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" {...common}>
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1-1.5-.4-3.2-1.7-4.2-3.3-.6-1-1-2.1-1-2.9 0-1 .5-1.6 1-2 .3-.2.6-.3.9-.3h.6c.2 0 .5 0 .7.5l.6 1.5c.1.3 0 .5-.1.7l-.4.5c-.1.2-.2.3-.1.5.3.6 1.4 1.9 2.6 2.4.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.5.7c.3.2.4.3.4.5s0 .5-.1.7Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4.1" />
          <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" {...common}>
          <path d="M17.5 3h3.2l-7 8 7.3 10h-5.6l-4.4-6.1L5.4 21H2.2l7.5-8.6L2.6 3h5.8l4.1 5.8L17.5 3Zm-1.1 16.2h1.8L7.6 4.7H5.6l10.8 14.5Z" />
        </svg>
      );
    case "threads":
      return (
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <path d="M16.6 11.6c-.4-2.9-4.6-3.3-5.9-1.5-.8 1.2.1 3 1.6 3.3 1.9.4 2.9-1.2 2.1-2.7-.9-1.8-3.9-2-5.4-.3" />
          <path d="M12 21a9 9 0 1 1 8.5-6.1" opacity="0.55" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" {...common}>
          <path d="M13.5 21v-7h2.5l.5-3h-3V9.2c0-.9.3-1.5 1.6-1.5H16.6V5.1c-.4 0-1.5-.1-2.6-.1-2.4 0-4.1 1.5-4.1 4.2V11H7.5v3h2.4v7h3.6Z" />
        </svg>
      );
    case "telegram":
      return (
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" {...common}>
          <path d="M21.6 4.3 3 11.2l4.6 1.5 1.8 5.4 2.5-2.7 4.4 3.3 3.6-13.1a1 1 0 0 0-1.3-1.2ZM8.9 13.5 17 8l-6 6.7.7 3.3-2.8-4.5Z" />
        </svg>
      );
  }
}

export function ShareSheet({
  open,
  onClose,
  getBlob,
  filename,
  caption,
  link,
}: {
  open: boolean;
  onClose: () => void;
  getBlob: () => Promise<Blob | null>;
  filename: string;
  caption: string;
  link: string;
}) {
  const { t } = useT();
  const reduce = useReducedMotion();
  const [text, setText] = useState(caption);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<null | Target | "native" | "download">(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [native, setNative] = useState(false);

  // the sheet always opens on the beat's own line, then stays editable
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      setText(caption);
      setCopied(false);
      try {
        const probe = new File([new Blob([], { type: "image/png" })], "probe.png", { type: "image/png" });
        setNative(typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] }));
      } catch {
        setNative(false);
      }
      closeRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [open, caption]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const run = async (target: Target | "native" | "download", e: React.MouseEvent) => {
    (e.currentTarget as HTMLElement).blur();
    setBusy(target);
    const blob = await getBlob();
    if (blob) {
      if (target === "native") {
        if ((await shareBlob(blob, filename, captionText(text, link))) === "fallback") {
          saveBlob(blob, filename);
        }
      } else if (target === "download") {
        saveBlob(blob, filename);
      } else {
        // Instagram and Threads want the file in the camera roll before posting
        if (target === "instagram" || target === "threads") saveBlob(blob, filename);
        window.open(composeUrl(target, captionText(text, link), link), "_blank", "noopener,noreferrer");
      }
    }
    setBusy(null);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${link}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  /* the sheet is the one place a beat leaves the deck, so it opens on the same
     air the cards arrive on rather than in silence */
  useEffect(() => {
    if (!open || reduce) return;
    cue("sweep");
    const id = window.setTimeout(() => cue("pop"), 130);
    return () => window.clearTimeout(id);
  }, [open, reduce]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-70 flex items-end justify-center sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.22 }}
        >
          <button
            type="button"
            aria-label={t("deck.share.backdrop")}
            className="absolute inset-0 bg-black/70 backdrop-blur-[3px]"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t("deck.share.title")}
            initial={reduce ? { opacity: 1 } : { y: 42, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 34, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[30rem] rounded-t-3xl border border-white/14 bg-[#0f0f16]/95 p-5 pb-7 shadow-[0_-24px_60px_-20px_rgb(0_0_0/0.8)] backdrop-blur-xl sm:rounded-3xl sm:p-6"
          >
            <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/25 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="display text-[1.3rem] leading-tight">{t("deck.share.title")}</h3>
                <p className="mt-1.5 text-[0.8rem] leading-relaxed text-white/60">
                  {t("deck.share.sub")}
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label={t("deck.share.close")}
                className="focus-ring -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-inset ring-white/18"
              >
                <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M5 5l10 10M15 5L5 15" />
                </svg>
              </button>
            </div>

            <label
              htmlFor="deck-share-caption"
              className="mt-5 block text-[0.68rem] tracking-[0.14em] uppercase text-white/55"
            >
              {t("deck.share.captionLabel")}
            </label>
            <textarea
              id="deck-share-caption"
              name="caption"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              className="mt-2 w-full resize-none rounded-2xl border border-white/14 bg-black/40 px-3.5 py-3 text-[0.9rem] leading-relaxed text-white outline-none transition-colors focus:border-white/40"
            />

            {native ? (
              <button
                type="button"
                onClick={(e) => void run("native", e)}
                disabled={busy !== null}
                className="btn-primary mt-4 w-full"
              >
                <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 10.5V2.5M5.2 5.3 8 2.5l2.8 2.8" />
                  <path d="M3.4 8.4v4.2a.9.9 0 0 0 .9.9h7.4a.9.9 0 0 0 .9-.9V8.4" />
                </svg>
                {busy === "native" ? t("deck.share.working") : t("deck.share.native")}
              </button>
            ) : null}

            <div className="mt-4 grid grid-cols-3 gap-2">
              {ORDER.map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={(e) => void run(target, e)}
                  disabled={busy !== null}
                  className="focus-ring flex flex-col items-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] px-2 py-3 text-[0.7rem] text-white/85 transition-colors hover:border-white/28 hover:bg-white/[0.09] disabled:opacity-50"
                >
                  <Glyph target={target} />
                  {t(`deck.share.targets.${target}`)}
                  {busy === target ? <span className="h-px w-5 animate-pulse bg-white/60" /> : null}
                </button>
              ))}
            </div>

            <p className="mt-4 text-[0.72rem] leading-relaxed text-white/50">{t("deck.share.note")}</p>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={(e) => void run("download", e)}
                disabled={busy !== null}
                className="btn-ghost flex-1 text-white"
              >
                {t("deck.share.download")}
              </button>
              <button type="button" onClick={() => void copy()} className="btn-ghost flex-1 text-white">
                {copied ? t("deck.share.copied") : t("deck.share.copy")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
