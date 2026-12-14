import type { Metadata } from "next"
import { LandingNav } from "@/components/landing/LandingNav"
import { Hero } from "@/components/landing/Hero"
import { ModeSection } from "@/components/landing/ModeSection"
import { LandingFooter } from "@/components/landing/LandingFooter"
import { BgShapes } from "@/components/landing/BgShapes"
import { MODE_SECTIONS } from "@/components/landing/features"
import { SITE } from "@/components/landing/links"
import styles from "./home.module.css"

export const metadata: Metadata = {
  title: `${SITE.name} — Design, draw, and diagram`,
  description: `${SITE.catchphrase} ${SITE.lede}`,
}

export default function Page() {
  return (
    <div id="top" className={styles.page} data-mode="design">
      <div className={styles.atmosphere} aria-hidden="true">
        <div className={styles.bgHues} />
        <BgShapes />
        <div className={styles.bgVignette} />
      </div>
      <main className={styles.main}>
        <Hero />
        {MODE_SECTIONS.map((section) => (
          <ModeSection key={section.id} section={section} />
        ))}
      </main>
      <LandingFooter />
      <LandingNav />
    </div>
  )
}
