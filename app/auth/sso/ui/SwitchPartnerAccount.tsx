"use client";

import { Button } from "../../../components/ui/Button";
import { partnerSsoStartPath } from "../../../lib/partnerSso";

export function SwitchPartnerAccount({ next }: { next?: string }) {
  function switchAccount() {
    let returnPath = next;
    if (!returnPath) {
      try {
        const pending: unknown = JSON.parse(sessionStorage.getItem("rcm_partner_sso") ?? "null");
        if (pending && typeof pending === "object" && "next" in pending && typeof pending.next === "string") {
          returnPath = pending.next;
        }
      } catch {
        // The dashboard remains available if this browser discarded the previous return path.
      }
    }
    window.location.replace(partnerSsoStartPath(returnPath ?? "/seller/home", true));
  }

  return <Button type="button" onClick={switchAccount}>Войти под другим аккаунтом</Button>;
}
