"use client";

import { Check, Clipboard, KeyRound, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/i18n/copy";

type ApiKeyItem = {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  createdAt: string;
  revokedAt: string | null;
};

export function ApiKeyPanel({ locale }: { locale: Locale }) {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [secret, setSecret] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/v1/api-keys");
    if (response.ok) setKeys((await response.json()).data);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function createKey() {
    const name = window.prompt(locale === "en" ? "Key name" : "密钥名称", "My integration")?.trim();
    if (!name) return;
    setBusy(true);
    const response = await fetch("/api/v1/api-keys", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, scopes: ["files:read", "files:write", "shares:write"] }),
    });
    if (response.ok) {
      setSecret((await response.json()).data.secret);
      await load();
    }
    setBusy(false);
  }

  async function revoke(id: string) {
    if (!window.confirm(locale === "en" ? "Revoke this key?" : "确定撤销此密钥？")) return;
    await fetch(`/api/v1/api-keys/${id}`, { method: "DELETE" });
    await load();
  }

  async function copySecret() {
    if (!secret) return;
    await navigator.clipboard.writeText(secret);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return <section className="panel api-manager">
    <header><div><h2>{locale === "en" ? "API keys" : "API 密钥"}</h2><p>{locale === "en" ? "Scoped credentials for apps and automations." : "供应用与自动化使用的细粒度凭据。"}</p></div><button className="button primary small" disabled={busy} onClick={() => void createKey()}><Plus size={15}/>{locale === "en" ? "New key" : "新建密钥"}</button></header>
    {secret && <div className="secret-reveal"><div><KeyRound size={18}/><span><b>{locale === "en" ? "Copy it now" : "请立即复制"}</b><small>{locale === "en" ? "This secret will not be shown again." : "此密钥之后不会再次显示。"}</small></span></div><code>{secret}</code><button className="button ghost small" onClick={() => void copySecret()}>{copied ? <Check size={15}/> : <Clipboard size={15}/>}{copied ? (locale === "en" ? "Copied" : "已复制") : (locale === "en" ? "Copy" : "复制")}</button></div>}
    <div className="management-list">{keys.length ? keys.map(key => <div key={key.id}><span className="management-icon"><KeyRound size={17}/></span><span><b>{key.name}</b><small><code>{key.prefix}••••</code> · {key.scopes.join(", ")}</small></span><em className={key.revokedAt ? "muted-status" : "active-status"}>{key.revokedAt ? (locale === "en" ? "Revoked" : "已撤销") : (locale === "en" ? "Active" : "使用中")}</em>{!key.revokedAt && <button className="icon-button danger" aria-label={locale === "en" ? "Revoke key" : "撤销密钥"} onClick={() => void revoke(key.id)}><Trash2 size={15}/></button>}</div>) : <div className="compact-empty">{locale === "en" ? "No API keys yet." : "尚未创建 API 密钥。"}</div>}</div>
  </section>;
}