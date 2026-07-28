"use client";

import { Cloud, Download, FileText, LoaderCircle, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { copy, type Locale } from "@/i18n/copy";

export function PublicShare({ locale, token }: { locale: Locale; token: string }) {
  const t = copy[locale];
  const [file,setFile]=useState<{name:string;sizeBytes:string;protected:boolean}|null>(null); const [password,setPassword]=useState(''); const [error,setError]=useState(''); const [pending,setPending]=useState(false);
  useEffect(()=>{const timer=setTimeout(()=>{fetch(`/api/v1/public/shares/${token}`).then(r=>r.json()).then(j=>setFile(j.data??null))},0);return()=>clearTimeout(timer)},[token]);
  async function download(){setPending(true);setError('');const r=await fetch(`/api/v1/public/shares/${token}/download`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password})});const j=await r.json();setPending(false);if(!r.ok)return setError(locale==='en'?'Unable to download. Check the password or link.':'无法下载，请检查密码或链接是否有效。');location.href=j.data.url}
  return <main className="share-page"><Link href={`/${locale}`} className="brand"><span className="brand-mark"><Cloud size={18}/></span>{t.product}</Link><section className="share-card">{file?<><span className="share-file-icon"><FileText size={32}/></span><small>{locale==='en'?'A file was shared with you':'有人与你分享了一个文件'}</small><h1>{file.name}</h1><p>{(Number(file.sizeBytes)/1024/1024).toFixed(1)} MB · {locale==='en'?'Secure temporary download':'安全的临时下载链接'}</p>{file.protected&&<label><LockKeyhole size={16}/><input value={password} onChange={e=>setPassword(e.target.value)} type="password" placeholder={locale==='en'?'Enter password':'输入分享密码'}/></label>}{error&&<p className="form-error">{error}</p>}<button className="button primary large" onClick={download} disabled={pending}>{pending?<LoaderCircle className="spin" size={18}/>:<Download size={18}/>} {locale==='en'?'Download file':'下载文件'}</button></>:<><LoaderCircle className="spin" size={28}/><p>{locale==='en'?'Loading secure link…':'正在加载安全链接…'}</p></>}</section><small className="share-foot">{locale==='en'?`Shared securely with ${t.product}`:`由${t.product}提供安全分享`}</small></main>
}