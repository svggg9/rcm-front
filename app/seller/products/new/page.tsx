import ProductEditor from "../[id]/edit/ProductEditor";
import type { SellerDashboardSearchParams } from "../../SellerDashboardRoute";

export default function Page({ searchParams }: { searchParams: Promise<SellerDashboardSearchParams> }) {
  return <ProductEditor params={Promise.resolve({ id: "new" })} searchParams={searchParams} presentation="page" />;
}
