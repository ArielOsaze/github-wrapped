import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter } from "next/font/google";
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

export const metadata: Metadata = {
  title: "GitHub Wrapped — your coding year in seventeen cards",
  description:
    "Sign in with GitHub, pick the public repos you allow, and get a shareable year in review: commits, languages, streaks, the hour you ship, and what kind of engineer it adds up to.",
  metadataBase: new URL("https://github-wrap.vercel.app"),
  openGraph: {
    title: "GitHub Wrapped — your coding year in seventeen cards",
    description:
      "Your GitHub year in review, as a story of seventeen cards. Type a username: public repos only, no login, shareable.",
    type: "website",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0b0b10",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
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
      </body>
    </html>
  );
}
