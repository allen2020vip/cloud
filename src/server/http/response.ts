import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, init);
}

export function apiError(error: unknown) {
  const requestId = crypto.randomUUID();
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "Request validation failed", details: error.issues, requestId } },
      { status: 400 },
    );
  }

  const code = error instanceof Error ? error.message : "INTERNAL_ERROR";
  const known: Record<string, [number, string]> = {
    UNAUTHORIZED: [401, "Authentication required"],
    FORBIDDEN: [403, "Insufficient permission"],
    EMAIL_EXISTS: [409, "Email is already registered"],
    INVALID_CREDENTIALS: [401, "Email or password is incorrect"],
    RATE_LIMITED: [429, "Too many requests, please try again later"],
    QUOTA_EXCEEDED: [413, "Storage quota exceeded"],
    FILE_NOT_FOUND: [404, "File not found"],
    FOLDER_NOT_FOUND: [404, "Folder not found"],
    FOLDER_NOT_EMPTY: [409, "Folder must be empty before deletion"],
    INVALID_FOLDER_MOVE: [409, "Folder cannot be moved into itself or its descendants"],
    FILE_STATE_CONFLICT: [409, "One or more files changed during the operation"],
    API_KEY_NOT_FOUND: [404, "API key not found"],
    SHARE_NOT_FOUND: [404, "Share link not found"],
    UPLOAD_EXPIRED: [410, "Upload session expired"],
    UPLOAD_SIZE_MISMATCH: [409, "Uploaded object size does not match"],
    UPLOAD_ALREADY_PROCESSING: [409, "Upload is already being verified"],
  };
  const [status, message] = known[code] ?? [500, "Unexpected server error"];
  if (status === 500) {
    console.error("Unhandled API error", { requestId, error });
  }
  return NextResponse.json({ error: { code, message, requestId } }, { status });
}