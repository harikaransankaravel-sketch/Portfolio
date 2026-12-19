import fs from "node:fs";
import path from "node:path";

const VIDEOS_DIR = path.join(process.cwd(), "public", "assets", "videos");

export function hasVideoFile(fileName: string): boolean {
  try {
    return fs.existsSync(path.join(VIDEOS_DIR, fileName));
  } catch {
    return false;
  }
}

export function getVideoSrc(fileName: string): string {
  return `/assets/videos/${fileName}`;
}

export function resolveVideoPoster(posterSrc: string): string {
  const webpCandidate = posterSrc.replace(/\.png$/i, ".webp");
  const fullPath = path.join(process.cwd(), "public", webpCandidate.replace(/^\//, ""));
  try {
    if (fs.existsSync(fullPath)) {
      return webpCandidate;
    }
  } catch {
    // fallback to original poster
  }
  return posterSrc;
}
