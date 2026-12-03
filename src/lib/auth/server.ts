import { cookies as nextCookies } from "next/headers";
import { openSession, type Session } from "./session";

export async function readSession(): Promise<Session | null> {
  try {
    const store = await nextCookies();
    const raw = store.get("gw_sess")?.value;
    if (!raw) return null;
    return await openSession(raw);
  } catch {
    return null;
  }
}
