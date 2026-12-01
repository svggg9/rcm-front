"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import type { SellerBrand } from "../../seller/types";
import { logout } from "../../lib/auth";
import { partnerOrigin, storefrontHref } from "../../lib/partnerSso";
import { Button } from "../ui/Button";
import { PopoverPanel } from "../ui/PopoverPanel";
import { toast } from "../ui/toast";
import styles from "./SellerHeader.module.css";

export function SellerAccountMenu({ brand }: { brand: SellerBrand | null }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const logoutPending = useRef(false);
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [failedImage, setFailedImage] = useState<string | null>(null);

  async function signOut() {
    if (logoutPending.current) return;
    logoutPending.current = true;
    setLoggingOut(true);
    try {
      await logout();
      const onPartner = window.location.origin === partnerOrigin();
      window.location.replace(onPartner ? "/auth/sso/signed-out" : storefrontHref("/"));
    } catch {
      toast.error("Не удалось подтвердить выход. Попробуйте ещё раз");
      logoutPending.current = false;
      setLoggingOut(false);
    }
  }

  return <>
    <button ref={trigger} type="button" className={styles.account} aria-label="Меню кабинета"
      aria-haspopup="dialog" aria-controls={id} aria-expanded={open} disabled={loggingOut}
      onClick={() => setOpen(value => !value)}>
      {brand?.wordmarkUrl && brand.wordmarkUrl !== failedImage
        ? <Image className={styles.brandWordmark} src={brand.wordmarkUrl} alt={brand.name} width={120} height={36}
          onError={() => setFailedImage(brand.wordmarkUrl ?? null)} />
        : <span className={styles.brandName}>{brand?.name || "Магазин"}</span>}
    </button>
    <PopoverPanel id={id} title="Меню кабинета" open={open} onClose={() => setOpen(false)} anchorRef={trigger}
      dismissDisabled={loggingOut}>
      <div className={styles.accountMenu}>
        <Link className="buttonGhost" href="/seller/store" onClick={() => setOpen(false)}>Магазин</Link>
        <Link className="buttonGhost" href={storefrontHref("/account")} prefetch={false}>Мой аккаунт</Link>
        <Button type="button" variant="ghost" loading={loggingOut} onClick={() => void signOut()}>Выйти</Button>
      </div>
    </PopoverPanel>
  </>;
}
