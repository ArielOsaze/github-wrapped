"use client";

/**
 * Share sheet for a single beat.
 *
 * Three honest paths, and the sheet says which one it is taking:
 *
 *  - the native sheet (Web Share Level 2), the only way to hand the rendered PNG
 *    itself to an app;
 *  - a composer that a page can actually open with the caption already typed
 *    (X, Threads, Facebook, Telegram, Bluesky, WhatsApp chat) — those links are
 *    the documented intent endpoints, and each one was checked;
 *  - a network that will not take an image from a page at all. Instagram's create
 *    screen cannot be opened with a URL and WhatsApp Status has no web composer,
 *    so the card goes to the device first and the sheet says what to tap next.
 *
 * The destination is chosen rather than guessed because the format changes the
 * file: a Story and a Reel want the card at 9:16 as it is drawn, a feed post
 * wants it cut to 4:5 around the type.
 */

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useT } from "@/components/LocaleProvider";
import { cue } from "@/lib/audio";
import { cropToFeed, saveBlob, shareBlob } from "./share";

type Target = "whatsapp" | "instagram" | "x" | "threads" | "facebook" | "telegram" | "bluesky";
type Format = "story" | "reel" | "feed" | "chat" | "status";

const ORDER: Target[] = ["instagram", "whatsapp", "x", "threads", "bluesky", "facebook", "telegram"];

/** only these two have more than one thing a person can mean by "post there" */
const FORMATS: Partial<Record<Target, Format[]>> = {
  instagram: ["story", "reel", "feed"],
  whatsapp: ["chat", "status"],
};

/**
 * The documented composer endpoints. Instagram is deliberately absent: it has no
 * create URL a page can open, so it gets its own constant below.
 */
