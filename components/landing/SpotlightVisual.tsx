"use client"

import * as React from "react"
import type { CSSProperties } from "react"
import type { ModeAccent } from "@/components/landing/features"
import styles from "@/app/home.module.css"

const ACCENT: Record<ModeAccent, string> = {
  design: "#2563eb",
  draw: "#6b4eff",
  diagram: "#e8a317",
}

type Lang = "UML" | "C4" | "ERD"

function DesignVisual({ color, uid }: { color: string; uid: string }) {
  const glow = `${uid}-design-glow`
  const soft = `${uid}-design-soft`
  const clip = `${uid}-design-clip`
  return (
    <svg viewBox="0 0 520 280" className={styles.spotSvg} aria-hidden>
      <defs>
        <linearGradient id={glow} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopOpacity="0" />
        </linearGradient>
        <filter id={soft} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <clipPath id={clip}>
          <rect x="36" y="32" width="448" height="216" rx="16" />
        </clipPath>
      </defs>

      <rect width="520" height="280" rx="20" fill={`url(#${glow})`} opacity="0.55" />
      <circle
        cx="420"
        cy="60"
        r="70"
        fill={color}
        opacity="0.12"
        filter={`url(#${soft})`}
        className={styles.spotGlow}
      />
      <circle
        cx="80"
        cy="220"
        r="50"
        fill={color}
        opacity="0.1"
        filter={`url(#${soft})`}
        className={styles.spotGlow}
      />

      <rect
        x="36"
        y="32"
        width="448"
        height="216"
        rx="16"
        fill="var(--demo-surface)"
        stroke="var(--demo-stroke)"
      />

      <g clipPath={`url(#${clip})`}>
        <rect
          x="36"
          y="32"
          width="448"
          height="28"
          fill={`color-mix(in srgb, ${color} 12%, var(--demo-surface))`}
        />
        <circle cx="54" cy="46" r="4" fill="#ff6b5a" opacity="0.85" />
        <circle cx="68" cy="46" r="4" fill="#e8a317" opacity="0.85" />
        <circle cx="82" cy="46" r="4" fill="#22c55e" opacity="0.85" />

        <rect
          x="70"
          y="88"
          width="72"
          height="120"
          rx="12"
          fill="none"
          stroke={color}
          strokeOpacity="0.28"
          strokeDasharray="5 4"
        />
        <rect x="86" y="100" width="40" height="10" rx="3" fill="var(--demo-muted)" opacity="0.5" />

        <rect
          x="168"
          y="72"
          width="112"
          height="148"
          rx="18"
          fill={`color-mix(in srgb, ${color} 14%, var(--demo-surface))`}
          stroke={color}
          strokeWidth="2.5"
        />
        <rect x="184" y="94" width="80" height="16" rx="5" fill={color} opacity="0.55" />
        <rect x="184" y="122" width="64" height="9" rx="3" fill="var(--demo-muted)" />
        <rect x="184" y="138" width="72" height="9" rx="3" fill="var(--demo-muted)" opacity="0.65" />
        <rect x="184" y="164" width="48" height="40" rx="10" fill={color} opacity="0.22" />
        <rect x="184" y="214" width="44" height="14" rx="7" fill={color} opacity="0.8" />

        <rect
          x="308"
          y="92"
          width="150"
          height="110"
          rx="12"
          fill="var(--demo-chip)"
          stroke={color}
          strokeWidth="1.5"
        />
        <text x="324" y="114" className={styles.spotCaption}>
          Auto-layout
        </text>
        <rect x="324" y="126" width="44" height="52" rx="8" fill={color} opacity="0.35" />
        <rect x="376" y="126" width="44" height="52" rx="8" fill={color} opacity="0.55" />
        <rect x="428" y="126" width="18" height="52" rx="6" fill={color} opacity="0.25" />

        <polygon
          points="300,68 309,78 300,88 291,78"
          fill={color}
          className={styles.spotPulse}
        />
      </g>
    </svg>
  )
}

