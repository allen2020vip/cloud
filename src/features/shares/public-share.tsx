"use client";

import { CircleAlert, Cloud, Download, FileText, LoaderCircle, LockKeyhole, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { copy, type Locale } from "@/i18n/copy";

type SharedFile = { name: string; sizeBytes: string; protected: boolean };
type ShareState =
  | { status: "loading" }
  | { status: "ready"; file: SharedFile }
  | { status: "error"; reason: "unavailable" | "network" };

const parseResponse = async (response: Response) => response.json().catch(() => null);

export function PublicShare({ locale, token }: { locale: Locale; token: string }) {
  const t = copy[locale];
  const [share, setShare] = useState<ShareState>({ status: "loading" });
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const loadShare = useCallback(async (signal?: AbortSignal) => {
    setShare({ status: "loading" });
    try {
      const response = await fetch(`/api/v1/public/shares/${encodeURIComponent(token)}`, { signal });
      const body = await parseResponse(response);
      if (!response.ok || !body?.data) {
        setShare({ status: "error", reason: response.status === 404 ? "unavailable" : "network" });
        return;
      }
      setShare({ status: "ready", file: body.data });
    } catch (requestError) {
      if (!(requestError instanceof DOMException && requestError.name === "AbortError")) {
        setShare({ status: "error", reason: "network" });
      }
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => { void loadShare(controller.signal); }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadShare]);

  async function download() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/public/shares/${encodeURIComponent(token)}/download`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const body = await parseResponse(response);
      if (!response.ok || !body?.data?.url) {
        setError(locale === "en" ? "Unable to download. Check the password or link." : "无法下载，请检查密码或链接是否有效。");
        return;
      }
      window.location.assign(body.data.url);
    } catch {
      setError(locale === "en" ? "The network request failed. Please try again." : "网络请求失败，请稍后重试。");
    } finally {
      setPending(false);
    }
  }

  const errorTitle = share.status === "error" && share.reason === "unavailable"
    ? (locale === "en" ? "This share link is unavailable" : "此分享链接已失效")
    : (locale === "en" ? "This page could not load" : "页面暂时无法加载");
  const errorDetail = share.status === "error" && share.reason === "unavailable"
    ? (locale === "en" ? "It may have expired, reached its download limit, or been removed." : "链接可能已过期、达到下载次数限制或已被删除。")
    : (locale === "en" ? "Check your connection and try again." : "请检查网络连接后重试。");

  return <main className="share-page">
    <Link href={`/${locale}`} className="brand"><span className="brand-mark"><Cloud size={18}/></span>{t.product}</Link>
    <section className="share-card">
      {share.status === "loading" && <><LoaderCircle className="spin" size={28}/><p>{locale === "en" ? "Loading secure link…" : "正在加载安全链接…"}</p></>}
      {share.status === "error" && <><span className="share-file-icon share-error-icon"><CircleAlert size={32}/></span><h1>{errorTitle}</h1><p>{errorDetail}</p><button className="button primary large" onClick={() => void loadShare()}><RefreshCw size={18}/>{locale === "en" ? "Try again" : "重新加载"}</button></>}
      {share.status === "ready" && <><span className="share-file-icon"><FileText size={32}/></span><small>{locale === "en" ? "A file was shared with you" : "有人与你分享了一个文件"}</small><h1>{share.file.name}</h1><p>{(Number(share.file.sizeBytes) / 1024 / 1024).toFixed(1)} MB · {locale === "en" ? "Secure temporary download" : "安全的临时下载链接"}</p>{share.file.protected && <label><LockKeyhole size={16}/><input value={password} onChange={event => setPassword(event.target.value)} type="password" placeholder={locale === "en" ? "Enter password" : "输入分享密码"}/></label>}{error && <p className="form-error">{error}</p>}<button className="button primary large" onClick={() => void download()} disabled={pending}>{pending ? <LoaderCircle className="spin" size={18}/> : <Download size={18}/>} {locale === "en" ? "Download file" : "下载文件"}</button></>}
    </section>
    <small className="share-foot">{locale === "en" ? `Shared securely with ${t.product}` : `由${t.product}提供安全分享`}</small>
  </main>;
}
