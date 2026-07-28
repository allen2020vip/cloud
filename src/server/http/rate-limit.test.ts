import { afterEach, describe, expect, it, vi } from "vitest";
import { assertRateLimit, clientAddress, resetRateLimits } from "./rate-limit";

afterEach(() => {
  resetRateLimits();
  vi.useRealTimers();
});

describe("rate limit", () => {
  it("rejects requests after the configured limit", () => {
    assertRateLimit("login:user", 2, 1_000);
    assertRateLimit("login:user", 2, 1_000);
    expect(() => assertRateLimit("login:user", 2, 1_000)).toThrow("RATE_LIMITED");
  });

  it("isolates independent keys", () => {
    assertRateLimit("login:a", 1, 1_000);
    expect(() => assertRateLimit("login:b", 1, 1_000)).not.toThrow();
  });

  it("starts a new window after expiration", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-25T00:00:00Z"));
    assertRateLimit("register:ip", 1, 1_000);
    vi.advanceTimersByTime(1_001);
    expect(() => assertRateLimit("register:ip", 1, 1_000)).not.toThrow();
  });

  it("uses the first forwarded address", () => {
    const request = new Request("https://example.com", { headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" } });
    expect(clientAddress(request)).toBe("203.0.113.7");
  });
});