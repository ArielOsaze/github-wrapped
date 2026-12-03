import type { Metadata } from "next";
import { LocaleProvider } from "@/components/LocaleProvider";
import { App } from "@/components/App";

export const metadata: Metadata = {
  title: "Your coding year, in thirteen cards — GitHub Wrapped",
  description:
    "Thirteen cards built from your public GitHub year: commits, languages, streaks, the hour you ship, and the verdict.",
};

export default function Wrap() {
  return (
    <LocaleProvider>
      <App />
    </LocaleProvider>
  );
}
