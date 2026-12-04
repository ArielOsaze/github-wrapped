import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { LocaleProvider } from "@/components/LocaleProvider";
import { App } from "@/components/App";
import { parseHandle } from "@/lib/wrapped/api";

const BASE = "https://githubwrap.vercel.app";
const YEAR = new Date().getFullYear();

/**
 * A deck link is the thing people actually paste at each other, and it carries a
 * username in the query. Saying whose year it is — and drawing their handle on
 * the thumbnail — is what makes the preview worth opening.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  /* whose year this is only exists in the query, so the preview is written at
     request time — the page still prerenders its shell around it */
  await connection();
  const params = await searchParams;
  const asked = Array.isArray(params.user) ? params.user[0] : params.user;
  const login = asked ? parseHandle(asked) : null;
  const rawYear = Array.isArray(params.year) ? params.year[0] : params.year;
  const year = Number(rawYear);
  const shown = Number.isInteger(year) && year >= 2008 && year <= YEAR ? year : YEAR;

  if (!login) {
    return {
      title: "Your coding year, in seventeen cards",
      description:
        "Seventeen cards built from a public GitHub year: commits, languages, streaks, the hour you ship, who worked beside you, and the verdict.",
      alternates: { canonical: `${BASE}/wrap` },
    };
  }

  const image = `${BASE}/wrap/og?user=${encodeURIComponent(login)}&year=${shown}`;
  const title = `${login}'s ${shown} on GitHub, in seventeen cards`;
  const description = `Commits, languages, the streak, the late nights and the verdict — read from ${login}'s public GitHub year.`;

  return {
    title,
    description,
    /* the deck is a view of a public year, not a page to collect impressions of
       a hundred handles in search */
    robots: { index: false, follow: true },
    alternates: { canonical: `${BASE}/wrap` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `${BASE}/wrap?user=${encodeURIComponent(login)}&year=${shown}`,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

/**
 * The deck reads a username out of the query, so its preview cannot be written
 * before a request arrives. The marker is how a route says that out loud under
 * cache components: the shell still prerenders, the metadata waits for the URL.
 */
async function Runtime() {
  await connection();
  return null;
}

export default function Wrap() {
  return (
    <>
      <Suspense fallback={null}>
        <Runtime />
      </Suspense>
      <LocaleProvider>
        <App />
      </LocaleProvider>
    </>
  );
}
