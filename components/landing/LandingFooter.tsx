import Link from "next/link"
import {
  CONNECT_LINKS,
  PRODUCT_LINKS,
  RESOURCE_LINKS,
  SITE,
  type FooterLink,
} from "@/components/landing/links"
import styles from "@/app/home.module.css"

function FooterLinkItem({ link }: { link: FooterLink }) {
  if (link.placeholder) {
    return (
      <span className={styles.footerPlaceholder} aria-disabled="true">
        {link.label}
        <span className={styles.footerSoon}> — soon</span>
      </span>
    )
  }

  if (link.external) {
    return (
      <a
        href={link.href}
        target="_blank"
        rel="noreferrer"
        className={styles.footerLink}
      >
        {link.label}
      </a>
    )
  }

  if (link.href.startsWith("/")) {
    return (
      <Link href={link.href} className={styles.footerLink}>
        {link.label}
      </Link>
    )
  }

  return (
    <a href={link.href} className={styles.footerLink}>
      {link.label}
    </a>
  )
}

function FooterColumn({
  title,
  links,
}: {
  title: string
  links: FooterLink[]
}) {
  return (
    <div className={styles.footerCol}>
      <h3 className={styles.footerColTitle}>{title}</h3>
      <ul className={styles.footerColList}>
        {links.map((link) => (
          <li key={link.label}>
            <FooterLinkItem link={link} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerGrid}>
        <div className={styles.footerBrand}>
          <p className={styles.footerBrandName}>{SITE.name}</p>
          <p className={styles.footerBrandLede}>{SITE.catchphrase}</p>
        </div>
        <FooterColumn title="Product" links={PRODUCT_LINKS} />
        <FooterColumn title="Connect" links={CONNECT_LINKS} />
        <FooterColumn title="Resources" links={RESOURCE_LINKS} />
      </div>
      <div className={styles.footerBottom}>
        <p>
          Built by{" "}
          <a
            href={SITE.author.href}
            target="_blank"
            rel="noreferrer"
            className={styles.footerLink}
          >
            {SITE.author.name}
          </a>
        </p>
        <a
          href={SITE.github}
          target="_blank"
          rel="noreferrer"
          className={styles.footerLink}
        >
          GitHub
        </a>
      </div>
    </footer>
  )
}
