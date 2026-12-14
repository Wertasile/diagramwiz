import type { ModeAccent, ModeFeatureSection } from "@/components/landing/features"
import { ModeFeatures } from "@/components/landing/ModeFeatures"
import {
  DesignMark,
  DiagramMark,
  DrawMark,
} from "@/components/landing/icons"
import styles from "@/app/home.module.css"

const ACCENT_CLASS: Record<ModeAccent, string> = {
  design: styles.accent_design,
  draw: styles.accent_draw,
  diagram: styles.accent_diagram,
}

const MARK: Record<ModeAccent, typeof DesignMark> = {
  design: DesignMark,
  draw: DrawMark,
  diagram: DiagramMark,
}

export function ModeSection({ section }: { section: ModeFeatureSection }) {
  const Mark = MARK[section.accent]

  return (
    <section
      id={section.id}
      className={`${styles.modeSection} ${ACCENT_CLASS[section.accent]}`}
      aria-labelledby={`${section.id}-title`}
    >
      <div className={styles.modeIntro}>
        <div className={styles.modeIntroCopy}>
          <p className={styles.modeLabel}>{section.label}</p>
          <h2 id={`${section.id}-title`} className={styles.modeTitle}>
            {section.title}
          </h2>
          <p className={styles.modeLede}>{section.lede}</p>
        </div>
        <Mark className={styles.modeMark} />
      </div>
      <ModeFeatures section={section} />
    </section>
  )
}
