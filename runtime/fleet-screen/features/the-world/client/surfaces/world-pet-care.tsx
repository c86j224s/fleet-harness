import type { ConsoleLocale } from "@fleet-console/i18n";
import type { WorldPetNest, WorldPetSpecies } from "@fleet-console/protocol/features/the-world/shared/world-state-contract";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";

import type { PetAnchor } from "../engine/pet-interaction.js";
import type { WorldRuntimeHandle } from "../engine/world-runtime.js";
import { getWorldT } from "../i18n/index.js";
import "./world-pet-care.css";

interface CareProps {
  nest: WorldPetNest;
  locale: ConsoleLocale | undefined;
  onWalk: (kind: WorldPetSpecies | null) => void;
  onAction: (action: "feed" | "pet" | "release") => void;
  runtimeRef: RefObject<Pick<WorldRuntimeHandle, "patPet" | "getPetAnchor" | "setPetFocused" | "rubPet"> | null>;
}

interface Gesture {
  id: number;
  source: HTMLElement;
  kind: "feed" | "pet";
  x: number;
  y: number;
  distance: number;
}

function inside(anchor: PetAnchor, x: number, y: number) {
  return Math.hypot(x - anchor.x, y - anchor.y) <= anchor.radius;
}

export function WorldPetCare(props: CareProps) {
  const { current, released } = props.nest;
  return <>
    {released.map(kind => <Care key={kind} {...props} current={kind} released />)}
    {current && <Care key={current} {...props} current={current} released={false} />}
  </>;
}

