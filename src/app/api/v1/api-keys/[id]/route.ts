import type { NextRequest } from "next/server";
import { authorizeSession } from "@/server/auth/authorize";
import { getDb } from "@/server/db/client";
import { apiError, ok } from "@/server/http/response";

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const principal = await authorizeSession(request);
    const { id } = await context.params;
    const revoked = await getDb().apiKey.updateMany({
      where: { id, userId: principal.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (!revoked.count) throw new Error("API_KEY_NOT_FOUND");
    return ok({ id, revoked: true });
  } catch (error) {
    return apiError(error);
  }
}