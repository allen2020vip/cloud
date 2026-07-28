import Link from "next/link";
import { ArrowRight, Boxes, Check, Cloud, Code2, FileText, Image as ImageIcon, LockKeyhole, Play, Sparkles, Upload } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { copy, isLocale } from "@/i18n/copy";
import { notFound } from "next/navigation";

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const other = locale === "en" ? "zh-CN" : "en";
  const features = [
    { icon: LockKeyhole, title: t.private, description: t.privateDesc },
    { icon: Upload, title: t.fast, description: t.fastDesc },
    { icon: Code2, title: t.api, description: t.apiDesc },
  ];
  return <main className="landing">
    <header className="site-header"><Link className="brand" href={`/${locale}`}><span className="brand-mark"><Cloud size={19}/></span>{t.product}</Link><nav>{t.nav.map((item) => <a key={item} href="#features">{item}</a>)}</nav><div className="header-actions"><Link className="locale-link" href={`/${other}`}>{locale === "en" ? "中文" : "EN"}</Link><ThemeToggle/><Link className="button ghost small" href={`/${locale}/login`}>{t.signIn}</Link><Link className="button primary small" href={`/${locale}/login?mode=register`}>{t.start}</Link></div></header>
    <section className="hero"><div className="hero-glow"/><div className="eyebrow"><Sparkles size={14}/>{t.eyebrow}</div><h1>{t.hero.split("\n").map((line) => <span key={line}>{line}</span>)}</h1><p>{t.subtitle}</p><div className="hero-actions"><Link className="button primary large" href={`/${locale}/login?mode=register`}>{t.cta}<ArrowRight size={18}/></Link><Link className="button glass large" href={`/${locale}/dashboard`}><Play size={17} fill="currentColor"/>{t.demo}</Link></div>
      <div className="product-window"><div className="window-bar"><span/><span/><span/><div className="window-title"><LockKeyhole size={12}/>{locale === "en" ? "Private workspace" : "私密工作空间"}</div></div><div className="window-body"><aside><div className="mini-brand"><Cloud size={16}/></div>{[Boxes, FileText, ImageIcon, Code2].map((Icon,i)=><div className={`side-dot ${i===0?'active':''}`} key={i}><Icon size={16}/></div>)}</aside><section className="window-content"><div className="mock-head"><div><small>{locale === "en" ? "Workspace" : "工作空间"}</small><strong>{locale === "en" ? "Recent files" : "最近文件"}</strong></div><div className="mock-upload"><Upload size={14}/>{t.upload}</div></div><div className="mock-stats"><div><small>{t.storage}</small><b>2.4 GB</b><div className="progress"><i style={{width:'24%'}}/></div></div><div><small>{locale==='en'?'Files':'文件'}</small><b>128</b><em>+12</em></div><div><small>{locale==='en'?'Shared':'已分享'}</small><b>9</b><em>+3</em></div></div><div className="mock-grid">{[['Design System.fig','48 MB','violet'],['Product Demo.mov','1.2 GB','blue'],['Brand Assets.zip','285 MB','orange'],['Roadmap.pdf','8.4 MB','red']].map(([name,size,color])=><div className="mock-file" key={name}><span className={`file-visual ${color}`}><FileText size={25}/></span><b>{name}</b><small>{size}</small><i><Check size={11}/></i></div>)}</div></section></div></div>
    </section>
    <section className="trust-row"><span>{locale==='en'?'Built for modern teams':'为现代团队而生'}</span><b>Northstar</b><b>MONO</b><b>ACME</b><b>Vertex</b></section>
    <section className="feature-grid" id="features">{features.map((feature) => { const Icon = feature.icon; return <article key={feature.title}><span><Icon size={22}/></span><h2>{feature.title}</h2><p>{feature.description}</p><a>{locale==='en'?'Learn more':'了解更多'}<ArrowRight size={15}/></a></article>; })}</section>
    <footer><div className="brand"><span className="brand-mark"><Cloud size={18}/></span>{t.product}</div><span>© 2026 {t.product}</span></footer>
  </main>;
}