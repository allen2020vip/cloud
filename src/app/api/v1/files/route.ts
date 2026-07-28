import { z } from "zod";
import type { NextRequest } from "next/server";
import { authorize } from "@/server/auth/authorize";
import { apiError, ok } from "@/server/http/response";
import { fileService } from "@/server/services";

const querySchema = z.object({
  q: z.string().trim().max(255).optional(),
  folderId: z.uuid().optional(),
  cursor: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  trash: z.enum(["true", "false"]).transform(value => value === "true").optional(),
});

export async function GET(request: NextRequest) {
  try {
    const principal = await authorize(request, "files:read");
    const query = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    return ok(await fileService().list(principal, { query: query.q, folderId: query.folderId, cursor: query.cursor, limit: query.limit, trash: query.trash }));
  } catch (error) {
    return apiError(error);
  }
}