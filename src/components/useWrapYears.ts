"use client";

import { useEffect, useState } from "react";
import { FALLBACK_YEARS, yearsFrom } from "@/lib/years";

/** the picker window, corrected to the real clock after the shell hydrates */
export function useWrapYears(): number[] {
  const [years, setYears] = useState(FALLBACK_YEARS);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const current = new Date().getFullYear();
      setYears((prev) => (prev[0] === current ? prev : yearsFrom(current)));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  return years;
}
