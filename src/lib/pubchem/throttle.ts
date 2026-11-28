import type { ThrottleIndicator, ThrottleLevel, ThrottleStatus } from "./types";

/**
 * `X-Throttling-Control` (PubChem, "Dynamic Request Throttling"), e.g.
 *   Request Count status: Green (0%), Request Time status: Green (0%), Service status: Green (20%)
 * Request Count / Request Time: Green < 50 % of the limit used, Yellow 50–75 %, Red > 75 %, Black = exceeded, requests
 * are being blocked. Service: Green idle … Black overloaded.
 */
const INDICATOR = /(Request Count|Request Time|Service) status:\s*(Green|Yellow|Red|Black)\s*\((\d{1,3})%\)/gi;

const KEYS: Record<string, keyof ThrottleStatus> = {
  "request count": "requestCount",
  "request time": "requestTime",
  service: "service",
};

function level(raw: string): ThrottleLevel {
  const lower = raw.toLowerCase();
  return (lower.charAt(0).toUpperCase() + lower.slice(1)) as ThrottleLevel;
}

/** Null when the header is absent or has no recognisable indicator. Unknown parts are ignored. */
export function parseThrottlingControl(header: string | null | undefined): ThrottleStatus | null {
  if (!header) return null;
  const status: ThrottleStatus = {};
  let found = false;
  for (const match of header.slice(0, 1024).matchAll(INDICATOR)) {
    const key = KEYS[match[1]!.toLowerCase()];
    if (!key || status[key]) continue;
    const indicator: ThrottleIndicator = { level: level(match[2]!), percent: Math.min(100, Number(match[3])) };
    status[key] = indicator;
    found = true;
  }
  return found ? status : null;
}

function indicators(status: ThrottleStatus | null): ThrottleIndicator[] {
  if (!status) return [];
  return [status.requestCount, status.requestTime, status.service].filter((i): i is ThrottleIndicator => !!i);
}

/** Any indicator Black: PubChem is blocking us or is overloaded — stop sending for a while. */
export function isThrottleBlocked(status: ThrottleStatus | null): boolean {
  return indicators(status).some((i) => i.level === "Black");
}

/** Any indicator Red or Black: close to (or over) the limit — do not add a retry. */
export function throttleForbidsRetry(status: ThrottleStatus | null): boolean {
  return indicators(status).some((i) => i.level === "Red" || i.level === "Black");
}
