import { useRef } from "react";
import afterPhone from "@/assets/bay-after-phone.webp.asset.json";
import after from "@/assets/bay-after.webp.asset.json";
import beforePhone from "@/assets/bay-before-phone.webp.asset.json";
import before from "@/assets/bay-before.webp.asset.json";
import { resolveAssetUrl } from "@/lib/assets";

export function BeforeAfter() {
  const frame = useRef<HTMLDivElement>(null);
  return (
    <section id="before-after" className="scroll-mt-20 bg-background py-16 md:py-28">
      <div className="mx-auto flex max-w-[88rem] flex-col gap-4 px-5 pb-8 md:flex-row md:items-end md:justify-between md:px-12 md:pb-12">
        <h2 className="rise max-w-[13ch] font-display text-[2.5rem] leading-none font-extrabold tracking-[-0.035em] md:text-7xl">
          You stop noticing the dirt.
        </h2>
        <p className="max-w-[38ch] text-lg leading-relaxed text-muted-foreground">
          Then somebody cleans it. Drag the handle and see for yourself.
        </p>
      </div>

      <div
        ref={frame}
        className="wipe relative mx-auto aspect-[4/5] max-w-[110rem] overflow-hidden select-none md:aspect-[2/1] 2xl:rounded-3xl"
      >
        <picture>
          <source media="(max-width: 767px)" srcSet={resolveAssetUrl(afterPhone.url)} />
          <img
            src={resolveAssetUrl(after.url)}
            alt="A bay window after cleaning, with bright white frames and clear glass reflecting the sky"
            width={1536}
            height={1024}
            loading="lazy"
            draggable={false}
            className="absolute inset-0 size-full object-cover"
          />
        </picture>
        <picture>
          <source media="(max-width: 767px)" srcSet={resolveAssetUrl(beforePhone.url)} />
          <img
            src={resolveAssetUrl(before.url)}
            alt="The same bay window before cleaning, with film on the glass and algae on the frames"
            width={1536}
            height={1024}
            loading="lazy"
            draggable={false}
            className="wipe-dirty absolute inset-0 size-full object-cover"
          />
        </picture>
        <span className="pointer-events-none absolute bottom-4 left-4 rounded-full glass-night px-4 py-2 text-sm font-semibold text-on-night">
          Before
        </span>
        <span className="pointer-events-none absolute right-4 bottom-4 rounded-full glass-night px-4 py-2 text-sm font-semibold text-on-night">
          After
        </span>

        {/* the blade: rubber edge, steel channel, grip */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-0"
          style={{ left: "var(--at)" }}
        >
          <div className="absolute inset-y-0 -left-px w-0.5 bg-water" />
          <div className="absolute inset-y-0 left-px w-[5px] bg-linear-to-r from-on-night via-on-night-soft to-on-night" />
          <div className="wipe-handle absolute top-1/2 left-0 flex h-24 w-11 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1.5 rounded-full glass-night">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="h-px w-4 bg-on-night" />
            ))}
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={0.1}
          defaultValue={50}
          aria-label="Slide between before and after cleaning"
          onInput={(e) => frame.current?.style.setProperty("--x", e.currentTarget.value)}
          className="absolute inset-0 m-0 size-full"
        />
      </div>
      <p className="mx-auto max-w-[88rem] px-5 pt-4 text-sm text-muted-foreground md:px-12">
        This one’s an example picture, not one of our jobs.
      </p>
    </section>
  );
}
