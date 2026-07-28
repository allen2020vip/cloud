import { createHash, randomBytes } from "node:crypto";
import argon2 from "argon2";

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const createSecret = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const hashPassword = (password: string) => argon2.hash(password, { type: argon2.argon2id });
export const verifyPassword = (hash: string, password: string) => argon2.verify(hash, password);