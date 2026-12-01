import ProductEditor from "../edit/ProductEditor";
import type { SellerDashboardSearchParams } from "../../../SellerDashboardRoute";

export default function Page({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<SellerDashboardSearchParams>;
}) {
  return <ProductEditor params={params} searchParams={searchParams} presentation="page" />;
}
