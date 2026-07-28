import type { NextRequest } from "next/server";
import { hasScope, type ApiScope } from "@/server/domain/auth";
import { authenticate } from "./session";

export async function authorize(request: NextRequest, scope: ApiScope) {
  const principal = await authenticate(request);
  if (!hasScope(principal, scope)) throw new Error("FORBIDDEN");
  return principal;
}

export async function authorizeSession(request: NextRequest) {
  const principal = await authenticate(request);
  if (principal.kind !== "session") throw new Error("FORBIDDEN");
  return principal;
}