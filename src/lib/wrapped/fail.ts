import { GhError } from "./api";

/** map anything the harvester threw onto a dictionary key */
export function errorKey(err: unknown): string {
  if (err instanceof GhError) {
    if (err.kind === "not-connected") return "errors.notConnected";
    if (err.kind === "rate-limit") return "errors.rateLimit";
    if (err.kind === "not-found") return "errors.empty";
    return "errors.unknown";
  }
  // fetch rejects with TypeError when the network or DNS fails
  if (err instanceof TypeError) return "errors.network";
  return "errors.unknown";
}
