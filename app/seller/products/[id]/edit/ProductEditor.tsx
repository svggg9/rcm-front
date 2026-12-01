import { notFound, redirect } from "next/navigation";

import { API_URL } from "../../../../lib/config";
import { getServerSession } from "../../../../lib/session";
import { sellerDeniedPath, sellerLoginPath, sellerPathWithQuery } from "../../../../lib/partnerSso";
import type { SellerDashboardSearchParams } from "../../../SellerDashboardRoute";
import {
  getSellerAccessAndBrandsServer,
  getSellerProductDetailsServer,
} from "../../../lib/sellerServerApi";
import { ProductEditPageClient } from "./ProductEditPageClient";
import type { Option, SellerProduct } from "./types";
import { normalizeCategories, type CategoryOption } from "../../../../lib/categories";
import { emptyProduct } from "./productAutosave";

type Props = {
  intercepted?: boolean;
  presentation?: "dialog" | "page";
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<SellerDashboardSearchParams>;
};

export default async function ProductEditor({ params, searchParams, intercepted = false, presentation = "dialog" }: Props) {
  const { id } = await params;
  const productId = Number(id);
  const isNew = id === "new" && presentation === "page";

  if (!isNew && (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(productId))) {
    return (
      <div className="pageContainer">
        <div>Некорректный ID товара</div>
      </div>
    );
  }

  const [accessAndBrands, productResult, categories] = await Promise.all([
    getSellerAccessAndBrandsServer(),
    isNew ? Promise.resolve({ product: emptyProduct(), status: 200 }) : getSellerProductDetailsServer<SellerProduct>(productId),
    getProductEditorCategories(),
  ]);

  if (accessAndBrands.status === 401 || accessAndBrands.status === 403) {
    const session = await getServerSession();
    const path = isNew ? "/seller/products/new" : `/seller/products/${productId}/${presentation === "page" ? "create" : "edit"}`;
    const next = sellerPathWithQuery(path, await searchParams);
    redirect(session ? sellerDeniedPath(next) : sellerLoginPath(next));
  }

  if (accessAndBrands.status >= 400) {
    throw new Error("Не удалось загрузить данные магазина");
  }

  if (!productResult.product) {
    if (productResult.status === 404) notFound();
    throw new Error("Не удалось загрузить товар");
  }

  if (productResult.product.status === "DELETED" && !productResult.product.revisionSourceId) notFound();
  if (presentation === "page" && productResult.product.status !== "DRAFT") redirect(`/seller/products/${productId}/edit`);

  const sellerBrands: Option[] = accessAndBrands.brands.map((brand) => ({
    id: brand.id,
    name: brand.name,
  }));
  const editor = (
    <ProductEditPageClient
      intercepted={intercepted}
      presentation={presentation}
      key={isNew ? "new" : productId}
      productId={isNew ? 0 : productId}
      initialProduct={productResult.product}
      initialCategories={categories.items}
      initialCategoryError={categories.error}
      initialBrands={sellerBrands}
    />
  );
  return presentation === "page" ? <div className="pageContainer" data-seller-shell>{editor}</div> : editor;
}

async function getProductEditorCategories(): Promise<{items: CategoryOption[]; error: boolean}> {
  try {
    const response = await fetch(`${API_URL}/api/catalog/categories`, {
      cache: "no-store", signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) throw new Error("Category dictionary unavailable");

    const data: unknown = await response.json();

    return {items: normalizeCategories(data), error: false};
  } catch {
    return {items: [], error: true};
  }
}