function Care({ nest, locale, onAction, runtimeRef, current, released, onWalk }: CareProps & {
  current: WorldPetSpecies;
  released: boolean;
}) {
  const t = getWorldT(locale);
  const { fed, feedTarget, candies } = nest;
  const hatched = released || nest.hatched;
  const walking = nest.walk?.species === current;
  const ready = fed >= feedTarget && !hatched;
  const canFeed = !hatched && fed < feedTarget && candies > 0;
  const field = useRef<HTMLDivElement>(null);
  const egg = useRef<HTMLButtonElement>(null);
  const candy = useRef<HTMLSpanElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const rubbing = useRef(false);
  const stroke = useRef(0);
  const [selected, setSelected] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [over, setOver] = useState(false);

  const cancel = useCallback((keepStroke = false) => {
    if (!keepStroke && stroke.current) {
      stroke.current = 0;
      runtimeRef.current?.rubPet(0);
      egg.current?.style.removeProperty("--stroke");
    }
    const active = gesture.current;
    if (!active) return;
    gesture.current = null;
    if (hatched) runtimeRef.current?.setPetFocused(false, current);
    if (active.source.hasPointerCapture(active.id)) active.source.releasePointerCapture(active.id);
    field.current?.removeAttribute("data-gesture");
    setOver(false);
  }, [current, hatched, runtimeRef]);

  const close = useCallback(() => {
    cancel();
    setConfirm(false);
    setSelected(false);
  }, [cancel]);

  function complete(kind: Gesture["kind"] | "release") {
    if (kind === "feed" && candies > 1 && fed + 1 < feedTarget) {
      onAction(kind);
      return;
    }
    if (field.current?.matches(":focus-within")) egg.current?.focus({ preventScroll: true });
    close();
    onAction(kind);
  }

  useEffect(() => {
    if (!selected) return;
    const runtime = runtimeRef.current;
    runtime?.setPetFocused(true, current);
    return () => runtime?.setPetFocused(false, current);
  }, [runtimeRef, current, selected, walking, released]);

  useEffect(() => {
    const root = field.current!;
    const target = egg.current!;
    const view = root.ownerDocument.defaultView!;
    let frame = 0;
    function track() {
      const anchor = runtimeRef.current?.getPetAnchor(current);
      if (anchor) {
        if (anchor.moving && (selected || gesture.current)) close();
        if (root.hidden) root.hidden = false;
        const height = selected ? root.clientHeight : 0;
        const { x, y, radius } = anchor;
        target.style.transform = `translate3d(${x - radius}px,${y - radius}px,0)`;
        target.style.width = `${radius * 2}px`;
        // Keep the controls clear of an egg near the bottom of the field.
        root.toggleAttribute("data-high", selected && y + radius > height - 164 && y > height / 2);
      } else if (!root.hidden) {
        root.hidden = true;
        close();
      }
      frame = view.requestAnimationFrame(track);
    }
    function outside(event: Event) {
      if (selected && !event.composedPath().includes(root)) close();
    }
    function keydown(event: KeyboardEvent) {
      if (selected && event.key === "Escape") {
        event.stopPropagation();
        if (root.matches(":focus-within")) target.focus({ preventScroll: true });
        close();
      } else if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].includes(event.code)) {
        const focused = root.ownerDocument.activeElement;
        if (focused instanceof HTMLElement && root.contains(focused)) focused.blur();
        if (selected) close();
      }
    }
    track();
    view.addEventListener("blur", close);
    if (selected) {
      view.addEventListener("pointerdown", outside, true);
      view.addEventListener("focusin", outside, true);
    }
    view.addEventListener("keydown", keydown, true);
    return () => {
      view.cancelAnimationFrame(frame);
      view.removeEventListener("blur", close);
      view.removeEventListener("pointerdown", outside, true);
      view.removeEventListener("focusin", outside, true);
      view.removeEventListener("keydown", keydown, true);
    };
  }, [runtimeRef, current, selected, close]);

  useEffect(() => () => cancel(), [cancel, fed, hatched, canFeed]);

  function position(event: PointerEvent) {
    const bounds = field.current!.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function begin(event: PointerEvent<HTMLElement>, kind: Gesture["kind"]) {
    const anchor = runtimeRef.current?.getPetAnchor(current);
    if (!anchor || anchor.moving || gesture.current || event.button !== 0 || !event.isPrimary) return;
    const { x, y } = position(event);
    if (kind === "pet" ? (!ready && !hatched) || !inside(anchor, x, y) : !canFeed) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    if (hatched) runtimeRef.current?.setPetFocused(true, current);
    gesture.current = { id: event.pointerId, source: event.currentTarget, kind, x, y, distance: 0 };
    field.current!.dataset.gesture = kind;
    if (kind === "feed") move(event);
  }

  function move(event: PointerEvent) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    const anchor = runtimeRef.current?.getPetAnchor(current);
    if (!anchor || anchor.moving) return close();
    const { x, y } = position(event);
    const hit = inside(anchor, x, y);
    const step = Math.hypot(x - active.x, y - active.y);
    if (active.kind === "feed") {
      active.distance += step;
      candy.current!.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      setOver(hit);
    } else if (hatched) {
      if (inside(anchor, active.x, active.y)) active.distance += Math.min(step, anchor.radius);
      if (active.distance >= Math.max(7, 0.45 * anchor.radius)) {
        rubbing.current = true;
        runtimeRef.current?.patPet(current);
        close();
      }
    } else if (hit && inside(anchor, active.x, active.y)) {
      // Short, separate strokes count too. Leaving the field resets the unfinished gesture.
      const progress = Math.min(1, stroke.current + step / Math.max(48, 3 * anchor.radius));
      stroke.current = progress;
      egg.current!.style.setProperty("--stroke", `${progress}turn`);
      runtimeRef.current?.rubPet(progress);
      if (progress === 1) {
        complete("pet");
      }
    }
    active.x = x;
    active.y = y;
  }

  function finish(event: PointerEvent) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    const anchor = runtimeRef.current?.getPetAnchor(current);
    const { x, y } = position(event);
    cancel(active.kind === "pet");
    if (active.kind === "feed") {
      if (active.distance >= 4 && canFeed && anchor && !anchor.moving && inside(anchor, x, y)) complete("feed");
      else close();
    }
  }

  function dismiss() {
    setConfirm(false);
    action.current?.ownerDocument.defaultView?.requestAnimationFrame(() => action.current?.focus());
  }

  const hint = t(ready ? "theWorld.pet.care.rub" : !canFeed ? "theWorld.pet.care.empty"
    : over ? "theWorld.pet.care.drop" : "theWorld.pet.care.drag");
  const label = released
    ? t(walking ? "theWorld.pet.stopWalk" : "theWorld.pet.walk")
    : t(hatched ? "theWorld.pet.release" : ready ? "theWorld.pet.pet" : "theWorld.pet.feed");
  return (
    <div ref={field} className="the-world-pet-care" data-following={walking || !released} hidden
      onPointerDown={(event) => event.stopPropagation()}
      onPointerMove={move} onPointerUp={finish}
      onPointerCancel={(event) => { if (event.pointerId === gesture.current?.id) close(); }}
      onLostPointerCapture={(event) => { if (event.pointerId === gesture.current?.id) close(); }}
      onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); close(); }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.stopPropagation();
        if (event.repeat) event.preventDefault();
      }}>
      <button ref={egg} type="button" className="the-world-care-egg"
        aria-label={hatched ? t(`theWorld.pet.${current}`) : t("theWorld.pet.care.select")}
        title={hatched ? t("theWorld.pet.stroke") : undefined}
        aria-expanded={selected} data-ready={ready} data-over={over}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.preventDefault();
          rubbing.current = ready;
          if (hatched) {
            begin(event, "pet");
          } else if (ready && !runtimeRef.current?.getPetAnchor(current)?.moving) {
            setSelected(true);
            begin(event, "pet");
          }
        }}
        onClick={(event) => {
          const anchor = runtimeRef.current?.getPetAnchor(current);
          if (!anchor || anchor.moving || gesture.current || (rubbing.current && event.detail !== 0)) return;
          if (selected) return close();
          setSelected(true);
          if (event.detail === 0) {
            event.currentTarget.ownerDocument.defaultView?.requestAnimationFrame(() => action.current?.focus());
          }
        }} />
      {selected && <>
        <span ref={candy} className="the-world-care-drag" aria-hidden="true">★</span>
        <div className="the-world-care-hud" onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setConfirm(false);
        }}>
          {hatched && !confirm && (
            <button type="button" onClick={() => {
              runtimeRef.current?.patPet(current);
              close();
            }}>
              <span aria-hidden="true">♥</span>{t("theWorld.pet.stroke")}
            </button>
          )}
          <button ref={action} type="button" hidden={confirm} disabled={!hatched && !ready && !canFeed}
            aria-label={hatched ? label : `${label} · ${t("theWorld.pet.balance", { count: candies })}`}
            onPointerDown={(event) => { if (canFeed) begin(event, "feed"); }}
            onClick={(event) => {
              if (released) {
                onWalk(walking ? null : current);
                close();
              } else if (hatched) setConfirm(true);
              else if (event.detail === 0 && !gesture.current) complete(ready ? "pet" : "feed");
            }}>
            {hatched ? label : ready ? "♥" : <><b aria-hidden="true">★</b> ×{candies}</>}
          </button>
          <div role="status" aria-atomic="true">
            <strong>{confirm ? t("theWorld.pet.care.confirm") : hatched ? t(`theWorld.pet.${current}`) : hint}</strong>
            {!hatched && <small>{t("theWorld.pet.progress", { fed, target: feedTarget })}</small>}
            {!hatched && (ready || canFeed) && <small className="the-world-care-keys">{t("theWorld.pet.care.keys")}</small>}
          </div>
          {!confirm && <button type="button" aria-label={t("theWorld.panel.closeAria")} onClick={close}>×</button>}
          {confirm && <>
            <button type="button" autoFocus onClick={dismiss}>{t("theWorld.pet.care.cancel")}</button>
            <button type="button" onClick={() => complete("release")}>{label}</button>
          </>}
        </div>
      </>}
    </div>
  );
}
