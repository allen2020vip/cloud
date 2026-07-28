export const apiScopes = ["files:read", "files:write", "shares:write"] as const;
export type ApiScope = (typeof apiScopes)[number];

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