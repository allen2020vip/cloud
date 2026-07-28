"use client";

import { Check, Clipboard, Link2, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/i18n/copy";

type FileChoice = { id: string; name: string };
type ShareItem = { id: string; token: string; file: FileChoice; expiresAt: string | null; maxDownloads: number | null; downloadCount: number; isActive: boolean };

export function SharePanel({ locale, files }: { locale: Locale; files: FileChoice[] }) {
  const [shares, setShares] = useState<ShareItem[]>([]);
  const [selected, setSelected] = useState("");
  const [password, setPassword] = useState("");
  const [days, setDays] = useState("7");
  const [maxDownloads, setMaxDownloads] = useState("");
  const [copied, setCopied] = useState<string>();

  const load = useCallback(async () => {
    const response = await fetch("/api/v1/shares");
    if (response.ok) setShares((await response.json()).data);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  const selectedFileId = selected || files[0]?.id || "";

  async function createShare() {
    if (!selectedFileId) return;
    const dayCount = Number(days);
    const limit = Number(maxDownloads);
    const response = await fetch("/api/v1/shares", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fileId: selectedFileId,
        password: password || undefined,
        expiresAt: dayCount > 0 ? new Date(Date.now() + dayCount * 86400000).toISOString() : undefined,
        maxDownloads: limit > 0 ? limit : undefined,
      }),
    });
    if (response.ok) {
      setPassword("");
      setMaxDownloads("");
      await load();
    }
  }

  async function copyLink(share: ShareItem) {
    const url = `${window.location.origin}/${locale}/s/${share.token}`;
    await navigator.clipboard.writeText(url);
    setCopied(share.id);
    window.setTimeout(() => setCopied(undefined), 1600);
  }

  async function remove(id: string) {
    if (!window.confirm(locale === "en" ? "Delete this share link?" : "确定删除此分享链接？")) return;
    await fetch(`/api/v1/shares/${id}`, { method: "DELETE" });
    await load();
  }

  return <div className="share-manager">
    <section className="panel share-create"><header><div><h2>{locale === "en" ? "Create a secure link" : "创建安全链接"}</h2><p>{locale === "en" ? "Set expiration, password, and download limits." : "设置有效期、密码和下载次数限制。"}</p></div><Link2 size={20}/></header>{files.length ? <div className="share-form"><label><span>{locale === "en" ? "File" : "文件"}</span><select value={selectedFileId} onChange={event => setSelected(event.target.value)}>{files.map(file => <option key={file.id} value={file.id}>{file.name}</option>)}</select></label><label><span>{locale === "en" ? "Password (optional)" : "访问密码（可选）"}</span><input type="password" value={password} onChange={event => setPassword(event.target.value)} minLength={4}/></label><div><label><span>{locale === "en" ? "Expires in days" : "有效天数"}</span><input type="number" min="0" value={days} onChange={event => setDays(event.target.value)}/></label><label><span>{locale === "en" ? "Download limit" : "下载次数限制"}</span><input type="number" min="0" value={maxDownloads} onChange={event => setMaxDownloads(event.target.value)}/></label></div><button className="button primary" onClick={() => void createShare()}><Plus size={16}/>{locale === "en" ? "Create link" : "创建链接"}</button></div> : <div className="compact-empty">{locale === "en" ? "Upload a file before creating a link." : "请先上传文件，再创建分享链接。"}</div>}</section>
    <section className="panel"><header><div><h2>{locale === "en" ? "Active links" : "分享链接"}</h2><p>{locale === "en" ? "Review downloads and revoke access." : "查看下载次数并随时撤销访问。"}</p></div></header><div className="management-list">{shares.length ? shares.map(share => <div key={share.id}><span className="management-icon"><Link2 size={17}/></span><span><b>{share.file.name}</b><small>{share.downloadCount}{share.maxDownloads ? ` / ${share.maxDownloads}` : ""} {locale === "en" ? "downloads" : "次下载"}{share.expiresAt ? ` · ${new Date(share.expiresAt).toLocaleDateString(locale)}` : ""}</small></span><button className="icon-button" aria-label={locale === "en" ? "Copy link" : "复制链接"} onClick={() => void copyLink(share)}>{copied === share.id ? <Check size={15}/> : <Clipboard size={15}/>}</button><button className="icon-button danger" aria-label={locale === "en" ? "Delete link" : "删除链接"} onClick={() => void remove(share.id)}><Trash2 size={15}/></button></div>) : <div className="compact-empty">{locale === "en" ? "No share links yet." : "尚未创建分享链接。"}</div>}</div></section>
  </div>;
}