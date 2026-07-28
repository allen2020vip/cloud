"use client";

import { Archive, Download, File, FileText, Image, Pencil, Share2, Trash2, Video } from "lucide-react";
import type { Locale } from "@/i18n/copy";

export type FileItem = { id: string; name: string; mimeType: string; sizeBytes: string; createdAt: string };

const fileIcon = (mime: string) => mime.startsWith("image/") ? Image : mime.startsWith("video/") ? Video : mime.includes("zip") ? Archive : mime.includes("pdf") ? FileText : File;
const formatBytes = (value: string) => {
  const size = Number(value);
  if (!size) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(units.length - 1, Math.floor(Math.log(size) / Math.log(1024)));
  return `${(size / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
};

export function FileBrowser({ locale, files, loading, embedded = false, onChanged, onShare }: { locale: Locale; files: FileItem[]; loading: boolean; embedded?: boolean; onChanged: () => void; onShare?: () => void }) {
  async function download(id: string) {
    const response = await fetch(`/api/v1/files/${id}/download`, { method: "POST" });
    if (response.ok) window.location.assign((await response.json()).data.url);
  }

  async function rename(file: FileItem) {
    const name = window.prompt(locale === "en" ? "New file name" : "新的文件名", file.name)?.trim();
    if (!name || name === file.name) return;
    const response = await fetch(`/api/v1/files/${file.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
    if (response.ok) onChanged();
  }

  async function remove(file: FileItem) {
    if (!window.confirm(locale === "en" ? `Delete ${file.name}?` : `确定删除 ${file.name}？`)) return;
    const response = await fetch(`/api/v1/files/${file.id}`, { method: "DELETE" });
    if (response.ok) onChanged();
  }

  if (loading) return <div className="skeleton-list">{[1, 2, 3, 4].map(index => <i key={index}/>)}</div>;
  if (!files.length) return <div className="empty-state"><span><File size={28}/></span><h3>{locale === "en" ? "No files here yet" : "这里还没有文件"}</h3><p>{locale === "en" ? "Drop files here, or choose Upload files." : "拖放文件到这里，或点击上传按钮。"}</p></div>;

  return <div className={embedded ? "file-table embedded" : "panel file-table"}>
    <div className="file-row table-head"><span>{locale === "en" ? "Name" : "文件名"}</span><span>{locale === "en" ? "Size" : "大小"}</span><span>{locale === "en" ? "Modified" : "修改时间"}</span><span>{locale === "en" ? "Status" : "状态"}</span><span/></div>
    {files.map(file => {
      const Icon = fileIcon(file.mimeType);
      return <div className="file-row" key={file.id}><button className="file-name-action" onClick={() => void download(file.id)}><i className="type-icon"><Icon size={19}/></i><b>{file.name}</b></button><span>{formatBytes(file.sizeBytes)}</span><span>{new Date(file.createdAt).toLocaleDateString(locale)}</span><span><em className="status-dot"/>{locale === "en" ? "Ready" : "可用"}</span><span className="file-actions"><button aria-label={locale === "en" ? "Download" : "下载"} onClick={() => void download(file.id)}><Download size={15}/></button>{!embedded && <><button aria-label={locale === "en" ? "Rename" : "重命名"} onClick={() => void rename(file)}><Pencil size={14}/></button><button aria-label={locale === "en" ? "Share" : "分享"} onClick={onShare}><Share2 size={14}/></button><button className="danger" aria-label={locale === "en" ? "Delete" : "删除"} onClick={() => void remove(file)}><Trash2 size={14}/></button></>}</span></div>;
    })}
  </div>;
}