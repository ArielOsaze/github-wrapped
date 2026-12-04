/**
 * The reel: the seventeen cards, filmed.
 *
 * There is no server here and no video library — the deck already rasterises a
 * card at story resolution for the PNG, so the reel rasterises all of them the
 * same way and then films them with a canvas and MediaRecorder. Two things make
 * this worth doing rather than shipping the PNGs: the soundtrack is synthesised,
 * so its own destination node can be tapped and muxed while the canvas is being
 * recorded, and the whole file is produced on the device, from the same nodes the
 * user was just looking at, so nothing is uploaded.
 *
 * Frames arrive as PNG blobs and are decoded one beat ahead, never all at once:
 * seventeen decoded 1080x1920 bitmaps is over a hundred megabytes, which is the
 * kind of thing that makes a phone tab die halfway through an export.
 */

export type ReelBeat = { blob: Blob; ms: number };

export interface ReelHandle {
  cancelled: boolean;
}

export interface ReelOptions {
  beats: ReelBeat[];
  /** the live tap on the soundtrack, or null to film it silent */
  audio?: MediaStream | null;
  fps?: number;
  reduce?: boolean;
  /** fired as each beat starts being filmed, so the arrangement can follow */
  onBeat?: (index: number) => void;
  onProgress?: (doneMs: number, totalMs: number) => void;
  handle?: ReelHandle;
}

export type ReelResult = { blob: Blob; ext: "mp4" | "webm" } | "cancelled" | "unsupported";

/** the longest crossfade the recorder can still resolve at 30fps */
const FADE = 0.42;
/** how far the camera pushes into a card over its own beat */
const PUSH = 0.07;

/**
 * MP4 where the browser will encode one, because that is what a phone's camera
 * roll and every social composer expect. Safari only does mp4; Chrome added it
 * recently and still does webm, so the fallback has to be real rather than
 * assumed. H.264 inside MP4 first, then plain VP9 webm, then anything webm.
 */
export function pickReelMime(): { mime: string; ext: "mp4" | "webm" } | null {
  if (typeof MediaRecorder === "undefined") return null;
  const wanted = [
    { mime: 'video/mp4;codecs="avc1.640028,mp4a.40.2"', ext: "mp4" as const },
    { mime: "video/mp4;codecs=avc1.640028", ext: "mp4" as const },
    { mime: "video/mp4", ext: "mp4" as const },
    { mime: 'video/webm;codecs="vp9,opus"', ext: "webm" as const },
    { mime: 'video/webm;codecs="vp8,opus"', ext: "webm" as const },
    { mime: "video/webm", ext: "webm" as const },
  ];
  for (const w of wanted) {
    try {
      if (MediaRecorder.isTypeSupported(w.mime)) return w;
    } catch {
      /* a browser that throws on isTypeSupported simply has no recorder */
    }
  }
  return null;
}

export function canRecordReel(): boolean {
  return (
    typeof MediaRecorder !== "undefined" &&
    pickReelMime() !== null &&
    typeof HTMLCanvasElement.prototype.captureStream === "function"
  );
}

/** cover-fit a card into the frame, then push into it, alternating the drift */
function paint(
  ctx: CanvasRenderingContext2D,
  img: ImageBitmap,
  canvasW: number,
  canvasH: number,
  zoom: number,
  lean: number,
) {
  const s = zoom * Math.max(canvasW / img.width, canvasH / img.height);
  const w = img.width * s;
  const h = img.height * s;
  // the push always moves toward the centre of the card, never off its own edge
  const x = (canvasW - w) / 2 + lean * (w - canvasW) * 0.5;
  const y = (canvasH - h) / 2 - lean * (h - canvasH) * 0.5;
  ctx.drawImage(img, x, y, w, h);
}

