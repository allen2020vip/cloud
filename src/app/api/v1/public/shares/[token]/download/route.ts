import { z } from "zod";
import { apiError, ok } from "@/server/http/response";
import { getDb } from "@/server/db/client";
import { verifyPassword } from "@/server/auth/crypto";
import { S3ObjectStorage } from "@/server/storage/s3-storage";
import { getEnv } from "@/server/config/env";

const schema = z.object({ password: z.string().optional() });

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    const input = schema.parse(await request.json().catch(() => ({})));
    const share = await getDb().shareLink.findUnique({ where: { token }, include: { file: true } });
    if (!share || !share.isActive || share.file.status !== "READY" || (share.expiresAt && share.expiresAt <= new Date()) || (share.maxDownloads && share.downloadCount >= share.maxDownloads)) throw new Error("FILE_NOT_FOUND");
    if (share.passwordHash && (!input.password || !(await verifyPassword(share.passwordHash, input.password)))) throw new Error("INVALID_CREDENTIALS");
    const claimed = await getDb().shareLink.updateMany({
      where: {
        id: share.id,
        isActive: true,
        ...(share.maxDownloads ? { downloadCount: { lt: share.maxDownloads } } : {}),
      },
      data: { downloadCount: { increment: 1 } },
    });
    if (!claimed.count) throw new Error("FILE_NOT_FOUND");
    const expiresIn = getEnv().DOWNLOAD_URL_TTL_SECONDS;
    return ok({ url: await new S3ObjectStorage().createDownloadUrl(share.file.objectKey, share.file.name, expiresIn), expiresIn });
  } catch (error) { return apiError(error); }
}