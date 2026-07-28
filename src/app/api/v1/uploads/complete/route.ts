import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorize } from "@/server/auth/authorize";
import { apiError, ok } from "@/server/http/response";
import { fileService } from "@/server/services";

const schema = z.object({ uploadId: z.uuid() });

export async function POST(request: NextRequest) {
  try {
    const principal = await authorize(request, "files:write");
    const { uploadId } = schema.parse(await request.json());
    return ok(await fileService().completeUpload(principal, uploadId));
  } catch (error) {
    return apiError(error);
  }
}