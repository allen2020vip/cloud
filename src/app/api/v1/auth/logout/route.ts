import { destroySession } from "@/server/auth/session";
import { apiError, ok } from "@/server/http/response";

export async function POST() {
  try {
    await destroySession();
    return ok({ signedOut: true });
  } catch (error) {
    return apiError(error);
  }
}