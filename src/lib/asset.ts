/**
 * Path prefix the site is served under. Empty locally; "/HK-Portfolio" on GitHub Pages
 * (set in next.config.ts). Next.js adds it to its own routes and scripts, but not to raw
 * asset URLs, so anything pointing into /public goes through asset() or the image loader.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function asset(src: string): string {
  return src.startsWith("/") && !src.startsWith("//") ? `${BASE_PATH}${src}` : src;
}
