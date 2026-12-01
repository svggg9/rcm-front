import Link from "next/link";
import { EmptyState } from "../../../components/ui/EmptyState";
import { partnerSellerHref, storefrontHref } from "../../../lib/partnerSso";

export default function Page() {
  return <main className="pageContainer">
    <EmptyState title="Вы вышли из аккаунта" actions={<>
      <Link href={partnerSellerHref()} className="buttonPrimary" prefetch={false}>Войти снова</Link>
      <Link href={storefrontHref("/")} className="buttonSecondary" prefetch={false}>На витрину</Link>
    </>} />
  </main>;
}
