import { apiError, ok } from "@/server/http/response";
import { findAvailableShare } from "@/server/services/public-share-service";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    const share = await findAvailableShare(token);
    return ok({ name: share.file.name, sizeBytes: share.file.sizeBytes.toString(), mimeType: share.file.mimeType, protected: Boolean(share.passwordHash), expiresAt: share.expiresAt });
  } catch (error) { return apiError(error); }
}