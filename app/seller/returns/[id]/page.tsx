import { sellerEntityRoute } from "../../lib/sellerEntityRoute";
import type { SellerDashboardSearchParams } from "../../SellerDashboardRoute";

export default function Page({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<SellerDashboardSearchParams>;
}) {
  return sellerEntityRoute(params, "returns", searchParams);
}
