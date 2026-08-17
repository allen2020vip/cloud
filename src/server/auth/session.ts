import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { getDb } from "@/server/db/client";
import { parseApiScopes, type ApiScope, type AuthPrincipal } from "@/server/domain/auth";
import { createSecret, hashToken } from "./crypto";

const SESSION_COOKIE = "aether_session";
const ALL_SCOPES: ApiScope[] = ["files:read", "files:write", "shares:write"];

export async function createSession(userId: string) {
  const token = createSecret();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await getDb().session.create({ data: { userId, tokenHash: hashToken(token), expiresAt } });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/",
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await getDb().session.deleteMany({ where: { tokenHash: hashToken(token) } });
  store.delete(SESSION_COOKIE);
}

export async function authenticate(request: NextRequest): Promise<AuthPrincipal> {
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (bearer) {
    const key = await getDb().apiKey.findFirst({
      where: { keyHash: hashToken(bearer), revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      include: { user: true },
    });
    if (!key) throw new Error("UNAUTHORIZED");
    const scopes = parseApiScopes(key.scopes);
    if (!scopes) throw new Error("UNAUTHORIZED");
    await getDb().apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } });
    return { userId: key.user.id, email: key.user.email, name: key.user.name, kind: "api-key", scopes };
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) throw new Error("UNAUTHORIZED");
  const session = await getDb().session.findFirst({
    where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
    include: { user: true },
  });
  if (!session) throw new Error("UNAUTHORIZED");
  return { userId: session.user.id, email: session.user.email, name: session.user.name, kind: "session", scopes: ALL_SCOPES };
}