import ProductEditPage from "../../../../products/[id]/edit/ProductEditor";
import type { SellerDashboardSearchParams } from "../../../../SellerDashboardRoute";

export default function Page({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<SellerDashboardSearchParams>;
}) {
  return <ProductEditPage params={params} searchParams={searchParams} intercepted />;
}
