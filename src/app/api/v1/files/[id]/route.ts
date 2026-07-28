import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorize } from "@/server/auth/authorize";
import { getDb } from "@/server/db/client";
import { apiError, ok } from "@/server/http/response";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  folderId: z.uuid().nullable().optional(),
  restore: z.literal(true).optional(),
}).refine(input => input.name !== undefined || input.folderId !== undefined || input.restore, "At least one change is required");

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const principal = await authorize(request, "files:write");
    const { id } = await context.params;
    const input = patchSchema.parse(await request.json());
    if (input.folderId) {
      const folder = await getDb().folder.findFirst({ where: { id: input.folderId, userId: principal.userId }, select: { id: true } });
      if (!folder) throw new Error("FOLDER_NOT_FOUND");
    }
    if (input.restore) {
      const deleted = await getDb().fileObject.findFirst({ where: { id, userId: principal.userId, status: "DELETED", deletedAt: { not: null } } });
      if (!deleted) throw new Error("FILE_NOT_FOUND");
      await getDb().$transaction(async tx => {
        const charged = await tx.$queryRaw<Array<{ id: string }>>`
          UPDATE "User" SET "usedBytes" = "usedBytes" + ${deleted.sizeBytes}, "updatedAt" = NOW()
          WHERE "id" = ${principal.userId}::uuid AND "usedBytes" + ${deleted.sizeBytes} <= "quotaBytes"
          RETURNING "id"
        `;
        if (!charged.length) throw new Error("QUOTA_EXCEEDED");
        const restored = await tx.fileObject.updateMany({
          where: { id, userId: principal.userId, status: "DELETED", deletedAt: { not: null } },
          data: { status: "READY", deletedAt: null, ...(input.name ? { name: input.name } : {}), ...(input.folderId !== undefined ? { folderId: input.folderId } : {}) },
        });
        if (!restored.count) throw new Error("FILE_NOT_FOUND");
      });
    } else {
      const file = await getDb().fileObject.updateMany({
        where: { id, userId: principal.userId, status: "READY", deletedAt: null },
        data: { ...(input.name ? { name: input.name } : {}), ...(input.folderId !== undefined ? { folderId: input.folderId } : {}) },
      });
      if (!file.count) throw new Error("FILE_NOT_FOUND");
    }
    return ok({ id, name: input.name, folderId: input.folderId, restored: Boolean(input.restore) });
  } catch (error) { return apiError(error); }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const principal = await authorize(request, "files:write");
    const { id } = await context.params;
    const file = await getDb().fileObject.findFirst({ where: { id, userId: principal.userId, status: "READY", deletedAt: null } });
    if (!file) throw new Error("FILE_NOT_FOUND");
    await getDb().$transaction(async (tx) => {
      const claimed = await tx.fileObject.updateMany({
        where: { id, userId: principal.userId, status: "READY", deletedAt: null },
        data: { status: "DELETED", deletedAt: new Date() },
      });
      if (!claimed.count) throw new Error("FILE_NOT_FOUND");
      await tx.user.update({
        where: { id: principal.userId },
        data: { usedBytes: { decrement: file.sizeBytes } },
      });
    });
    return ok({ id, deleted: true });
  } catch (error) { return apiError(error); }
}