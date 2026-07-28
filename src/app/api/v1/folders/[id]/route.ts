import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorize } from "@/server/auth/authorize";
import { getDb } from "@/server/db/client";
import { apiError, ok } from "@/server/http/response";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  parentId: z.uuid().nullable().optional(),
}).refine(input => input.name !== undefined || input.parentId !== undefined, "At least one change is required");

async function assertValidParent(userId: string, folderId: string, parentId: string | null | undefined) {
  if (!parentId) return;
  if (parentId === folderId) throw new Error("INVALID_FOLDER_MOVE");

  let currentId: string | null = parentId;
  for (let depth = 0; depth < 128 && currentId; depth += 1) {
    const current: { id: string; parentId: string | null } | null = await getDb().folder.findFirst({
      where: { id: currentId, userId },
      select: { id: true, parentId: true },
    });
    if (!current) throw new Error("FOLDER_NOT_FOUND");
    if (current.id === folderId) throw new Error("INVALID_FOLDER_MOVE");
    currentId = current.parentId;
  }
  if (currentId) throw new Error("INVALID_FOLDER_MOVE");
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const principal = await authorize(request, "files:write");
    const { id } = await context.params;
    const input = patchSchema.parse(await request.json());
    await assertValidParent(principal.userId, id, input.parentId);
    const updated = await getDb().folder.updateMany({
      where: { id, userId: principal.userId },
      data: { ...(input.name !== undefined ? { name: input.name } : {}), ...(input.parentId !== undefined ? { parentId: input.parentId } : {}) },
    });
    if (!updated.count) throw new Error("FOLDER_NOT_FOUND");
    return ok({ id, name: input.name, parentId: input.parentId });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const principal = await authorize(request, "files:write");
    const { id } = await context.params;
    const folder = await getDb().folder.findFirst({
      where: { id, userId: principal.userId },
      select: { id: true, _count: { select: { children: true, files: true } } },
    });
    if (!folder) throw new Error("FOLDER_NOT_FOUND");
    if (folder._count.children || folder._count.files) throw new Error("FOLDER_NOT_EMPTY");
    await getDb().folder.deleteMany({ where: { id, userId: principal.userId } });
    return ok({ id, deleted: true });
  } catch (error) {
    return apiError(error);
  }
}