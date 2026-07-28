import { apiError, ok } from "@/server/http/response";
import { getDb } from "@/server/db/client";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    const share = await getDb().shareLink.findUnique({ where: { token }, include: { file: true } });
    if (!share || !share.isActive || share.file.status !== "READY" || (share.expiresAt && share.expiresAt <= new Date()) || (share.maxDownloads && share.downloadCount >= share.maxDownloads)) throw new Error("FILE_NOT_FOUND");
    return ok({ name: share.file.name, sizeBytes: share.file.sizeBytes.toString(), mimeType: share.file.mimeType, protected: Boolean(share.passwordHash), expiresAt: share.expiresAt });
  } catch (error) { return apiError(error); }
}