export const SITE_SECTIONS = [
  { id: 'hero', label: 'Home', href: '#hero' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'map', label: 'Projects', href: '#map' },
  { id: 'products', label: 'Products', href: '#products' },
] as const

export type SiteSectionId = (typeof SITE_SECTIONS)[number]['id']
