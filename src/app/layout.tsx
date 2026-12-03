import type { Metadata, Viewport } from "next";
import { Archivo, Geist_Mono, Outfit } from "next/font/google";
import "./globals.css";

/* Both families are SIL Open Font License (free for commercial use) and are
   self-hosted by next/font, so the share export can inline them. */
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
});

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: "variable",
  axes: ["wdth"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
});

export const metadata: Metadata = {
  title: "githubWrap — your coding year, wrapped",
  description:
    "A Spotify Wrapped for your GitHub. Sign in, pick the public repos you allow, and get a shareable year in review: commits, languages, streaks, the hour you ship, and what kind of engineer it says you are.",
  metadataBase: new URL("https://githubwrap.vercel.app"),
  openGraph: {
    title: "githubWrap — your coding year, wrapped",
    description:
      "Your GitHub year in review, told like an album drop. Public repos only, read-only, shareable.",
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
      className={`${outfit.variable} ${geistMono.variable} ${archivo.variable} h-full antialiased`}
      style={{ colorScheme: "dark" }}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
