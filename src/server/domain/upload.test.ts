import { describe, expect, it } from "vitest";
import { assertQuota, canTransition } from "./upload";

describe("upload state machine", () => {
  it("allows the verified happy path", () => {
    expect(canTransition("pending", "uploading")).toBe(true);
    expect(canTransition("uploading", "verifying")).toBe(true);
    expect(canTransition("verifying", "ready")).toBe(true);
  });

  it("rejects unsafe state jumps", () => {
    expect(canTransition("pending", "ready")).toBe(false);
    expect(canTransition("ready", "uploading")).toBe(false);
    expect(canTransition("deleted", "ready")).toBe(false);
  });
});

describe("quota policy", () => {
  it("accepts an upload at the exact quota boundary", () => {
    expect(() => assertQuota(900n, 1000n, 100n)).not.toThrow();
  });

  it("rejects invalid size and quota overflow", () => {
    expect(() => assertQuota(0n, 1000n, 0n)).toThrow("INVALID_FILE_SIZE");
    expect(() => assertQuota(900n, 1000n, 101n)).toThrow("QUOTA_EXCEEDED");
  });
});