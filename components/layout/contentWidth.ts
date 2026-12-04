/**
 * Tailwind scans this file (it lives under components/) so both classes below
 * are generated.
 *
 * Work screens built around wide tables or side-by-side panels use more of a
 * desktop monitor. Reading and form pages (settings, help, events) keep the
 * narrower column so their lines and inputs don't stretch across the screen.
 */
const WIDE_SECTIONS = [
  "/clerking",
  "/invoices",
  "/bidders",
  "/lots",
  "/consignors",
  "/reports",
  "/directory",
  "/admin",
] as const;

export function isWideWorkspacePath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return WIDE_SECTIONS.some(
    (section) => pathname === section || pathname.startsWith(`${section}/`)
  );
}

/** Tailwind max-width class for the main content column on this page. */
export function contentMaxWidthClass(pathname: string | null | undefined): string {
  return isWideWorkspacePath(pathname) ? "max-w-screen-2xl" : "max-w-6xl";
}
