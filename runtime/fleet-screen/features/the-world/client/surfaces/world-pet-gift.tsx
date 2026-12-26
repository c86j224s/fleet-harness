import type { ConsoleLocale } from "@fleet-console/i18n";
import type { WorldPetGift } from "@fleet-console/protocol/features/the-world/shared/world-state-contract";
import { PopupPortal, usePopupDismiss, usePopupFocus, usePopupLayerId } from "@fleet-console/ui/popup-layer";
import { useId, useRef } from "react";

import { getWorldT } from "../i18n/index.js";
import "./world-pet-gift.css";

function giftLabel(gift: WorldPetGift, t: ReturnType<typeof getWorldT>) {
  return gift.egg
    ? t("theWorld.pet.eggGift", { name: t(`theWorld.pet.${gift.egg}`) })
    : t("theWorld.pet.candyGift", { count: gift.candies });
}

export function PetGiftRecord({ gift, locale }: { gift: WorldPetGift; locale: ConsoleLocale | undefined }) {
  const t = getWorldT(locale);
  return (
    <div className="the-world-pet-record">
      <strong>{giftLabel(gift, t)}</strong>
      <span>{t("theWorld.pet.from", { giver: gift.giver })}</span>
      <span>{t("theWorld.pet.objective", { title: gift.title || t("theWorld.pet.untitled") })}</span>
      <span>{t("theWorld.pet.missions", { count: gift.missionCount })}</span>
    </div>
  );
}

export function WorldPetGiftPanel({ gift, locale, onClose, queued }: {
  gift: WorldPetGift;
  queued: boolean;
  locale: ConsoleLocale | undefined;
  onClose: () => void;
}) {
  const t = getWorldT(locale);
  const layerId = usePopupLayerId();
  const description = useId();
  const surfaceRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  usePopupDismiss({ open: true, layerId, surfaceRef, outsidePolicy: "topmost", onDismiss: onClose });
  usePopupFocus({ open: true, layerId, containerRef: surfaceRef, initialFocusRef: closeRef, trapTab: true });

  return (
    <PopupPortal open layerId={layerId} mode="modal" blocking>
      <div className="the-world-pet-delivery">
        <section ref={surfaceRef} role="dialog" aria-modal="true"
          aria-label={t("theWorld.pet.from", { giver: gift.giver })} aria-describedby={description}>
          <div id={description} aria-live="polite" aria-atomic="true">
            <strong>{t("theWorld.pet.from", { giver: gift.giver })} · {giftLabel(gift, t)}</strong>
            <span>{gift.title}</span>
            {queued && <span>{t("theWorld.pet.next")}</span>}
          </div>
          <button ref={closeRef} type="button" onClick={onClose}>
            {t("theWorld.pet.thanks")}
          </button>
        </section>
      </div>
    </PopupPortal>
  );
}
