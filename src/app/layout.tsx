import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { dict } from "@/lib/i18n";
import "./globals.css";

/* Both families are SIL Open Font License (free for commercial use) and are
   self-hosted by next/font, so the share export can inline them.
   Inter is the readable grotesk: neutral letterforms, tall x-height, and a real
   900 for the hero numbers, so a card headline stays legible at story size.
   One family end to end — copy line, headline, hero number — because the drama
   in this deck comes from weight, not from a second face. Geist Mono stays for
   code identifiers, because repo names and clock labels are the one place a
   monospace is the honest choice on a GitHub product. */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
});

const SITE = "https://githubwrap.vercel.app";
const TITLE = "GitHub Wrapped — your coding year in seventeen cards";
const DESCRIPTION =
  "Type a GitHub username and get that year back as a story: commits, languages, the streak, the hour you ship, the late nights, and what kind of engineer it adds up to. Public data only, no sign-in, and every card is made to be posted.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: TITLE,
    template: "%s — GitHub Wrapped",
  },
  description: DESCRIPTION,
  applicationName: "GitHub Wrapped",
  /* the deck is the product, the landing page is the door; both should be
     found, and neither should be a doorway to a hundred indexed user pages */
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE}/` },
  openGraph: {
    type: "website",
    url: SITE,
    siteName: "GitHub Wrapped",
    title: TITLE,
    description:
      "Your GitHub year in review, as a story of seventeen cards. Type a username: public repos only, no login, shareable.",
    locale: "en_US",
    images: [
      {
        url: `${SITE}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "GitHub Wrapped — your coding year in seventeen cards",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [`${SITE}/opengraph-image`],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0b10",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  colorScheme: "dark",
};

/* read off the same dictionary the page renders, and only the three the page
   actually shows, because FAQ markup that invents questions a visitor never
   sees is the one structured data mistake that gets the block dropped */
const FAQ = dict.en.faq.items.slice(0, 3).map(({ q, a }) => ({
  "@type": "Question",
  name: q,
  acceptedAnswer: { "@type": "Answer", text: a },
}));

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "GitHub Wrapped",
      url: `${SITE}/`,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any (web)",
      description: DESCRIPTION,
      inLanguage: ["en", "id"],
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: [
        "Seventeen-card year in review from public GitHub data",
        "Commits, languages, repositories, streaks, shipping habits and code review",
        "Coding history measured from the oldest public work, not the signup date",
        "Shareable PNG card and a saved video reel",
        "No sign-in: a username is enough",
      ],
      sameAs: "https://github.com/ArielOsaze/github-wrapped",
    },
    { "@type": "FAQPage", mainEntity: FAQ },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
      style={{ colorScheme: "dark" }}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        {children}
        <script
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
      </body>
    </html>
  );
}
