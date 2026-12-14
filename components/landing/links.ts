/** Editable footer / social URLs — replace placeholder hrefs when ready. */

export type FooterLink = {
  label: string
  href: string
  /** When true, link is a fill-in slot (disabled / coming soon). */
  placeholder?: boolean
  external?: boolean
}

export const SITE = {
  name: "DiagramWiz",
  catchphrase: "Design interfaces. Draw freely. Diagram anything.",
  lede: "A local-first canvas for UI design, freehand sketching, and structured diagrams — no signup.",
  author: {
    name: "Ahmed Arfan",
    href: "https://ahmedarfan.com",
  },
  github: "https://github.com/Wertasile",
} as const

export const PRODUCT_LINKS: FooterLink[] = [
  { label: "Playground", href: "/playground" },
  { label: "Design", href: "#design" },
  { label: "Draw", href: "#draw" },
  { label: "Diagram", href: "#diagram" },
]

export const CONNECT_LINKS: FooterLink[] = [
  {
    label: "GitHub",
    href: SITE.github,
    external: true,
  },
  {
    label: "Website",
    href: SITE.author.href,
    external: true,
  },
  {
    label: "Twitter / X",
    href: "#",
    placeholder: true,
  },
  {
    label: "Discord",
    href: "#",
    placeholder: true,
  },
]

export const RESOURCE_LINKS: FooterLink[] = [
  {
    label: "Docs",
    href: "#",
    placeholder: true,
  },
  {
    label: "Changelog",
    href: "#",
    placeholder: true,
  },
  {
    label: "Privacy",
    href: "#",
    placeholder: true,
  },
]
