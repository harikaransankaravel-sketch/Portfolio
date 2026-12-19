import { asset } from "./asset";

/**
 * next/image loader for a static host. The images in /public are already optimised WebP,
 * so this only adds the base path; there is no resizing server on GitHub Pages.
 */
export default function imageLoader({ src }: { src: string; width: number; quality?: number }) {
  return asset(src);
}
