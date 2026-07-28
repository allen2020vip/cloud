type WindowEntry = { count: number; resetAt: number };

const windows = new Map<string, WindowEntry>();

export function resetRateLimits(): void {
  windows.clear();
}

export function clientAddress(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";
}

export function assertRateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (current.count >= limit) throw new Error("RATE_LIMITED");
  current.count += 1;

  if (windows.size > 10_000) {
    for (const [entryKey, entry] of windows) {
      if (entry.resetAt <= now) windows.delete(entryKey);
    }
  }
}