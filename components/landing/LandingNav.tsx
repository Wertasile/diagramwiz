"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { SITE } from "@/components/landing/links"
import styles from "@/app/home.module.css"

const ANCHORS = [
  { href: "#design", label: "Design" },
  { href: "#draw", label: "Draw" },
  { href: "#diagram", label: "Diagram" },
] as const

export function LandingNav() {
  const [scrolled, setScrolled] = React.useState(false)
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  const close = () => setOpen(false)

  return (
    <header
      className={`${styles.navWrap} ${scrolled ? styles.navScrolled : ""}`}
    >
      {open ? (
        <div className={styles.navDrawer} role="dialog" aria-label="Menu">
          {ANCHORS.map((a) => (
            <a
              key={a.href}
              href={a.href}
              className={styles.navDrawerLink}
              onClick={close}
            >
              {a.label}
            </a>
          ))}
          <Link
            href="/playground"
            className={styles.navDrawerCta}
            onClick={close}
          >
            <Button type="button" size="sm" className={styles.navDrawerCtaBtn}>
              Launch playground
              <ArrowRight data-icon="inline-end" />
            </Button>
          </Link>
        </div>
      ) : null}

      <nav className={styles.nav} aria-label="Primary">
        <a href="#top" className={styles.navBrand} onClick={close}>
          {SITE.name}
        </a>

        <div className={styles.navLinks}>
          {ANCHORS.map((a) => (
            <a key={a.href} href={a.href} className={styles.navLink}>
              {a.label}
            </a>
          ))}
        </div>

        <div className={styles.navActions}>
          <ThemeToggle />
          <Button
            render={<Link href="/playground" />}
            size="sm"
            className={styles.navCta}
          >
            Playground
            <ArrowRight data-icon="inline-end" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className={styles.navMenuBtn}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </nav>
    </header>
  )
}
