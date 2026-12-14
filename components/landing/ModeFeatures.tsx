import type { ModeFeatureSection } from "@/components/landing/features"
import { FeatureGlyph } from "@/components/landing/icons"
import { SpotlightVisual } from "@/components/landing/SpotlightVisual"
import styles from "@/app/home.module.css"

export function ModeFeatures({ section }: { section: ModeFeatureSection }) {
  const { spotlight, cards, notes } = section

  return (
    <div className={styles.featuresBlock}>
      <div className={styles.spotlight}>
        <div className={styles.spotlightCopy}>
          <p className={styles.spotlightEyebrow}>Spotlight</p>
          <h3 className={styles.spotlightTitle}>{spotlight.title}</h3>
          <p className={styles.spotlightText}>{spotlight.body}</p>
          <ul className={styles.spotlightChips} aria-label="Highlights">
            {cards.map((card) => (
              <li key={card.title} className={styles.spotlightChip}>
                <FeatureGlyph name={card.icon} size={14} />
                <span>{card.title}</span>
              </li>
            ))}
          </ul>
        </div>
        <SpotlightVisual kind={spotlight.visual} />
      </div>

      <ul className={styles.miniCardGrid}>
        {cards.map((card) => (
          <li key={card.title} className={styles.miniCard}>
            <div className={styles.miniCardIcon} aria-hidden>
              <FeatureGlyph name={card.icon} className={styles.cardGlyph} />
            </div>
            <div>
              <h4 className={styles.miniCardTitle}>{card.title}</h4>
              <p className={styles.miniCardText}>{card.body}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className={styles.notes}>
        {notes.map((note) => (
          <p key={note.title} className={styles.note}>
            <span className={styles.noteTitle}>{note.title}</span>
            {note.body}
          </p>
        ))}
      </div>
    </div>
  )
}
