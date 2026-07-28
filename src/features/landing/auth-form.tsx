"use client";

import Link from "next/link";
import { ArrowLeft, Cloud, LoaderCircle } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { copy, type Locale } from "@/i18n/copy";

export function AuthForm({ locale }: { locale: Locale }) {
  const search = useSearchParams();
  const router = useRouter();
  const [register, setRegister] = useState(search.get("mode") === "register");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const t = copy[locale];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError("");
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    const response = await fetch(`/api/v1/auth/${register ? "register" : "login"}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const payload = await response.json();
    setPending(false);
    if (!response.ok) return setError(payload.error?.message ?? "Request failed");
    router.push(`/${locale}/dashboard`); router.refresh();
  }
  return <main className="auth-page"><Link href={`/${locale}`} className="auth-back"><ArrowLeft size={17}/>{t.back}</Link><section className="auth-card"><Link className="brand auth-brand" href={`/${locale}`}><span className="brand-mark"><Cloud size={19}/></span>{t.product}</Link><div><h1>{register ? t.registerTitle : t.loginTitle}</h1><p>{t.secure}</p></div><form onSubmit={submit}>{register && <label>{t.name}<input name="name" required minLength={2} autoComplete="name" placeholder={locale==='en'?'Your name':'你的姓名'}/></label>}<label>{t.email}<input name="email" type="email" required autoComplete="email" placeholder="you@example.com"/></label><label>{t.password}<input name="password" type="password" required minLength={8} autoComplete={register?'new-password':'current-password'} placeholder="••••••••"/></label>{error && <p className="form-error">{error}</p>}<button className="button primary auth-submit" disabled={pending}>{pending && <LoaderCircle className="spin" size={17}/>} {register ? t.registering : t.loggingIn}</button></form><div className="auth-switch">{register?t.hasAccount:t.noAccount}<button onClick={()=>{setRegister(!register);setError('')}}>{register?t.signIn:t.start}</button></div></section><p className="auth-foot">{t.product} · {locale==='en'?'Privacy first cloud storage':'隐私优先的云端存储'}</p></main>;
}