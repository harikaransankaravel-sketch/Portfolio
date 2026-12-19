import { CinematicReveal } from "@/components/CinematicReveal";
import { Contact } from "@/components/Contact";
import { FeaturedPosters } from "@/components/FeaturedPosters";
import { FramesInMotion, type ResolvedFrameItem } from "@/components/FramesInMotion";
import { Hero } from "@/components/Hero";
import { Intro } from "@/components/Intro";
import { Services } from "@/components/Services";
import { VisualSnippets, type ResolvedSnippetItem } from "@/components/VisualSnippets";
import {
  CONTACT_REEL,
  FRAMES_IN_MOTION,
  HERO_ROLES,
  SITE_CONFIG,
  VISUAL_SNIPPETS,
} from "@/data/portfolio";
import { getVideoSrc, hasVideoFile, resolveVideoPoster } from "@/lib/media";

const structuredData = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "HK",
  jobTitle: HERO_ROLES.join(", "),
  description: SITE_CONFIG.description,
};

export default function HomePage() {
  const frames: ResolvedFrameItem[] = FRAMES_IN_MOTION.map((item) => ({
    ...item,
    posterSrc: resolveVideoPoster(item.posterSrc),
    videoSrc: getVideoSrc(item.videoFile),
    hasVideo: hasVideoFile(item.videoFile),
  }));

  const snippets: ResolvedSnippetItem[] = VISUAL_SNIPPETS.map((item) => ({
    ...item,
    posterSrc: resolveVideoPoster(item.posterSrc),
    videoSrc: getVideoSrc(item.videoFile),
    hasVideo: hasVideoFile(item.videoFile),
  }));

  const reelPosterSrc = resolveVideoPoster(CONTACT_REEL.posterSrc);
  const reelVideoSrc = getVideoSrc(CONTACT_REEL.videoFile);
  const reelHasVideo = hasVideoFile(CONTACT_REEL.videoFile);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Hero />
      <main>
        <Intro />
        <Services />
        <FeaturedPosters />
        <CinematicReveal />
        <FramesInMotion items={frames} />
        <VisualSnippets items={snippets} />
      </main>
      <Contact
        reelTitle={CONTACT_REEL.title}
        reelVideoSrc={reelVideoSrc}
        reelPosterSrc={reelPosterSrc}
        reelHasVideo={reelHasVideo}
      />
    </>
  );
}
