import { describe, expect, it } from "vitest";
import { parseApiScopes } from "./auth";

describe("API scope parsing", () => {
  it("accepts declared API scopes", () => {
    expect(parseApiScopes(["files:read", "shares:write"])).toEqual(["files:read", "shares:write"]);
  });

  it("rejects unknown or empty API scopes", () => {
    expect(parseApiScopes(["admin:all"])).toBeUndefined();
    expect(parseApiScopes([])).toBeUndefined();
  });

  it("rejects non-array JSON values", () => {
    expect(parseApiScopes({ scope: "files:read" })).toBeUndefined();
  });
});