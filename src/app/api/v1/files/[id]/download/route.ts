import type { NextRequest } from "next/server";
import { authorize } from "@/server/auth/authorize";
import { apiError, ok } from "@/server/http/response";
import { fileService } from "@/server/services";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const principal = await authorize(request, "files:read");
    const { id } = await context.params;
    return ok(await fileService().createDownload(principal, id));
  } catch (error) {
    return apiError(error);
  }
}