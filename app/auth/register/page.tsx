import { redirect } from "next/navigation";
import { AuthPage } from "../../components/Auth/AuthPage";
import { authRegistrationEnabled } from "../../lib/config";
import { safeReturnPath } from "../../lib/safeReturnPath";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  if (!authRegistrationEnabled) {
    const { next } = await searchParams;
    const target = safeReturnPath(typeof next === "string" ? next : null);
    redirect(`/auth/login?next=${encodeURIComponent(target)}`);
  }
  return <AuthPage />;
}
