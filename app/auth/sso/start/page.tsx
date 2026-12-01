import { redirect } from "next/navigation";
import { getServerSession } from "../../../lib/session";
import { partnerSsoDeniedPath, sellerReturnPath, sellerRole } from "../../../lib/partnerSso";
import { StartPartnerSso } from "../ui/StartPartnerSso";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ next?: string | string[]; switch?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = sellerReturnPath(typeof params.next === "string" ? params.next : null);
  const switchAccount = params.switch === "1";
  if (!switchAccount) {
    const session = await getServerSession();
    if (session) redirect(sellerRole(session.role) ? next : partnerSsoDeniedPath(next));
  }
  return <StartPartnerSso next={next} switchAccount={switchAccount} />;
}
