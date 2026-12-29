import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { useNearScreen, useScrollFrame, useStageSupport } from "@/hooks/use-stage";
import { cn } from "@/lib/utils";

const HouseScene = lazy(() => import("@/scenes/HouseScene"));

const STEPS = [
  {
    name: "Windows",
    body: "Glass, frames, sills and doors, all washed with pure water and left with a spotless, streak-free shine.",
    badge: "Pure-water clean",
  },
  {
    name: "Gutters",
    body: "Leaves, moss and debris vacuumed out safely, so rain runs down the pipe instead of over the edge and into your walls.",
    badge: "Gutter vacuum",
  },
  {
    name: "Fascias & soffits",
    body: "The whole roofline brought back. It’s the first thing you see from the road and the last thing anyone gets round to.",
    badge: "Roofline",
  },
  {
    name: "Conservatory",
    body: "Roof and frame, both done properly. The room underneath gets its daylight back.",
    badge: "Roof + frame",
  },
  {
    name: "Solar panels",
    body: "Panels do their best work when the sun can reach them. Pure-water care keeps the grime out of the way.",
    badge: "Pure-water clean",
  },
] as const;

export function HouseTour() {
  const section = useRef<HTMLElement>(null);
  const steps = useRef<(HTMLLIElement | null)[]>([]);
  const [step, setStep] = useState(-1);
  const support = useStageSupport();
  const near = useNearScreen(section, "60% 0px");
  const [wanted, setWanted] = useState(false);
  if (near && !wanted) setWanted(true);

  const read = useCallback(() => {
    // on phones the model sits above the words, so the reading line is lower
    const line = window.innerHeight * (window.innerWidth < 1024 ? 0.8 : 0.6);
    let current = -1;
    steps.current.forEach((el, i) => {
      if (el && el.getBoundingClientRect().top < line) current = i;
    });
    setStep(current);
  }, []);
  useScrollFrame(read);

  return (
    <section id="jobs" ref={section} className="relative bg-background">
      <div className="mx-auto max-w-[88rem] px-5 pt-24 md:px-12 md:pt-28">
        <h2 className="max-w-[15ch] font-display text-[2.5rem] leading-none font-extrabold tracking-[-0.035em] text-balance md:text-7xl">
          One house, five jobs. Scroll and we’ll clean it.
        </h2>
        <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted-foreground">
          Homes and businesses, as a one-off or on a regular round. Have the lot done or just the
          bit that’s bugging you.
        </p>
      </div>

      <div className="lg:grid">
        <div className="sticky top-0 z-10 h-[52svh] bg-background lg:z-0 lg:col-start-1 lg:row-start-1 lg:h-svh">
          {support?.webgl && wanted && (
            <div className="absolute inset-0 pt-14 lg:pt-0">
              <Suspense fallback={null}>
                <HouseScene step={step} still={support.still} running={near} />
              </Suspense>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 -bottom-10 h-10 bg-linear-to-b from-background to-transparent lg:hidden" />
        </div>

        <ol className="pointer-events-none relative mx-auto w-full max-w-[88rem] px-5 pb-[12svh] md:px-12 lg:col-start-1 lg:row-start-1 lg:pt-[18svh] lg:pb-[30svh]">
          {STEPS.map((s, i) => (
            <li
              key={s.name}
              ref={(el) => {
                steps.current[i] = el;
              }}
              className="flex min-h-[56svh] items-start pt-12 lg:min-h-[72svh] lg:items-center lg:pt-0"
            >
              <div
                className={cn(
                  "w-full max-w-md rounded-3xl glass-day p-6 transition-opacity duration-500 md:p-8",
                  step === i ? "opacity-100" : "opacity-45",
                )}
              >
                <h3 className="font-display text-[2rem] leading-none font-bold tracking-[-0.03em] md:text-[2.6rem]">
                  {s.name}
                </h3>
                <p className="mt-4 text-[1.05rem] leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
                <p className="mt-6 border-t border-border pt-4 font-mono text-xs font-medium text-water-deep">
                  {s.badge}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
