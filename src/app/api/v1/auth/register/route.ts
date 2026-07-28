import { z } from "zod";
import { getDb } from "@/server/db/client";
import { hashPassword } from "@/server/auth/crypto";
import { createSession } from "@/server/auth/session";
import { apiError, ok } from "@/server/http/response";
import { assertRateLimit, clientAddress } from "@/server/http/rate-limit";

const inputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.email().toLowerCase(),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  try {
    const input = inputSchema.parse(await request.json());
    assertRateLimit(`register:${clientAddress(request)}`, 5, 60 * 60 * 1000);
    const exists = await getDb().user.findUnique({ where: { email: input.email } });
    if (exists) throw new Error("EMAIL_EXISTS");
    const user = await getDb().user.create({
      data: { name: input.name, email: input.email, passwordHash: await hashPassword(input.password) },
      select: { id: true, name: true, email: true },
    });
    await createSession(user.id);
    return ok(user, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}