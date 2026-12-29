import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useNearScreen, useScrollFrame, useStageSupport } from "@/hooks/use-stage";
import { cn } from "@/lib/utils";

const loadHouse = () => import("@/scenes/HouseScene");
const HouseScene = lazy(loadHouse);

const STEPS = [
  {
    name: "Windows",
    body: "Not just the glass. We do the frames, the sills and the doors as well, and it all dries without streaks.",
    badge: "Pure-water clean",
  },
  {
    name: "Gutters",
    body: "Does it pour over the edge when it rains? They’re probably blocked. We vacuum out the leaves and moss before you end up with damp.",
    badge: "Gutter vacuum",
  },
  {
    name: "Fascias & soffits",
    body: "The boards under the edge of your roof. If yours used to be white and now they’re a bit green, that’s us.",
    badge: "Roofline",
  },
  {
    name: "Conservatory",
    body: "Nobody wants to sit under a green roof. We clean the top and all the frames, so you can see the sky again.",
    badge: "Roof + frame",
  },
  {
    name: "Solar panels",
    body: "You paid good money for them. Dirt blocks the sun, so we wash it off with pure water.",
    badge: "Pure-water clean",
  },
] as const;

export function HouseTour() {
  const section = useRef<HTMLElement>(null);
  const steps = useRef<(HTMLLIElement | null)[]>([]);
  const [step, setStep] = useState(-1);
  const support = useStageSupport();
  const near = useNearScreen(section, "60% 0px");
  const [drawn, setDrawn] = useState(false);
  const onDrawn = useCallback(() => setDrawn(true), []);
  // fetch the house while the visitor is still playing with the glass
  useEffect(() => {
    if (!support?.webgl) return;
    const later = setTimeout(() => void loadHouse(), 1800);
    return () => clearTimeout(later);
  }, [support]);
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
          Here’s what we do.
        </h2>
        <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted-foreground">
          Keep scrolling and watch this house get clean. We do homes and businesses, one-offs or
          regular. Have one job done or have the lot.
        </p>
      </div>

      <div className="lg:grid">
        <div
          className={cn(
            "sticky top-0 z-10 h-[50svh] bg-background lg:z-0 lg:col-start-1 lg:row-start-1 lg:h-svh",
            support && !support.webgl && "hidden lg:block",
          )}
        >
          {support?.webgl && wanted && (
            <div
              className={cn(
                "absolute inset-0 pt-16 transition-opacity duration-500 lg:pt-0",
                drawn ? "opacity-100" : "opacity-0",
              )}
            >
              <Suspense fallback={null}>
                <HouseScene
                  step={step}
                  still={support.still}
                  phone={support.phone}
                  running={near}
                  onDrawn={onDrawn}
                />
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
              className={cn(
                "flex min-h-[50svh] items-start pt-6 lg:min-h-[72svh] lg:items-center lg:pt-0",
                support && !support.webgl && "min-h-0 pb-8",
              )}
            >
              <div
                className={cn(
                  "w-full max-w-md rounded-3xl glass-day p-5 transition-opacity duration-500 md:p-8",
                  !support?.webgl || step === i ? "opacity-100" : "opacity-45",
                )}
              >
                <h3 className="font-display text-[2rem] leading-none font-bold tracking-[-0.03em] md:text-[2.6rem]">
                  {s.name}
                </h3>
                <p className="mt-3 text-[1.05rem] leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
                <p className="mt-4 border-t border-border pt-3 font-mono md:mt-6 md:pt-4 text-xs font-medium text-water-deep">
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
