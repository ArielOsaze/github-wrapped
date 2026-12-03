import { LocaleProvider } from "@/components/LocaleProvider";
import { Nav } from "@/components/Nav";
import { Landing, SiteFooter } from "@/components/Landing";
import { AuthNotice } from "@/components/AuthNotice";
import { FALLBACK_YEARS } from "@/lib/years";

export default function Home() {
  const years = FALLBACK_YEARS;

  return (
    <LocaleProvider>
      <Nav years={years} />
      <main className="flex-1">
        <Landing years={years} />
      </main>
      <SiteFooter />
      <AuthNotice />
    </LocaleProvider>
  );
}
