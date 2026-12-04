import type { Metadata } from "next";
import { LocaleProvider } from "@/components/LocaleProvider";
import { App } from "@/components/App";

export const metadata: Metadata = {
  title: "Your coding year, in seventeen cards — GitHub Wrapped",
  description:
    "Seventeen cards built from a public GitHub year: commits, languages, streaks, the hour you ship, who worked beside you, and the verdict.",
};

export default function Wrap() {
  return (
    <LocaleProvider>
      <App />
    </LocaleProvider>
  );
}
