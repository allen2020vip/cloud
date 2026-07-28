import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/features/landing/auth-form";
import { isLocale } from "@/i18n/copy";

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <Suspense><AuthForm locale={locale}/></Suspense>;
}