function composeUrl(target: Target, text: string, link: string) {
  const t = encodeURIComponent(text);
  const u = encodeURIComponent(link);
  switch (target) {
    case "whatsapp":
      return `https://wa.me/?text=${t}%0A${u}`;
    case "x":
      return `https://x.com/intent/post?text=${t}&url=${u}`;
    case "threads":
      return `https://www.threads.com/intent/post?text=${t}`;
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${t}`;
    case "telegram":
      return `https://t.me/share/url?url=${u}&text=${t}`;
    case "bluesky":
      return `https://bsky.app/intent/compose?text=${t}%0A${u}`;
    case "instagram":
      return "https://www.instagram.com/create/select/";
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
    case "bluesky":
      return (
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" {...common}>
          <path d="M12 11.3C10.2 7.4 7.2 4.5 5 3.8 2.9 3.1 2 4.1 2 6.4c0 2.4 1.4 5.6 3.2 6.9-1.1.7-2.4 1.3-2.4 2.6 0 1.7 2.4 2.9 4.4 2.1 1.7-.7 2.8-2.3 3.3-3.9.5 1.6 1.6 3.2 3.3 3.9 2 .8 4.4-.4 4.4-2.1 0-1.3-1.3-1.9-2.4-2.6 1.8-1.3 3.2-4.5 3.2-6.9 0-2.3-.9-3.3-3-2.6-2.2.7-5.2 3.6-7 7.5Z" />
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
  onReel,
  reelReady,
}: {
  open: boolean;
  onClose: () => void;
  getBlob: () => Promise<Blob | null>;
  filename: string;
  caption: string;
  link: string;
  onReel: () => void;
  reelReady: boolean;
}) {
  const { t } = useT();
  const reduce = useReducedMotion();
  const [text, setText] = useState(caption);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<null | Target | "native" | "download">(null);
  const [picked, setPicked] = useState<Target | null>(null);
  const [format, setFormat] = useState<Format>("story");
  const [saved, setSaved] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [native, setNative] = useState(false);

  // the sheet always opens on the beat's own line, then stays editable
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      setText(caption);
      setCopied(false);
      setPicked(null);
      setSaved(null);
      setFormat("story");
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
    setSaved(null);

    if (target === "native") {
      const blob = await getBlob();
      if (blob) {
        if ((await shareBlob(blob, filename, captionText(text, link))) === "fallback") {
          saveBlob(blob, filename);
        }
      }
      setBusy(null);
      return;
    }

    if (target === "download") {
      const blob = await getBlob();
      if (blob) saveBlob(blob, filename);
      setBusy(null);
      return;
    }

    const blob = await getBlob();
    if (!blob) {
      setBusy(null);
      return;
    }

    const fmt = FORMATS[target] ? format : null;
    // the feed is the one destination that wants a different cut of the card
    const feed = target === "instagram" && fmt === "feed";
    const file = feed ? await cropToFeed(blob) : blob;
    const name = feed ? filename.replace(/\.png$/, "-feed.png") : filename;

    // Status has no composer anywhere a page can reach, so the card is the
    // deliverable and the sheet says where to take it from there
    if (target === "whatsapp" && fmt === "status") {
      saveBlob(file, name);
      setSaved(t("deck.share.hints.whatsappStatus"));
      setBusy(null);
      return;
    }

    // every composer here is opened with the caption typed in; the card comes
    // along as a download because none of them accept a file from a page
    saveBlob(file, name);
    window.open(composeUrl(target, captionText(text, link), link), "_blank", "noopener,noreferrer");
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

  const hint = saved
    ? saved
    : !picked
      ? t("deck.share.note")
      : picked === "instagram"
        ? t("deck.share.hints.instagram", { format: t(`deck.share.formats.${format}`) })
        : t("deck.share.hints.composer");

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-70"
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
          {/* a bottom sheet taller than the screen has to scroll: a centred
              flex child used to be clipped by this fixed box with nothing
              reachable at either end, which is how the last button went missing */}
          <div className="absolute inset-0 overflow-y-auto">
            <div className="flex min-h-full items-end justify-center p-3 sm:items-center sm:p-6">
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

                <p className="mt-5 text-[0.68rem] tracking-[0.14em] uppercase text-white/55">
                  {t("deck.share.pick")}
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {ORDER.map((target) => (
                    <button
                      key={target}
                      type="button"
                      onClick={() => {
                        setPicked(target);
                        setSaved(null);
                        const first = FORMATS[target]?.[0];
                        if (first) setFormat(first);
                      }}
                      disabled={busy !== null}
                      aria-pressed={picked === target}
                      className={`focus-ring flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-[0.7rem] transition-colors disabled:opacity-50 ${
                        picked === target
                          ? "border-white/55 bg-white/[0.14] text-white"
                          : "border-white/12 bg-white/[0.05] text-white/85 hover:border-white/28 hover:bg-white/[0.09]"
                      }`}
                    >
                      <Glyph target={target} />
                      {t(`deck.share.targets.${target}`)}
                      {busy === target ? <span className="h-px w-5 animate-pulse bg-white/60" /> : null}
                    </button>
                  ))}
                </div>

                {picked && FORMATS[picked] ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-[0.68rem] tracking-[0.14em] uppercase text-white/45">
                      {t("deck.share.formatLabel")}
                    </span>
                    <div className="flex gap-1.5">
                      {FORMATS[picked].map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => {
                            setFormat(fmt);
                            setSaved(null);
                          }}
                          aria-pressed={format === fmt}
                          className={`focus-ring rounded-full px-3 py-1.5 text-[0.74rem] transition-colors ${
                            format === fmt
                              ? "bg-white text-black"
                              : "bg-white/[0.07] text-white/80 ring-1 ring-inset ring-white/14 hover:bg-white/[0.12]"
                          }`}
                        >
                          {t(`deck.share.formats.${fmt}`)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <p className="mt-4 text-[0.72rem] leading-relaxed text-white/55">{hint}</p>

                {picked ? (
                  <button
                    type="button"
                    onClick={(e) => void run(picked, e)}
                    disabled={busy !== null}
                    className="btn-primary mt-4 w-full"
                  >
                    {busy === picked ? t("deck.share.working") : t("deck.share.open", { target: t(`deck.share.targets.${picked}`) })}
                  </button>
                ) : null}

                <div className="mt-4 flex flex-col gap-2">
                  {reelReady ? (
                    <button type="button" onClick={onReel} className="btn-ghost w-full text-white">
                      <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="1.8" y="3.4" width="12.4" height="9.2" rx="2" />
                        <path d="M6.6 6.4 9.6 8l-3 1.6z" />
                      </svg>
                      {t("deck.share.reel")}
                    </button>
                  ) : (
                    <p className="text-[0.72rem] leading-relaxed text-white/45">
                      {t("deck.share.reelUnsupported")}
                    </p>
                  )}
                  <div className="flex gap-2">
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
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
