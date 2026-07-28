import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorize } from "@/server/auth/authorize";
import { getDb } from "@/server/db/client";
import { apiError, ok } from "@/server/http/response";

const querySchema = z.object({ parentId: z.uuid().optional() });
const createSchema = z.object({ name: z.string().trim().min(1).max(255), parentId: z.uuid().nullable().optional() });

async function assertOwnedFolder(userId: string, folderId: string | null | undefined) {
  if (!folderId) return;
  const folder = await getDb().folder.findFirst({ where: { id: folderId, userId }, select: { id: true } });
  if (!folder) throw new Error("FOLDER_NOT_FOUND");
}

export async function GET(request: NextRequest) {
  try {
    const principal = await authorize(request, "files:read");
    const query = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    const folders = await getDb().folder.findMany({
      where: { userId: principal.userId, parentId: query.parentId ?? null },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      include: { _count: { select: { children: true, files: true } } },
    });
    return ok(folders);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const principal = await authorize(request, "files:write");
    const input = createSchema.parse(await request.json());
    await assertOwnedFolder(principal.userId, input.parentId);
    const folder = await getDb().folder.create({
      data: { userId: principal.userId, name: input.name, parentId: input.parentId ?? null },
    });
    return ok(folder, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}