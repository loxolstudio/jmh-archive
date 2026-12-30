import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { useNearScreen, useScrollFrame, useStageSupport } from "@/hooks/use-stage";
import { PhoneGlass } from "@/scenes/PhoneGlass";
import { WHATSAPP } from "@/lib/quote";
import { cn } from "@/lib/utils";
import { WhatsAppButton } from "./Marks";

const HeroScene = lazy(() => import("@/scenes/HeroScene"));

const clamp = (n: number) => Math.min(1, Math.max(0, n));

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const headline = useRef<HTMLHeadingElement>(null);
  const progress = useRef(0);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const support = useStageSupport();
  const running = useNearScreen(section);

  const read = useCallback(() => {
    const el = section.current;
    if (!el) return;
    const p = clamp(-el.getBoundingClientRect().top / (el.offsetHeight - window.innerHeight));
    progress.current = p;
    el.style.setProperty("--p", p.toFixed(4));
    el.style.setProperty("--out", clamp(1 - p * 4.5).toFixed(3));
    el.style.setProperty("--in", clamp((p - 0.56) * 5).toFixed(3));
  }, []);
  useScrollFrame(read);

  return (
    <section id="top" ref={section} className="relative h-[190svh] md:h-[230svh]">
      <div className="sticky top-0 h-svh overflow-hidden bg-night">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-background"
          style={{ opacity: "var(--p, 0)", willChange: "opacity" }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: "calc(1 - var(--p, 0))",
            willChange: "opacity",
            background:
              "radial-gradient(circle at 60% 28%, color-mix(in oklab, var(--water-deep) 38%, transparent), transparent 62%)",
          }}
        />
        {support?.webgl && (
          <div
            data-scene-ready={ready || undefined}
            className={cn(
              "absolute inset-0 cursor-crosshair transition-opacity duration-500 md:duration-1000",
              ready ? "opacity-100" : "opacity-0",
            )}
          >
            {support.phone ? (
              <PhoneGlass
                progress={progress}
                headline={headline}
                still={support.still}
                running={running}
                onReady={onReady}
              />
            ) : (
              <Suspense fallback={null}>
                <HeroScene
                  progress={progress}
                  still={support.still}
                  running={running}
                  onReady={onReady}
                />
              </Suspense>
            )}
          </div>
        )}
        {support && !support.webgl && (
          <p
            aria-hidden
            className="absolute inset-x-4 top-[18svh] font-display text-[17vw] leading-[0.86] font-extrabold text-on-night opacity-(--out)"
          >
            CRYSTAL <span className="block text-right">CLEAN</span>
          </p>
        )}

        <div
          className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-linear-to-t from-night via-night/55 via-22% to-transparent to-48% px-5 pb-28 text-on-night md:px-12 md:pb-12"
          style={{ opacity: "var(--out, 1)", willChange: "opacity" }}
        >
          <div className="mx-auto grid w-full max-w-[84rem] gap-4 md:grid-cols-[minmax(0,1fr)_24rem] md:items-end md:gap-12">
            <h1
              ref={headline}
              className="max-w-[15ch] font-display text-[2.15rem] leading-[0.98] font-extrabold tracking-[-0.035em] text-balance sm:text-5xl lg:text-[3.6rem]"
            >
              When did you last get your windows done?
            </h1>
            <div className="md:pb-2">
              <p className="max-w-[40ch] text-[0.95rem] leading-relaxed text-on-night-soft md:text-base">
                We’re JMH, window cleaners from Pelsall. We do gutters, conservatories and solar
                panels too, all round Walsall and Cannock.
              </p>
              <div className="mt-6 hidden items-center gap-6 md:flex">
                <WhatsAppButton href={WHATSAPP} className="pointer-events-auto">
                  Get a free quote
                </WhatsAppButton>
                {ready && <span className="text-sm text-on-night-soft">or wipe the glass</span>}
              </div>
              {ready && (
                <p className="mt-3 text-sm font-medium text-water md:hidden">
                  Bit mucky, that glass. Give it a wipe.
                </p>
              )}
            </div>
          </div>
        </div>

        <div
          className="pointer-events-none absolute inset-0 grid place-items-center px-5"
          style={{
            opacity: "var(--in, 0)",
            willChange: "opacity, transform",
            transform: "translateY(calc((1 - var(--in, 0)) * 60px))",
          }}
        >
          <p className="max-w-[12ch] text-center font-display text-[3rem] leading-[0.96] font-extrabold tracking-[-0.04em] text-balance text-foreground sm:text-7xl lg:text-[7.5rem]">
            Oh look, it’s sunny out.
          </p>
        </div>
      </div>
    </section>
  );
}
