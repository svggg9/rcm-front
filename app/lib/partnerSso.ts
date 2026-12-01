import { safeReturnPath } from "./safeReturnPath";

export function partnerOrigin(): string | null {
  return configuredOrigin(process.env.NEXT_PUBLIC_PARTNER_ORIGIN);
}

export function storefrontOrigin(): string | null {
  return configuredOrigin(process.env.NEXT_PUBLIC_STOREFRONT_ORIGIN);
}

export function storefrontHref(path: string): string {
  const safe = safeReturnPath(path);
  const origin = storefrontOrigin();
  return origin ? `${origin}${safe}` : safe;
}

function configuredOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const loopback = url.hostname === "localhost" || url.hostname.endsWith(".localhost");
    if ((url.protocol !== "https:" && !(url.protocol === "http:" && loopback))
      || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch { return null; }
}

export function partnerSellerHref(path = "/seller/home"): string {
  const safe = sellerReturnPath(path);
  const origin = partnerOrigin();
  return origin ? `${origin}${safe}` : safe;
}

export function sellerReturnPath(value: string | null | undefined): string {
  const path = safeReturnPath(value, "/seller/home");
  const pathname = path.split(/[?#]/, 1)[0];
  return pathname === new URL(path, "https://rcmarket.io").pathname
    && !/%(?:2f|25)/i.test(pathname)
    && /^\/seller(?:\/(?:home|products|orders|returns|finance|store|legal)(?:\/|$)|\/?$)/.test(pathname)
    ? path : "/seller/home";
}

export function sellerRole(role: string | null | undefined): boolean {
  return role === "SELLER" || role === "ADMIN" || role === "ROLE_SELLER" || role === "ROLE_ADMIN";
}

export function sellerPathWithQuery(path: string, searchParams?: Record<string, string | string[] | undefined>): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(searchParams ?? {})) {
    if (typeof value === "string") query.append(name, value);
    else value?.forEach(item => query.append(name, item));
  }
  return query.size ? `${path}?${query}` : path;
}

export function partnerSsoStartPath(next: string, switchAccount = false): string {
  const params = new URLSearchParams({ next: sellerReturnPath(next) });
  if (switchAccount) params.set("switch", "1");
  return `/auth/sso/start?${params}`;
}

export function sellerLoginPath(next: string): string {
  const path = sellerReturnPath(next);
  return process.env.RCM_PARTNER_INSTANCE === "true"
    ? partnerSsoStartPath(path)
    : `/auth/login?next=${encodeURIComponent(path)}`;
}

export function partnerSsoDeniedPath(next?: string): string {
  return next ? `/auth/sso/denied?next=${encodeURIComponent(sellerReturnPath(next))}` : "/auth/sso/denied";
}

export function sellerDeniedPath(next = "/seller/home"): string {
  return process.env.RCM_PARTNER_INSTANCE === "true" ? partnerSsoDeniedPath(next) : "/";
}
