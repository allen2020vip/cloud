import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorizeSession } from "@/server/auth/authorize";
import { createSecret, hashToken } from "@/server/auth/crypto";
import { apiScopeListSchema, parseApiScopes } from "@/server/domain/auth";
import { getDb } from "@/server/db/client";
import { apiError, ok } from "@/server/http/response";

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  scopes: apiScopeListSchema,
  expiresAt: z.iso.datetime().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const principal = await authorizeSession(request);
    const keys = await getDb().apiKey.findMany({
      where: { userId: principal.userId },
      select: { id: true, name: true, prefix: true, scopes: true, expiresAt: true, lastUsedAt: true, revokedAt: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    return ok(keys.map(({ scopes, ...key }) => ({ ...key, scopes: parseApiScopes(scopes) ?? [] })));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const principal = await authorizeSession(request);
    const input = schema.parse(await request.json());
    const secret = `aeth_${createSecret(32)}`;
    const key = await getDb().apiKey.create({
      data: { userId: principal.userId, name: input.name, prefix: secret.slice(0, 12), keyHash: hashToken(secret), scopes: input.scopes, expiresAt: input.expiresAt ? new Date(input.expiresAt) : null },
    });
    return ok({ id: key.id, name: key.name, prefix: key.prefix, secret, scopes: key.scopes }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}