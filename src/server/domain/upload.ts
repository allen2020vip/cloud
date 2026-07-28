export const uploadStates = [
  "pending",
  "uploading",
  "verifying",
  "ready",
  "failed",
  "deleted",
] as const;

export type UploadState = (typeof uploadStates)[number];

const transitions: Record<UploadState, readonly UploadState[]> = {
  pending: ["uploading", "failed", "deleted"],
  uploading: ["verifying", "failed", "deleted"],
  verifying: ["ready", "failed", "deleted"],
  ready: ["deleted"],
  failed: ["pending", "deleted"],
  deleted: [],
};

export function canTransition(from: UploadState, to: UploadState): boolean {
  return transitions[from].includes(to);
}

export function assertQuota(used: bigint, quota: bigint, incoming: bigint): void {
  if (incoming <= 0n) throw new Error("INVALID_FILE_SIZE");
  if (used + incoming > quota) throw new Error("QUOTA_EXCEEDED");
}