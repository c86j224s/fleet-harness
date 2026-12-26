import { WORLD_PET_FEED_TARGET } from "@fleet-console/protocol/features/the-world/shared/world-state-contract";
import { PopupPortal, usePopupDismiss, usePopupFocus, usePopupLayerId } from "@fleet-console/ui/popup-layer";
import { useId, useRef } from "react";

import { getWorldT } from "../i18n/index.js";
import { WorldIcon } from "./world-icons.js";
import "./world-pet-guide.css";

function StarCandy() {
  return (
    <g stroke="var(--honey)" strokeWidth="1.6">
      <path fill="var(--sugar)" d="M-3-9Q0-16 3-9L5-5 10-4Q16-3 11 2L8 5 9 10Q10 15 4 12L0 10-5 12Q-10 15-9 9L-8 5-12 1Q-16-4-9-4L-5-5Z" />
      <path fill="var(--honey)" stroke="none" d="M-8 10Q3 7 9-3L6 4 7 10 0 7Z" opacity=".45" />
      <path stroke="white" strokeWidth="2.5" d="M-7-1l4-1 2-4" />
    </g>
  );
}

function MeadowPicture({ step }: { step: number }) {
  const sky = useId();
  const fur = useId();
  const baby = step === 4;
  return (
    <svg viewBox="0 0 204 124" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor={["var(--id-moss)", "var(--id-amber)", "var(--id-rose)", "var(--id-plum)"][step - 1]} stopOpacity=".38" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={fur} cx=".36" cy=".28" r=".75">
          <stop offset=".45" stopColor="white" />
          <stop offset="1" stopColor="var(--shade)" />
        </radialGradient>
      </defs>
      <rect width="204" height="124" rx="20" fill="white" />
      <rect width="204" height="124" rx="20" fill={`url(#${sky})`} />
      <path fill="white" opacity=".6" d="M0 63q14-22 30-9 14-30 36 0l26 23H0M204 52q-9-7-16-1-11-24-30-3-15-4-24 16h70" />
      <path fill="var(--leaf)" d="M0 80Q45 51 104 73Q166 51 204 71V104Q204 124 184 124H20Q0 124 0 104Z" />
      <ellipse cx="102" cy="103" rx="55" ry="7" fill="var(--id-moss)" opacity=".46" />
      <g transform={baby ? undefined : `translate(102 94) scale(${0.7 + step * 0.1}) translate(-102 -94)`}
        fill={`url(#${fur})`} stroke="var(--ink)" strokeWidth="1.7">
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${102 + side * 12} ${baby ? 31 : 38}) rotate(${side * (baby ? 18 : 10)})`}>
            <ellipse rx={baby ? 10 : 7} ry={baby ? 24 : 15} />
            <ellipse rx={baby ? 5 : 3.5} ry={baby ? 17 : 10} fill="var(--blush)" stroke="none" />
          </g>
        ))}
        {baby ? (
          <>
            <path d="M60 64C58 19 143 19 144 64C146 100 58 100 60 64Z" />
            {[-1, 1].map((side) => (
              <g key={side} transform={`translate(${102 + side * 17} 61)`}>
                <ellipse rx="4.3" ry="6" fill="var(--ink)" />
                <circle cx="-1" cy="-2" r="2" fill="white" stroke="none" />
                <ellipse cx={side * 9} cy="10" rx="7" ry="4" fill="var(--blush)" stroke="none" />
              </g>
            ))}
            <path d="M96 68q3 5 6 0 3 5 6 0" fill="none" strokeWidth="2" />
            <path d="M72 81l16 7 10-10 10 10 16-9 8 18H72Z" />
          </>
        ) : (
          <>
            <path d="M102 34C83 34 69 61 71 79S87 104 102 104 131 97 133 79 121 34 102 34Z" />
            <g fill="var(--blush)" stroke="none">
              <ellipse cx="102" cy="75" rx="9" ry="7" />
              <circle cx="93" cy="64" r="3.5" /><circle cx="102" cy="60" r="3.5" /><circle cx="111" cy="64" r="3.5" />
              <circle cx="81" cy="79" r="4" /><circle cx="123" cy="79" r="4" />
            </g>
          </>
        )}
      </g>
      {step === 3 && (
        <path d="M87 40l10 10-6 6 13 9-4 10m-9-19-15 3" fill="none" stroke="var(--ink)" strokeWidth="2.3" />
      )}
      {[0, 1].map((flip) => (
        <g key={flip} transform={flip ? "translate(204 0) scale(-1 1)" : undefined}>
          <path fill="var(--id-moss)" d="M59 97Q29 97 24 73Q46 73 59 97M52 86Q37 71 48 61Q60 71 52 86" />
          <path fill="var(--leaf)" d="M57 96Q37 110 22 95Q36 86 57 96" />
          <path fill="white" d="M55 92q-2-13 8-6 10-7 8 5 11 5 0 9-2 12-10 3-12 4-8-6-8-5 2-5" />
          <circle cx="62" cy="95" r="4" fill="var(--honey)" />
          {baby && <ellipse cx="82" cy="91" rx="9" ry="8" fill={`url(#${fur})`} stroke="var(--ink)" strokeWidth="1.5" />}
        </g>
      ))}
      {step === 1 && (
        <g transform="translate(54 42) rotate(-12)">
          <circle r="17" fill="var(--id-moss)" stroke="white" strokeWidth="3" />
          <path d="M-8 0l6 6 11-12" fill="none" stroke="white" strokeWidth="4" />
          <path d="M86 17l8-6M90 27l10 1M78 11l3-8" stroke="var(--honey)" strokeWidth="3" />
        </g>
      )}
      {step === 2 && (
        <>
          <circle cx="82" cy="76" r="11" fill="none" stroke="var(--honey)" strokeWidth="3" />
          <path d="M82 76l-23 5 9 5-7 10 6 4 7-11 6 8Z" stroke="var(--ink)" fill="white" strokeWidth="2" />
          <g transform="translate(166 30) scale(1.15)"><StarCandy /></g>
          <path d="M150 31Q126 32 113 55" fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeDasharray="4 5" />
          <path d="M112 44l-1 13 13-4" stroke="var(--ink)" fill="white" strokeWidth="2" />
        </>
      )}
      {step === 3 && (
        <>
          <path fill="var(--id-rose)" d="M54 56C24 37 46 25 54 38C65 24 83 40 54 56Z" />
          <path d="M127 24l-8-7 9-5m-9 5q27 0 40 16l-1-9m1 9-10-1" stroke="var(--ink)" strokeWidth="2.5" fill="none" />
          <g transform="translate(140 53) rotate(-38)" stroke="var(--ink)" strokeWidth="2" fill="white">
            <path d="M-12 21l-8-17q-2-8 5-6l6 7v-24q0-9 8-6v17q4-6 9-1 6-3 9 3 8 0 7 9l-4 18q-17 9-32 0Z" />
            <path d="M8-9v8m9-5v7" />
          </g>
        </>
      )}
      {baby && (
        <g strokeWidth="4">
          <path stroke="var(--id-rose)" d="M43 34l-5-7m120 34 8-4M65 15l-1-6" />
          <path stroke="var(--id-moss)" d="M47 58l-8-1m113-32 4-8" />
          <path fill="var(--honey)" d="M165 25q1 13 12 14-11 1-12 14-1-13-12-14 11-1 12-14M58 31q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10" />
        </g>
      )}
    </svg>
  );
}

