import { notFound } from "next/navigation";
import { Dashboard } from "@/features/dashboard/dashboard";
import { isLocale } from "@/i18n/copy";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <Dashboard locale={locale}/>;
}