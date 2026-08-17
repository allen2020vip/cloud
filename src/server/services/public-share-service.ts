import { getDb } from "@/server/db/client";

export async function findAvailableShare(token: string) {
  const share = await getDb().shareLink.findUnique({ where: { token }, include: { file: true } });
  const isUnavailable = !share
    || !share.isActive
    || share.file.status !== "READY"
    || (share.expiresAt !== null && share.expiresAt <= new Date())
    || (share.maxDownloads !== null && share.downloadCount >= share.maxDownloads);

  if (isUnavailable) throw new Error("SHARE_NOT_FOUND");
  return share;
}