export async function recordReel(options: ReelOptions): Promise<ReelResult> {
  const { beats, audio = null, fps = 30, reduce = false, onBeat, onProgress, handle } = options;
  const picked = pickReelMime();
  const canvas = document.createElement("canvas");
  if (!picked || !beats.length || typeof canvas.captureStream !== "function") return "unsupported";

  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  canvas.style.cssText = "position:fixed;left:-10000px;top:0;pointer-events:none";
  document.body.append(canvas);

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) {
    canvas.remove();
    return "unsupported";
  }
  ctx.fillStyle = "#05050a";
  ctx.fillRect(0, 0, W, H);

  const stream = canvas.captureStream(fps);
  if (audio) {
    // borrowed, not owned: these tracks stay alive with the AudioContext so the
    // next export can tap the same destination
    for (const track of audio.getAudioTracks()) stream.addTrack(track);
  }

  let rec: MediaRecorder;
  try {
    rec = new MediaRecorder(stream, {
      mimeType: picked.mime,
      videoBitsPerSecond: 7_000_000,
      audioBitsPerSecond: 128_000,
    });
  } catch {
    // a recorder that refuses the muxed stream still films the picture
    try {
      rec = new MediaRecorder(canvas.captureStream(fps), { mimeType: picked.mime });
    } catch {
      canvas.remove();
      return "unsupported";
    }
  }

  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  const finished = new Promise<Blob>((done) => {
    rec.onstop = () => done(new Blob(chunks, { type: picked.mime.split(";")[0] }));
  });

  const total = beats.reduce((a, b) => a + b.ms, 0);
  const starts = beats.map((_, i) => beats.slice(0, i).reduce((a, b) => a + b.ms, 0) / 1000);

  /** one beat decoded ahead of the camera, and the one behind it already freed */
  let current: ImageBitmap | null = null;
  let next: ImageBitmap | null = null;
  const decode = async (i: number) => createImageBitmap(beats[i].blob);

  current = await decode(0);
  if (beats.length > 1) next = await decode(1);
  onBeat?.(0);

  rec.start(1000);
  const began = performance.now();
  let beat = 0;

  const result = await new Promise<ReelResult>((resolve) => {
    const step = () => {
      if (handle?.cancelled) {
        finish("cancelled");
        return;
      }
      const now = (performance.now() - began) / 1000;
      if (!current) {
        raf = requestAnimationFrame(step);
        return;
      }
      const end = starts[beat] + beats[beat].ms / 1000;
      const into = (now - starts[beat]) / (beats[beat].ms / 1000);

      // the camera breathes in one direction on odd beats and back on even ones,
      // so a cut between two cards reads as a move rather than a reset
      const lean = beat % 2 === 0 ? 1 : -1;
      const zoom = reduce ? 1 : 1 + PUSH * Math.min(1, Math.max(0, into));

      ctx.globalAlpha = 1;
      paint(ctx, current!, W, H, zoom, lean);

      const fading = !reduce && beat + 1 < beats.length && end - now < FADE;
      if (fading && next) {
        const t = 1 - (end - now) / FADE;
        ctx.globalAlpha = Math.min(1, Math.max(0, t));
        paint(ctx, next, W, H, reduce ? 1 : 1 + PUSH * 0.18, -lean);
        ctx.globalAlpha = 1;
      }

      onProgress?.(Math.min(total, now * 1000), total);

      if (now >= end) {
        if (beat + 1 >= beats.length) {
          // let the recorder close on the last frame rather than on a black one
          window.setTimeout(() => finish("done"), 120);
          return;
        }
        current?.close();
        current = next;
        beat += 1;
        onBeat?.(beat);
        // the beat after this one decodes while the camera is on the new card;
        // if it has not landed by the next cut, that one cut is a straight cut
        next = null;
        if (beat + 1 < beats.length) {
          decode(beat + 1)
            .then((b) => {
              if (handle?.cancelled) b.close();
              else next = b;
            })
            .catch(() => undefined);
        }
      }
      if (handle?.cancelled) return;
      raf = requestAnimationFrame(step);
    };

    let raf = requestAnimationFrame(step);

    const finish = (kind: "done" | "cancelled") => {
      cancelAnimationFrame(raf);
      try {
        if (rec.state !== "inactive") rec.stop();
      } catch {
        /* an already-stopped recorder is not a failure */
      }
      // the audio track belongs to the soundtrack's own destination node, which
      // outlives this file: stopping it would leave a second export silent
      stream.getVideoTracks().forEach((t) => t.stop());
      current?.close();
      next?.close();
      canvas.remove();
      if (kind === "cancelled") resolve("cancelled");
      else void finished.then((blob) => resolve({ blob, ext: picked.ext }));
    };
  });

  return result;
}
