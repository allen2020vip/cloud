import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { copy, isLocale } from "@/i18n/copy";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: { absolute: copy[locale].product },
    description: locale === "en"
      ? "Secure, private, and fast personal cloud storage."
      : "安全、私密、快速的个人云储存空间。",
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return children;
}