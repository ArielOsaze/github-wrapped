import { NextRequest, NextResponse } from "next/server";
import { ogImage } from "@/lib/og";
import { parseHandle } from "@/lib/wrapped/api";

const YEAR = new Date().getFullYear();

/**
 * The thumbnail for one deck link. It prints only what the URL already claims —
 * a handle and a year — because nothing here has read that person's GitHub, and
 * a preview that invents a number is worse than one that says nothing.
 */
export function GET(req: NextRequest) {
  const asked = req.nextUrl.searchParams.get("user") ?? "";
  const login = parseHandle(asked);
  if (!login) return NextResponse.redirect(new URL("/wrap", req.url));

  const year = Number(req.nextUrl.searchParams.get("year"));
  const shown = Number.isInteger(year) && year >= 2008 && year <= YEAR ? year : YEAR;

  const image = ogImage({
    kicker: `${shown} on GitHub`,
    title: "See the year, card by card.",
    sub: "Commits, languages, the streak, the late nights and the verdict.",
    handle: login,
  });
  image.headers.set("Cache-Control", "public, max-age=86400, s-maxage=604800");
  image.headers.set("CDN-Cache-Control", "public, s-maxage=604800");
  return image;
}