function DrawVisual({ color, uid }: { color: string; uid: string }) {
  const glow = `${uid}-draw-glow`
  const blur = `${uid}-draw-blur`
  const clip = `${uid}-draw-clip`
  return (
    <svg viewBox="0 0 520 280" className={styles.spotSvg} aria-hidden>
      <defs>
        <linearGradient id={glow} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopOpacity="0" />
        </linearGradient>
        <filter id={blur} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <clipPath id={clip}>
          <rect x="36" y="32" width="448" height="216" rx="16" />
        </clipPath>
      </defs>

      <rect width="520" height="280" rx="20" fill={`url(#${glow})`} opacity="0.55" />
      <circle
        cx="90"
        cy="70"
        r="60"
        fill={color}
        opacity="0.14"
        filter={`url(#${blur})`}
        className={styles.spotGlow}
      />
      <circle
        cx="430"
        cy="210"
        r="80"
        fill={color}
        opacity="0.1"
        filter={`url(#${blur})`}
        className={styles.spotGlow}
      />

      <rect
        x="36"
        y="32"
        width="448"
        height="216"
        rx="16"
        fill="var(--demo-surface)"
        stroke="var(--demo-stroke)"
      />

      <g clipPath={`url(#${clip})`}>
        <g transform="translate(56,52)">
          {[color, "#2563eb", "#e8a317", "#22c55e", "#ff6b5a"].map((c, i) => (
            <circle key={c} cx={i * 22} cy="0" r="8" fill={c} opacity={i === 0 ? 1 : 0.75} />
          ))}
        </g>

        <path
          className={styles.spotDrawPath}
          d="M70 170 C 120 70, 180 210, 250 120 S 360 70, 400 150"
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M90 190 C 150 150, 200 230, 280 170"
          fill="none"
          stroke={color}
          strokeOpacity="0.28"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        <rect x="86" y="96" width="42" height="32" rx="7" fill={color} opacity="0.35" />
        <ellipse cx="350" cy="188" rx="28" ry="20" fill={color} opacity="0.28" />
        <polygon points="390,96 420,146 360,146" fill={color} opacity="0.3" />

        <g transform="translate(280,208)">
          <line x1="0" y1="0" x2="70" y2="0" stroke={color} strokeWidth="2.5" />
          <polygon points="70,0 58,-7 58,7" fill={color} />
        </g>

        {/* Sticky — kept fully inside the artboard */}
        <g transform="translate(400,56)">
          <rect width="56" height="56" rx="6" fill="#e8a317" opacity="0.9" />
          <rect x="8" y="12" width="40" height="5" rx="2" fill="#1a1408" opacity="0.35" />
          <rect x="8" y="22" width="28" height="5" rx="2" fill="#1a1408" opacity="0.25" />
          <rect x="8" y="32" width="34" height="5" rx="2" fill="#1a1408" opacity="0.2" />
        </g>
      </g>
    </svg>
  )
}

function DiagramScene({
  lang,
  color,
  uid,
}: {
  lang: Lang
  color: string
  uid: string
}) {
  const arr = `${uid}-arr`

  if (lang === "C4") {
    return (
      <g>
        <rect x="70" y="100" width="100" height="70" rx="12" fill="var(--demo-chip)" stroke={color} strokeWidth="1.75" />
        <text x="120" y="130" textAnchor="middle" className={styles.spotCaption}>
          Person
        </text>
        <text x="120" y="148" textAnchor="middle" className={styles.spotHint}>
          [Actor]
        </text>
        <path d="M170 135 H210" stroke={color} strokeWidth="2" markerEnd={`url(#${arr})`} />
        <rect
          x="210"
          y="92"
          width="120"
          height="86"
          rx="12"
          fill={`color-mix(in srgb, ${color} 16%, var(--demo-chip))`}
          stroke={color}
          strokeWidth="1.75"
        />
        <text x="270" y="128" textAnchor="middle" className={styles.spotCaption}>
          System
        </text>
        <text x="270" y="146" textAnchor="middle" className={styles.spotHint}>
          [Software System]
        </text>
        <path d="M330 135 H370" stroke={color} strokeWidth="2" markerEnd={`url(#${arr})`} />
        <rect x="370" y="108" width="90" height="54" rx="10" fill="var(--demo-chip)" stroke={color} strokeWidth="1.75" />
        <text x="415" y="140" textAnchor="middle" className={styles.spotCaption}>
          Container
        </text>
      </g>
    )
  }

  if (lang === "ERD") {
    return (
      <g>
        <g transform="translate(70,96)">
          <rect width="150" height="100" rx="10" fill="var(--demo-chip)" stroke={color} strokeWidth="1.75" />
          <rect width="150" height="28" rx="10" fill={color} opacity="0.85" />
          <text x="75" y="19" textAnchor="middle" className={styles.spotCaption} fill="#1a1408">
            Customer
          </text>
          <text x="12" y="50" className={styles.spotHint}>
            PK  id
          </text>
          <text x="12" y="70" className={styles.spotHint}>
            name
          </text>
          <text x="12" y="90" className={styles.spotHint}>
            email
          </text>
        </g>
        <path
          d="M220 146 H268"
          stroke={color}
          strokeWidth="2"
          markerEnd={`url(#${arr})`}
        />
        <text x="244" y="138" textAnchor="middle" className={styles.spotHint}>
          1 — *
        </text>
        <g transform="translate(268,96)">
          <rect width="150" height="100" rx="10" fill="var(--demo-chip)" stroke={color} strokeWidth="1.75" />
          <rect width="150" height="28" rx="10" fill={color} opacity="0.85" />
          <text x="75" y="19" textAnchor="middle" className={styles.spotCaption} fill="#1a1408">
            Order
          </text>
          <text x="12" y="50" className={styles.spotHint}>
            PK  id
          </text>
          <text x="12" y="70" className={styles.spotHint}>
            FK  customer_id
          </text>
          <text x="12" y="90" className={styles.spotHint}>
            total
          </text>
        </g>
      </g>
    )
  }

  // UML / flowchart default
  return (
    <g>
      <rect
        x="64"
        y="100"
        width="88"
        height="44"
        rx="22"
        fill="var(--demo-chip)"
        stroke={color}
        strokeWidth="1.75"
      />
      <text x="108" y="127" textAnchor="middle" className={styles.spotCaption}>
        Start
      </text>
      <path d="M152 122 H188" stroke={color} strokeWidth="2" markerEnd={`url(#${arr})`} />
      <polygon
        points="230,90 270,122 230,154 190,122"
        fill={`color-mix(in srgb, ${color} 18%, var(--demo-chip))`}
        stroke={color}
        strokeWidth="1.75"
        className={styles.spotPulse}
      />
      <text x="230" y="126" textAnchor="middle" className={styles.spotCaption}>
        ?
      </text>
      <path d="M270 122 H306" stroke={color} strokeWidth="2" markerEnd={`url(#${arr})`} />
      <rect
        x="306"
        y="98"
        width="100"
        height="50"
        rx="10"
        fill="var(--demo-chip)"
        stroke={color}
        strokeWidth="1.75"
      />
      <text x="356" y="128" textAnchor="middle" className={styles.spotCaption}>
        Process
      </text>
      <g transform="translate(70,170)">
        <rect width="130" height="64" rx="8" fill="var(--demo-chip)" stroke={color} />
        <rect width="130" height="22" rx="8" fill={color} opacity="0.8" />
        <text x="65" y="15" textAnchor="middle" className={styles.spotCaption} fill="#1a1408">
          Order
        </text>
        <text x="12" y="40" className={styles.spotHint}>
          PK  id
        </text>
        <text x="12" y="56" className={styles.spotHint}>
          FK  user_id
        </text>
      </g>
      <path
        d="M200 200 C 240 200, 260 170, 306 148"
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeDasharray="5 4"
      />
    </g>
  )
}

