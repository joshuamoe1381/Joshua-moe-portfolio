import { BrandMarquee } from "@/components/sections/home/BrandMarquee";
import { BtsCarousel } from "@/components/sections/home/BtsCarousel";
import { MediaFrame } from "@/components/ui/MediaFrame";
import type { BtsStill } from "@/data/bts";
import { site } from "@/data/site";

export function Hero({
  heroSrc,
  btsStills = [],
}: {
  heroSrc?: string;
  btsStills?: BtsStill[];
}) {
  return (
    <section className="relative min-h-[100svh] pt-[72px] md:pt-[84px]">
      <div className="flex min-h-[calc(100svh-72px)] flex-col md:min-h-[calc(100svh-84px)]">
        <div className="grid-page flex items-start justify-between gap-6 pt-6 md:pt-10">
          <p className="meta max-w-[14rem] text-ink-secondary md:max-w-none">
            {site.jobTitle}
          </p>
          <p className="meta text-right text-ink-secondary">
            {site.location.label}
          </p>
        </div>

        <div className="grid-page mt-8 flex items-center gap-5 sm:gap-8 md:mt-10 lg:mt-12 lg:gap-12">
          <div className="relative size-[clamp(6.75rem,24vw,20rem)] shrink-0 rounded-full border border-white/25 p-[5px] sm:p-[7px]">
            <div className="relative h-full w-full overflow-hidden rounded-full border border-white/10 bg-bg-elevated">
              <MediaFrame
                src={heroSrc}
                alt="Joshua Moe seated in a director's chair on set."
                seed="joshua-hero"
                className="absolute inset-0 rounded-full"
                sizes="(min-width: 1024px) 320px, 40vw"
                objectPosition="center 32%"
                priority
              />
            </div>
          </div>

          <div className="min-w-0">
            <h1 className="font-display text-[clamp(2.35rem,6.6vw,8.75rem)] font-medium leading-[0.82] tracking-[-0.055em] uppercase">
              <span className="block">Joshua</span>
              <span className="block">Moe</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink-secondary md:mt-7 md:text-base">
              {site.disciplines}
            </p>
          </div>
        </div>

        <div className="min-h-8 flex-1" aria-hidden="true" />

        <div className="relative h-[clamp(11.5rem,23svh,17rem)] px-[clamp(20px,3vw,64px)]">
          <BtsCarousel stills={btsStills} />
        </div>

        <div className="min-h-8 flex-1" aria-hidden="true" />

        <div className="mt-1">
          <BrandMarquee />
        </div>

        <div className="grid-page mt-8 flex items-end justify-between gap-6 border-t border-line pt-6 pb-8 md:mt-10 md:pb-10">
          <p className="meta text-ink">{site.availability}</p>
          <a href="#selected-work" className="meta text-ink-secondary hover:text-ink">
            Scroll to explore ↓
          </a>
        </div>
      </div>
    </section>
  );
}
