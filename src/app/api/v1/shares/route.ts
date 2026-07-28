import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorize } from "@/server/auth/authorize";
import { createSecret, hashPassword } from "@/server/auth/crypto";
import { getDb } from "@/server/db/client";
import { apiError, ok } from "@/server/http/response";

const schema = z.object({
  fileId: z.uuid(),
  password: z.string().min(4).max(128).optional(),
  expiresAt: z.iso.datetime().optional(),
  maxDownloads: z.number().int().positive().max(100000).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const principal = await authorize(request, "files:read");
    const shares = await getDb().shareLink.findMany({ where: { userId: principal.userId }, include: { file: true }, orderBy: { createdAt: "desc" } });
    return ok(shares.map((share) => ({ ...share, passwordHash: undefined, file: { id: share.file.id, name: share.file.name } })));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const principal = await authorize(request, "shares:write");
    const input = schema.parse(await request.json());
    const file = await getDb().fileObject.findFirst({ where: { id: input.fileId, userId: principal.userId, status: "READY" } });
    if (!file) throw new Error("FILE_NOT_FOUND");
    const share = await getDb().shareLink.create({
      data: {
        userId: principal.userId,
        fileId: file.id,
        token: createSecret(24),
        passwordHash: input.password ? await hashPassword(input.password) : null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        maxDownloads: input.maxDownloads,
      },
    });
    return ok({ ...share, passwordHash: undefined }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}