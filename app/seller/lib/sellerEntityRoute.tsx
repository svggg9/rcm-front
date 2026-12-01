import { notFound, redirect } from "next/navigation";
import { getServerSession } from "../../lib/session";
import { sellerDeniedPath, sellerLoginPath, sellerPathWithQuery, sellerRole } from "../../lib/partnerSso";
import type { SellerDashboardSearchParams } from "../SellerDashboardRoute";
import { SellerEntityPage } from "../components/SellerEntityPage";

export async function sellerEntityRoute(params: Promise<{ id: string }>, kind: "orders" | "returns",
  searchParams?: Promise<SellerDashboardSearchParams>,
) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  const session = await getServerSession();
  const next = sellerPathWithQuery(`/seller/${kind}/${id}`, await searchParams);
  if (!session) redirect(sellerLoginPath(next));
  if (!sellerRole(session.role)) redirect(sellerDeniedPath(next));
  return <SellerEntityPage key={`${kind}-${id}`} id={Number(id)} kind={kind} />;
}
