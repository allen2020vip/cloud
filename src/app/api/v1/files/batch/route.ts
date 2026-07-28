import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorize } from "@/server/auth/authorize";
import { getDb } from "@/server/db/client";
import { apiError, ok } from "@/server/http/response";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("delete"), ids: z.array(z.uuid()).min(1).max(100) }),
  z.object({ action: z.literal("move"), ids: z.array(z.uuid()).min(1).max(100), folderId: z.uuid().nullable() }),
  z.object({ action: z.literal("restore"), ids: z.array(z.uuid()).min(1).max(100), folderId: z.uuid().nullable().optional() }),
]);

export async function POST(request: NextRequest) {
  try {
    const principal = await authorize(request, "files:write");
    const input = schema.parse(await request.json());
    const ids = [...new Set(input.ids)];
    if ("folderId" in input && input.folderId) {
      const folder = await getDb().folder.findFirst({ where: { id: input.folderId, userId: principal.userId }, select: { id: true } });
      if (!folder) throw new Error("FOLDER_NOT_FOUND");
    }

    if (input.action === "move") {
      const result = await getDb().fileObject.updateMany({
        where: { id: { in: ids }, userId: principal.userId, status: "READY", deletedAt: null },
        data: { folderId: input.folderId },
      });
      return ok({ action: input.action, affected: result.count });
    }

    const affected = await getDb().$transaction(async tx => {
      const status = input.action === "delete" ? "READY" : "DELETED";
      const files = await tx.fileObject.findMany({
        where: { id: { in: ids }, userId: principal.userId, status },
        select: { id: true, sizeBytes: true },
      });
      if (!files.length) return 0;
      const total = files.reduce((sum, file) => sum + file.sizeBytes, 0n);

      if (input.action === "restore") {
        const charged = await tx.$queryRaw<Array<{ id: string }>>`
          UPDATE "User" SET "usedBytes" = "usedBytes" + ${total}, "updatedAt" = NOW()
          WHERE "id" = ${principal.userId}::uuid AND "usedBytes" + ${total} <= "quotaBytes"
          RETURNING "id"
        `;
        if (!charged.length) throw new Error("QUOTA_EXCEEDED");
        const restored = await tx.fileObject.updateMany({
          where: { id: { in: files.map(file => file.id) }, userId: principal.userId, status: "DELETED" },
          data: { status: "READY", deletedAt: null, ...(input.folderId !== undefined ? { folderId: input.folderId } : {}) },
        });
        if (restored.count !== files.length) throw new Error("FILE_STATE_CONFLICT");
        return restored.count;
      }

      const deleted = await tx.fileObject.updateMany({
        where: { id: { in: files.map(file => file.id) }, userId: principal.userId, status: "READY", deletedAt: null },
        data: { status: "DELETED", deletedAt: new Date() },
      });
      if (deleted.count !== files.length) throw new Error("FILE_STATE_CONFLICT");
      await tx.user.update({ where: { id: principal.userId }, data: { usedBytes: { decrement: total } } });
      return deleted.count;
    });

    return ok({ action: input.action, affected });
  } catch (error) {
    return apiError(error);
  }
}