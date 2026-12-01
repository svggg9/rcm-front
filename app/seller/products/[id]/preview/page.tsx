import { notFound, redirect } from "next/navigation";

import { getServerSession } from "../../../../lib/session";
import { sellerDeniedPath, sellerLoginPath, sellerPathWithQuery, sellerRole } from "../../../../lib/partnerSso";
import type { SellerDashboardSearchParams } from "../../../SellerDashboardRoute";
import { SellerProductPreviewPageClient } from "./SellerProductPreviewPageClient";

type Props = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<SellerDashboardSearchParams>;
};

export default async function SellerProductPreviewPage({ params, searchParams }: Props) {
  const { id } = await params;
  const productId = Number(id);
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(productId)) notFound();
  const next = sellerPathWithQuery(`/seller/products/${id}/preview`, await searchParams);
  const session = await getServerSession();
  if (!session) redirect(sellerLoginPath(next));
  if (!sellerRole(session.role)) redirect(sellerDeniedPath(next));
  return <SellerProductPreviewPageClient productId={productId} />;
}
