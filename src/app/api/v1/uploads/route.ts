import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorize } from "@/server/auth/authorize";
import { apiError, ok } from "@/server/http/response";
import { fileService } from "@/server/services";

const inputSchema = z.object({
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().max(255).default("application/octet-stream"),
  sizeBytes: z.number().int().positive(),
  folderId: z.uuid().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const principal = await authorize(request, "files:write");
    const input = inputSchema.parse(await request.json());
    return ok(await fileService().beginUpload(principal, input), { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}