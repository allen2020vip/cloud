"use client";

import { create } from "zustand";

export type UploadItem = {
  id: string;
  file: File;
  progress: number;
  status: "pending" | "uploading" | "verifying" | "ready" | "error" | "cancelled";
  error?: string;
};

type UploadState = {
  items: UploadItem[];
  add: (files: File[]) => UploadItem[];
  update: (id: string, patch: Partial<UploadItem>) => void;
  clearDone: () => void;
};

type ActiveRequest = { abort: () => void };
const activeRequests = new Map<string, ActiveRequest>();

export const useUploadStore = create<UploadState>((set) => ({
  items: [],
  add: (files) => {
    const created = files.map((file) => ({ id: crypto.randomUUID(), file, progress: 0, status: "pending" as const }));
    set((state) => ({ items: [...state.items, ...created] }));
    return created;
  },
  update: (id, patch) => set((state) => ({ items: state.items.map((item) => item.id === id ? { ...item, ...patch } : item) })),
  clearDone: () => set((state) => ({ items: state.items.filter((item) => item.status !== "ready" && item.status !== "cancelled") })),
}));

const messageFrom = async (response: Response) => {
  const payload = await response.json().catch(() => null);
  return payload?.error?.message ?? `Request failed (${response.status})`;
};

export async function uploadFile(item: UploadItem, update: UploadState["update"]): Promise<boolean> {
  const controller = new AbortController();
  activeRequests.set(item.id, controller);
  update(item.id, { status: "pending", progress: 0, error: undefined });

  try {
    const createResponse = await fetch("/api/v1/uploads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: item.file.name, mimeType: item.file.type || "application/octet-stream", sizeBytes: item.file.size }),
      signal: controller.signal,
    });
    if (!createResponse.ok) throw new Error(await messageFrom(createResponse));
    const session = (await createResponse.json()).data as { uploadId: string; uploadUrl: string };

    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      activeRequests.set(item.id, { abort: () => xhr.abort() });
      xhr.open("PUT", session.uploadUrl);
      xhr.setRequestHeader("Content-Type", item.file.type || "application/octet-stream");
      xhr.upload.onprogress = (event) => update(item.id, { status: "uploading", progress: event.lengthComputable ? Math.round(event.loaded / event.total * 92) : 50 });
      xhr.onerror = () => reject(new Error("Network upload failed"));
      xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
      xhr.onload = () => xhr.status < 300 ? resolve() : reject(new Error("Object storage rejected upload"));
      xhr.send(item.file);
    });

    update(item.id, { status: "verifying", progress: 96 });
    activeRequests.set(item.id, controller);
    const completeResponse = await fetch("/api/v1/uploads/complete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ uploadId: session.uploadId }),
      signal: controller.signal,
    });
    if (!completeResponse.ok) throw new Error(await messageFrom(completeResponse));
    update(item.id, { status: "ready", progress: 100 });
    return true;
  } catch (error) {
    const cancelled = error instanceof DOMException && error.name === "AbortError";
    update(item.id, cancelled ? { status: "cancelled", error: undefined } : { status: "error", error: error instanceof Error ? error.message : "Upload failed" });
    return false;
  } finally {
    activeRequests.delete(item.id);
  }
}

export async function uploadFiles(items: UploadItem[], update: UploadState["update"], concurrency = 3) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const item = items[cursor++];
      await uploadFile(item, update);
    }
  });
  await Promise.all(workers);
}

export function cancelUpload(id: string, update: UploadState["update"]) {
  activeRequests.get(id)?.abort();
  update(id, { status: "cancelled", error: undefined });
}