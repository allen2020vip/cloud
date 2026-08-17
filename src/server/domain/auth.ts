import { z } from "zod";

export const apiScopes = ["files:read", "files:write", "shares:write"] as const;
export type ApiScope = (typeof apiScopes)[number];

export const apiScopeListSchema = z.array(z.enum(apiScopes)).min(1);

export function parseApiScopes(value: unknown): ApiScope[] | undefined {
  const result = apiScopeListSchema.safeParse(value);
  return result.success ? result.data : undefined;
}

export type AuthPrincipal = {
  userId: string;
  email: string;
  name: string;
  kind: "session" | "api-key";
  scopes: readonly ApiScope[];
};

export function hasScope(principal: AuthPrincipal, scope: ApiScope): boolean {
  return principal.kind === "session" || principal.scopes.includes(scope);
}