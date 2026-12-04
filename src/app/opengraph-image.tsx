import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "GitHub Wrapped — your coding year in seventeen cards";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

/* the landing preview carries the whole claim; a deck URL overrides it with the
   handle it belongs to, which is the one thing a shared story wants said */
export default function OpenGraph() {
  return ogImage({
    kicker: "Year in review",
    title: "Your year, in seventeen cards.",
    sub: "Type a username. Public data only, no sign-in.",
  });
}
