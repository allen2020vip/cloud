import { z } from "zod";
import { getDb } from "@/server/db/client";
import { verifyPassword } from "@/server/auth/crypto";
import { createSession } from "@/server/auth/session";
import { apiError, ok } from "@/server/http/response";
import { assertRateLimit, clientAddress } from "@/server/http/rate-limit";

const inputSchema = z.object({ email: z.email().toLowerCase(), password: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const input = inputSchema.parse(await request.json());
    assertRateLimit(`login:${clientAddress(request)}:${input.email}`, 10, 15 * 60 * 1000);
    const user = await getDb().user.findUnique({ where: { email: input.email } });
    if (!user || !(await verifyPassword(user.passwordHash, input.password))) throw new Error("INVALID_CREDENTIALS");
    await createSession(user.id);
    return ok({ id: user.id, name: user.name, email: user.email });
  } catch (error) {
    return apiError(error);
  }
}