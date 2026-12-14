import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SITE } from "@/components/landing/links"
import styles from "@/app/home.module.css"

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-brand">
      <h1 id="hero-brand" className={styles.brand}>
        <span className={styles.betaTag} aria-label="Beta">
          Beta
        </span>
        <span className={styles.brandWord}>{SITE.name}</span>
      </h1>
      <p className={styles.catchphrase}>{SITE.catchphrase}</p>
      <p className={styles.lede}>{SITE.lede}</p>
      <div className={styles.ctaRow}>
        <Button render={<Link href="/playground" />} size="lg">
          Launch playground
          <ArrowRight data-icon="inline-end" />
        </Button>
        <Button render={<a href="#design" />} variant="outline" size="lg">
          Explore modes
        </Button>
      </div>
      <p className={styles.heroNote}>
        Jump straight into the editor — nothing to configure first.
      </p>
    </section>
  )
}
