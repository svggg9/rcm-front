import Link from "next/link";
import { EmptyState } from "../../../components/ui/EmptyState";
import { authRegistrationEnabled } from "../../../lib/config";
import { storefrontHref } from "../../../lib/partnerSso";
import { SwitchPartnerAccount } from "../ui/SwitchPartnerAccount";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <main className="pageContainer">
    <EmptyState title="Кабинет доступен продавцам" text={authRegistrationEnabled
      ? "Проверьте статус заявки или войдите под аккаунтом с доступом"
      : "Вход для действующих продавцов"} actions={<>
      {authRegistrationEnabled && <Link href={storefrontHref("/seller/apply")} className="buttonPrimary" prefetch={false}>Заявка продавца</Link>}
      <SwitchPartnerAccount next={typeof next === "string" ? next : undefined} />
      <Link href={storefrontHref("/")} className="buttonGhost" prefetch={false}>На витрину</Link>
    </>} />
  </main>;
}
