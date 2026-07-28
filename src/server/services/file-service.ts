import { randomUUID } from "node:crypto";
import { getDb } from "@/server/db/client";
import { getEnv } from "@/server/config/env";
import { assertQuota } from "@/server/domain/upload";
import type { AuthPrincipal } from "@/server/domain/auth";
import type { ObjectStorage } from "@/server/storage/object-storage";

export class FileService {
  constructor(private readonly storage: ObjectStorage) {}

  async list(principal: AuthPrincipal, input: { query?: string; folderId?: string; cursor?: string; limit?: number; trash?: boolean } = {}) {
    const limit = Math.min(input.limit ?? 100, 100);
    const [user, files] = await Promise.all([
      getDb().user.findUniqueOrThrow({ where: { id: principal.userId }, select: { usedBytes: true, quotaBytes: true } }),
      getDb().fileObject.findMany({
        where: {
          userId: principal.userId,
          status: input.trash ? "DELETED" : "READY",
          deletedAt: input.trash ? { not: null } : null,
          ...(input.folderId ? { folderId: input.folderId } : {}),
          ...(input.query ? { name: { contains: input.query, mode: "insensitive" as const } } : {}),
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
      }),
    ]);
    const hasMore = files.length > limit;
    const page = hasMore ? files.slice(0, limit) : files;
    return {
      usage: { usedBytes: user.usedBytes.toString(), quotaBytes: user.quotaBytes.toString() },
      files: page.map((file) => ({ ...file, sizeBytes: file.sizeBytes.toString() })),
      nextCursor: hasMore ? page.at(-1)?.id ?? null : null,
    };
  }

  async beginUpload(principal: AuthPrincipal, input: { name: string; mimeType: string; sizeBytes: number; folderId?: string }) {
    const env = getEnv();
    if (input.sizeBytes > env.UPLOAD_MAX_BYTES) throw new Error("QUOTA_EXCEEDED");
    const user = await getDb().user.findUniqueOrThrow({ where: { id: principal.userId } });
    assertQuota(user.usedBytes, user.quotaBytes, BigInt(input.sizeBytes));
    if (input.folderId) {
      const folder = await getDb().folder.findFirst({ where: { id: input.folderId, userId: principal.userId }, select: { id: true } });
      if (!folder) throw new Error("FOLDER_NOT_FOUND");
    }

    const objectKey = `users/${principal.userId}/${randomUUID()}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const file = await getDb().fileObject.create({
      data: {
        name: input.name,
        objectKey,
        mimeType: input.mimeType || "application/octet-stream",
        sizeBytes: BigInt(input.sizeBytes),
        userId: principal.userId,
        folderId: input.folderId,
        uploads: { create: { userId: principal.userId, expiresAt } },
      },
      include: { uploads: true },
    });
    const uploadUrl = await this.storage.createUploadUrl({
      objectKey,
      contentType: file.mimeType,
      sizeBytes: input.sizeBytes,
      expiresInSeconds: 900,
    });
    return { fileId: file.id, uploadId: file.uploads[0].id, uploadUrl, expiresAt };
  }

  async completeUpload(principal: AuthPrincipal, uploadId: string) {
    const upload = await getDb().uploadSession.findFirst({
      where: { id: uploadId, userId: principal.userId },
      include: { file: true },
    });
    if (!upload) throw new Error("FILE_NOT_FOUND");
    if (upload.completedAt && upload.file.status === "READY") {
      return { fileId: upload.fileId, status: "ready" as const };
    }
    if (upload.expiresAt <= new Date()) throw new Error("UPLOAD_EXPIRED");
    const object = await this.storage.stat(upload.file.objectKey);
    if (BigInt(object.sizeBytes) !== upload.file.sizeBytes) {
      await this.storage.remove(upload.file.objectKey);
      throw new Error("UPLOAD_SIZE_MISMATCH");
    }
    await getDb().$transaction(async (tx) => {
      const claimed = await tx.fileObject.updateMany({
        where: { id: upload.fileId, userId: principal.userId, status: "PENDING" },
        data: { status: "VERIFYING" },
      });
      if (!claimed.count) {
        const current = await tx.fileObject.findUnique({ where: { id: upload.fileId }, select: { status: true } });
        if (current?.status === "READY") return;
        throw new Error("UPLOAD_ALREADY_PROCESSING");
      }

      const charged = await tx.$queryRaw<Array<{ id: string }>>`
        UPDATE "User"
        SET "usedBytes" = "usedBytes" + ${upload.file.sizeBytes}, "updatedAt" = NOW()
        WHERE "id" = ${principal.userId}::uuid
          AND "usedBytes" + ${upload.file.sizeBytes} <= "quotaBytes"
        RETURNING "id"
      `;
      if (!charged.length) throw new Error("QUOTA_EXCEEDED");

      await tx.fileObject.update({ where: { id: upload.fileId }, data: { status: "READY" } });
      await tx.uploadSession.update({ where: { id: upload.id }, data: { completedAt: new Date() } });
    });
    return { fileId: upload.fileId, status: "ready" as const };
  }

  async createDownload(principal: AuthPrincipal, fileId: string) {
    const file = await getDb().fileObject.findFirst({ where: { id: fileId, userId: principal.userId, status: "READY", deletedAt: null } });
    if (!file) throw new Error("FILE_NOT_FOUND");
    const expiresIn = getEnv().DOWNLOAD_URL_TTL_SECONDS;
    return { url: await this.storage.createDownloadUrl(file.objectKey, file.name, expiresIn), expiresIn };
  }
}