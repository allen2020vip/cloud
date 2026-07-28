import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorize } from "@/server/auth/authorize";
import { getDb } from "@/server/db/client";
import { apiError, ok } from "@/server/http/response";

const patchSchema = z.object({ isActive: z.boolean() });

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const principal = await authorize(request, "shares:write");
    const { id } = await context.params;
    const input = patchSchema.parse(await request.json());
    const updated = await getDb().shareLink.updateMany({
      where: { id, userId: principal.userId },
      data: { isActive: input.isActive },
    });
    if (!updated.count) throw new Error("SHARE_NOT_FOUND");
    return ok({ id, isActive: input.isActive });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const principal = await authorize(request, "shares:write");
    const { id } = await context.params;
    const deleted = await getDb().shareLink.deleteMany({ where: { id, userId: principal.userId } });
    if (!deleted.count) throw new Error("SHARE_NOT_FOUND");
    return ok({ id, deleted: true });
  } catch (error) {
    return apiError(error);
  }
}