function DiagramVisual({ color, uid }: { color: string; uid: string }) {
  const [lang, setLang] = React.useState<Lang>("UML")
  const glow = `${uid}-diag-glow`
  const blur = `${uid}-diag-blur`
  const clip = `${uid}-diag-clip`
  const langs: Lang[] = ["UML", "C4", "ERD"]

  return (
    <div className={styles.diagramStage}>
      <div className={styles.diagramLangs} role="tablist" aria-label="Diagram language">
        {langs.map((l) => {
          const active = l === lang
          return (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={active}
              className={`${styles.diagramLangBtn} ${active ? styles.diagramLangBtnActive : ""}`}
              onClick={() => setLang(l)}
            >
              {l}
            </button>
          )
        })}
      </div>

      <svg
        viewBox="0 0 520 280"
        className={styles.spotSvg}
        role="img"
        aria-label={`${lang} diagram preview`}
      >
        <defs>
          <linearGradient id={glow} x1="0.2" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopOpacity="0" />
          </linearGradient>
          <marker
            id={`${uid}-arr`}
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L6,3 L0,6 Z" fill={color} />
          </marker>
          <filter id={blur} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <clipPath id={clip}>
            <rect x="36" y="32" width="448" height="216" rx="16" />
          </clipPath>
        </defs>

        <rect width="520" height="280" rx="20" fill={`url(#${glow})`} opacity="0.55" />
        <circle
          cx="460"
          cy="50"
          r="55"
          fill={color}
          opacity="0.12"
          filter={`url(#${blur})`}
          className={styles.spotGlow}
        />
        <circle
          cx="50"
          cy="230"
          r="45"
          fill={color}
          opacity="0.1"
          filter={`url(#${blur})`}
          className={styles.spotGlow}
        />

        <rect
          x="36"
          y="32"
          width="448"
          height="216"
          rx="16"
          fill="var(--demo-surface)"
          stroke="var(--demo-stroke)"
        />

        <g clipPath={`url(#${clip})`}>
          <DiagramScene lang={lang} color={color} uid={uid} />
        </g>
      </svg>
    </div>
  )
}

export function SpotlightVisual({ kind }: { kind: ModeAccent }) {
  const color = ACCENT[kind]
  const uid = React.useId().replace(/:/g, "")
  return (
    <div
      className={styles.spotStage}
      style={{ "--demo-accent": color } as CSSProperties}
    >
      {kind === "design" ? (
        <DesignVisual color={color} uid={uid} />
      ) : kind === "draw" ? (
        <DrawVisual color={color} uid={uid} />
      ) : (
        <DiagramVisual color={color} uid={uid} />
      )}
    </div>
  )
}
