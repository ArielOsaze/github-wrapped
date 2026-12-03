import { toBlob } from "html-to-image";

const TARGET_W = 1080;

/** render the live node at story resolution rather than a scaled screenshot */
export async function cardBlob(node: HTMLElement): Promise<Blob | null> {
  const width = node.offsetWidth || 1;
  try {
    return await toBlob(node, {
      pixelRatio: Math.max(1, TARGET_W / width),
      cacheBust: true,
      backgroundColor: undefined,
      style: { transform: "none" },
    });
  } catch (err) {
    console.error("[share] card render failed", err);
    return null;
  }
}

/**
 * Instagram's feed shows a portrait at 4:5, and it crops rather than letterboxes,
 * so a feed card is cut here — centred on the type — instead of being shrunk
 * into a frame with empty bands above and below it.
 */
export async function cropToFeed(blob: Blob): Promise<Blob> {
  let img: ImageBitmap;
  try {
    img = await createImageBitmap(blob);
  } catch {
    return blob;
  }
  const h = Math.round((img.width * 5) / 4);
  if (h >= img.height) {
    img.close();
    return blob;
  }
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    img.close();
    return blob;
  }
  ctx.drawImage(img, 0, -Math.round((img.height - h) / 2));
  img.close();
  const out = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  return out ?? blob;
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  // Safari starts the download on the next frame
  setTimeout(() => URL.revokeObjectURL(url), 2_000);
}

export function canShareFiles(blob: Blob, filename: string): boolean {
  if (!navigator.share || !navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [new File([blob], filename, { type: blob.type })] });
  } catch {
    return false;
  }
}

export async function shareBlob(
  blob: Blob,
  filename: string,
  text: string,
): Promise<"shared" | "fallback" | "cancelled"> {
  const file = new File([blob], filename, { type: blob.type || "image/png" });
  if (canShareFiles(blob, filename)) {
    try {
      await navigator.share({ files: [file], text });
      return "shared";
    } catch (err) {
      if ((err as DOMException)?.name === "AbortError") return "cancelled";
      return "fallback";
    }
  }
  return "fallback";
}
