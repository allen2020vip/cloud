import { notFound } from "next/navigation";
import { PublicShare } from "@/features/shares/public-share";
import { isLocale } from "@/i18n/copy";

export default async function SharePage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  if (!isLocale(locale)) notFound();
  return <PublicShare locale={locale} token={token}/>;
}