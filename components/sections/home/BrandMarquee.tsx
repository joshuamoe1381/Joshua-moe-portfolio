import { brands } from "@/data/brands";
import { withBasePath } from "@/lib/base-path";
import { resolvePublicLogo } from "@/lib/media";

const logos = brands.flatMap(({ name, logo: path }) => {
  const logo = resolvePublicLogo(path);
  return logo ? [{ name, logo }] : [];
});

function LogoRow({ hidden }: { hidden?: boolean }) {
  return (
    <ul
      className="flex items-center gap-12 pr-12 md:gap-16 md:pr-16"
      aria-hidden={hidden || undefined}
    >
      {logos.map(({ name, logo }) => (
        <li key={name} className="flex h-8 shrink-0 items-center md:h-9">
          {/* Logos are pre-converted white PNGs; native img avoids next/image SVG hydration issues. */}
          {/* Low priority keeps them out of the preload list. Not lazy: a lazy logo would still be blank when it scrolls in. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBasePath(logo.src)}
            alt={hidden ? "" : name}
            width={logo.width}
            height={logo.height}
            fetchPriority="low"
            decoding="async"
            className="h-full w-auto max-w-[10.5rem] object-contain"
          />
        </li>
      ))}
    </ul>
  );
}

export function BrandMarquee() {
  return (
    <div className="brand-marquee relative overflow-hidden" aria-label="Selected brands">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-bg to-transparent md:w-24" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-bg to-transparent md:w-24" />
      <div className="brand-marquee-track flex items-center">
        <LogoRow />
        <LogoRow hidden />
      </div>
    </div>
  );
}