export function WorldPetGuide({ locale, onClose }: { locale: "ko" | "en"; onClose: () => void }) {
  const t = getWorldT(locale);
  const steps = [
    t("theWorld.pet.guide.gift"),
    t("theWorld.pet.guide.feed", { count: WORLD_PET_FEED_TARGET }),
    t("theWorld.pet.guide.rub"),
    t("theWorld.pet.guide.hatch"),
  ];
  const layerId = usePopupLayerId();
  const titleId = useId();
  const surfaceRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  usePopupDismiss({ open: true, layerId, surfaceRef, outsidePolicy: "topmost", onDismiss: onClose });
  usePopupFocus({ open: true, layerId, containerRef: surfaceRef, initialFocusRef: closeRef, trapTab: true });

  return (
    <PopupPortal open layerId={layerId} mode="modal" blocking>
      <div className="the-world-pet-guide-overlay">
        <section ref={surfaceRef} className="the-world-pet-guide" lang={locale}
          role="dialog" aria-modal="true" aria-labelledby={titleId}>
          <header>
            <div>
              <div className="the-world-guide-reward">
                <svg className="the-world-guide-pop" width="29" height="29" viewBox="-17 -17 34 34" aria-hidden="true"><StarCandy /></svg>
                {t("theWorld.pet.guide.jump")}
              </div>
              <h2 id={titleId}>{t("theWorld.pet.guide.title")}</h2>
            </div>
            <button ref={closeRef} type="button" aria-label={t("theWorld.panel.closeAria")} onClick={onClose}>
              <WorldIcon name="close" size={16} />
            </button>
          </header>
          <ol role="list">
            {steps.map((caption, index) => (
              <li key={index}>
                <MeadowPicture step={index + 1} />
                <b aria-hidden="true">{index + 1}</b>
                {caption}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </PopupPortal>
  );
}
