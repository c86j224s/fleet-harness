import type { ConsoleLocale } from "@fleet-console/i18n";
import {
  WORLD_PET_SPECIES,
  type WorldPetNest,
  type WorldPetSpecies,
} from "@fleet-console/protocol/features/the-world/shared/world-state-contract";
import { PopupPortal, usePopupDismiss, usePopupFocus, usePopupLayerId } from "@fleet-console/ui/popup-layer";
import { useEffect, useRef, useState } from "react";
import { OrthographicCamera, Scene, WebGLRenderer } from "three";

import { createBabyPet } from "../engine/baby-pet.js";
import { getWorldT } from "../i18n/index.js";
import { WorldIcon } from "./world-icons.js";
import { PetGiftRecord } from "./world-pet-gift.js";
import "./world-pet-nest.css";

interface WorldPetNestPanelProps {
  readonly nest: WorldPetNest;
  readonly locale: ConsoleLocale | undefined;
  readonly onWalk: (kind: WorldPetSpecies | null) => void;
  readonly onClose: () => void;
}

function NestOccupant({ species, hatched, growth }: {
  species: WorldPetSpecies;
  hatched: boolean;
  growth: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const size = hatched ? 1 : 0.7 + growth * 0.3;
  useEffect(() => {
    const host = container.current!;
    const element = host.ownerDocument.createElement("canvas");
    const view = element.ownerDocument.defaultView!;
    const context = element.getContext("webgl2", { alpha: true, antialias: true });
    if (!context) return;
    host.appendChild(element);
    const renderer = new WebGLRenderer({ canvas: element, context, alpha: true });
    renderer.setSize(480, 400, false);
    const scene = new Scene();
    const camera = new OrthographicCamera(-0.84, 0.84, 0.7, -0.7, 0.1, 10);
    camera.position.set(0, 0.91, 4);
    camera.lookAt(0, 0.56, 0);
    const pet = createBabyPet(species, !hatched);
    scene.add(pet.root);
    const reduced = view.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    pet.root.scale.setScalar(size);
    function draw(now: number) {
      const time = reduced.matches ? 0 : now / 1000;
      pet.update(time, 0, 0);
      pet.root.rotation.y = reduced.matches ? 0 : Math.sin(time * 1.5) * (hatched ? 0.38 : 0.12);
      renderer.render(scene, camera);
      if (!reduced.matches) frame = view.requestAnimationFrame(draw);
    }
    draw(view.performance.now());
    host.dataset.rendered = "true";
    reduced.addEventListener("change", restart);
    function restart() {
      view.cancelAnimationFrame(frame);
      draw(view.performance.now());
    }
    return () => {
      reduced.removeEventListener("change", restart);
      view.cancelAnimationFrame(frame);
      pet.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      element.remove();
      delete host.dataset.rendered;
    };
  }, [species, hatched, size]);

  return (
    <div ref={container} className="the-world-nest-occupant" aria-hidden="true">
      <i data-known={hatched} style={{ transform: `scale(${size})` }} />
    </div>
  );
}

function WovenNest() {
  return (
    <svg className="the-world-nest-basket" viewBox="0 0 300 100" aria-hidden="true">
      <ellipse cx="150" cy="86" rx="95" ry="11" fill="currentColor" opacity=".12" />
      <path fill="var(--nest-twig)" d="M41 36Q150 65 259 36Q247 89 150 89T41 36" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${i * 10} ${i * 10}) scale(${1 - i / 15} 1)`}>
          <path d="M42 35Q144 82 258 35" fill="none" stroke="var(--nest-straw)" strokeWidth="11" strokeLinecap="round" />
          <path d="M42 33Q144 80 258 33" fill="none" stroke="var(--nest-shine)" strokeWidth="6" strokeDasharray="20 9" strokeDashoffset={i * 14} strokeLinecap="round" />
        </g>
      ))}
      {[false, true].map((flip) => (
        <g key={String(flip)} transform={flip ? "translate(300 0) scale(-1 1)" : undefined}>
          <path fill="var(--id-moss)" d="M72 62Q31 60 18 28Q60 30 72 62M65 49Q39 34 54 7Q75 20 65 49" />
          <path fill="var(--nest-leaf)" d="M78 65Q37 86 16 59Q45 46 78 65" />
          <path fill="var(--nest-shine)" d="M78 64Q70 39 87 53Q98 37 101 57Q125 58 104 69Q107 91 90 76Q70 88 78 64" />
          <circle cx="91" cy="64" r="6" fill="var(--nest-straw)" />
        </g>
      ))}
    </svg>
  );
}

function NestScene({ species, hatched, growth = 0 }: {
  species: WorldPetSpecies;
  hatched: boolean;
  growth?: number;
}) {
  return (
    <div className="the-world-nest-scene" data-species={species}>
      <div className="the-world-nest-bed" aria-hidden="true" />
      <NestOccupant species={species} growth={growth} hatched={hatched} />
      <WovenNest />
    </div>
  );
}

export function WorldPetNestPanel({ nest, locale, onClose, onWalk }: WorldPetNestPanelProps) {
  const t = getWorldT(locale);
  const layerId = usePopupLayerId();
  const surfaceRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  usePopupDismiss({ open: true, layerId, surfaceRef, outsidePolicy: "topmost", onDismiss: onClose });
  usePopupFocus({ open: true, layerId, containerRef: surfaceRef, initialFocusRef: closeRef, trapTab: true });

  const { current, released, fed, feedTarget, candies, hatched, gifts, queuedEggs } = nest;
  const [selected, setSelected] = useState<WorldPetSpecies | null>(null);
  const profile = selected ?? current;
  const eggGift = gifts.find((gift) => gift.egg === profile);
  const born = released.length + (hatched && current ? 1 : 0);
  const profileHatched = !!profile && released.includes(profile);
  const walking = profile && nest.walk?.species === profile;
  const profileKey = walking ? "theWorld.pet.following" : profileHatched ? "theWorld.pet.meadow" : "theWorld.pet.waiting";
  const profileRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selected) profileRef.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  const total = WORLD_PET_SPECIES.length;
  const complete = released.length === total;
  const ready = current && !hatched && fed >= feedTarget;
  const canFeed = current && !hatched && fed < feedTarget && candies > 0;
  const hint = !current
    ? complete ? t("theWorld.pet.done", { count: total })
      : t(gifts.length || released.length ? "theWorld.pet.again" : "theWorld.pet.empty")
    : hatched ? t("theWorld.pet.hatched", { name: t(`theWorld.pet.${current}`) })
    : ready ? t("theWorld.pet.ready")
    : t(canFeed ? "theWorld.pet.hint" : "theWorld.pet.hungry");

  return (
    <PopupPortal open layerId={layerId} mode="modal" blocking>
      <div className="the-world-nest-overlay">
        <section ref={surfaceRef} className="the-world-nest" role="dialog" aria-modal="true" aria-label={t("theWorld.pet.open")}>
          <header>
            <h2>{t("theWorld.pet.open")}</h2>
            <button type="button" ref={closeRef} onClick={onClose} aria-label={t("theWorld.panel.closeAria")}>
              <WorldIcon name="close" size={16} />
            </button>
          </header>
          <div role="status" aria-atomic="true">
            {current && <NestScene species={current} growth={fed / feedTarget} hatched={hatched} />}
            <div className="the-world-nest-stock">
              {current && <strong>{t(hatched ? "theWorld.pet.following" : "theWorld.pet.profile", { name: t(`theWorld.pet.${current}`) })}</strong>}
              <span><b aria-hidden="true">★ </b>{t("theWorld.pet.balance", { count: candies })}</span>
            </div>
            {current && !hatched && (
              <div className="the-world-nest-progress">
                <span aria-hidden="true">{Array.from({ length: feedTarget }, (_, i) => <b key={i} data-fed={fed > i}>★</b>)}</span>
                {t("theWorld.pet.progress", { fed, target: feedTarget })}
              </div>
            )}
            <p>{hint}</p>
            {nest.walk?.species && <strong>{t("theWorld.pet.following", { name: t(`theWorld.pet.${nest.walk.species}`) })}</strong>}
          </div>
          <button type="button" className="the-world-nest-action" onClick={onClose}>
            {t("theWorld.pet.back")}
          </button>
          <footer className="the-world-nest-profile">
            {queuedEggs.length > 0 && (
              <details>
                <summary>{t("theWorld.pet.queue", { count: queuedEggs.length })}</summary>
                <strong>{queuedEggs.map((egg) => t(`theWorld.pet.${egg}`)).join(" → ")}</strong>
                <p>{t("theWorld.pet.next")}</p>
              </details>
            )}
            {released.length > 0 && <p>{t("theWorld.pet.walkHint")}</p>}
            <details onToggle={(event) => { if (!event.currentTarget.open) setSelected(null); }}>
              <summary>{t("theWorld.pet.collection")} · {born}/{total}</summary>
              <div className="the-world-nest-collection">
                {WORLD_PET_SPECIES.map((species) => {
                  const available = released.includes(species) || current === species || queuedEggs.includes(species);
                  const known = released.includes(species) || (hatched && current === species);
                  return (
                    <button type="button" key={species} data-species={species} data-known={known}
                      disabled={!available} aria-pressed={profile === species}
                      aria-label={available ? t(`theWorld.pet.${species}`) : t("theWorld.pet.unknown")}
                      onClick={() => setSelected(species)}>
                      <i aria-hidden="true" />
                      {available ? t(`theWorld.pet.${species}`) : "?"}
                    </button>
                  );
                })}
              </div>
              {profile && (
                <div ref={profileRef}>
                  {profile !== current && selected && (
                    <>
                      <h3 aria-live="polite">{t(profileKey, { name: t(`theWorld.pet.${profile}`) })}</h3>
                      {profileHatched && (
                        <button type="button" className="the-world-nest-action" onClick={() => {
                          onWalk(walking ? null : profile);
                          onClose();
                        }}>
                          {t(walking ? "theWorld.pet.stopWalk" : "theWorld.pet.walk")}
                        </button>
                      )}
                      <NestScene species={profile} hatched={profileHatched} />
                    </>
                  )}
                  <strong>{t("theWorld.pet.eggHistory")} · {t(`theWorld.pet.${profile}`)}</strong>
                  {eggGift ? <PetGiftRecord gift={eggGift} locale={locale} /> : <p>{t("theWorld.pet.noEgg")}</p>}
                </div>
              )}
            </details>
            <details>
              <summary>{t("theWorld.pet.history")}</summary>
              {nest.tutorialSeen && <p>{t("theWorld.pet.bonus")}</p>}
              {gifts.slice().reverse().map((gift) => <PetGiftRecord key={gift.objectiveId} gift={gift} locale={locale} />)}
              {!nest.tutorialSeen && !gifts.length && <p>{t("theWorld.pet.noGifts")}</p>}
            </details>
            <details>
              <summary>{t("theWorld.pet.rules")}</summary>
              <p>{t("theWorld.pet.jumps")}</p>
              <p>{t("theWorld.pet.rewards")}</p>
              <p>{t("theWorld.pet.tiers")}</p>
              <p>{t("theWorld.pet.limit", { count: total })}</p>
            </details>
          </footer>
        </section>
      </div>
    </PopupPortal>
  );
}
