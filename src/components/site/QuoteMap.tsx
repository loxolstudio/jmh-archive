import { useState } from "react";
import {
  EMAIL,
  FACEBOOK,
  JOBS,
  PHONE_DISPLAY,
  PHONE_HREF,
  quoteLink,
  quoteMessage,
  type QuoteRequest,
} from "@/lib/quote";
import { cn } from "@/lib/utils";
import { WhatsAppButton } from "./Marks";

/* Where each town really sits, as a share of the map from the top left. */
const TOWNS = [
  { name: "Cannock", code: "WS11", x: 30, y: 9, size: 46 },
  { name: "Cheslyn Hay", code: "WS6", x: 20, y: 30, size: 34 },
  { name: "Brownhills", code: "WS8", x: 82, y: 30, size: 38 },
  { name: "Pelsall", code: "WS3", x: 58, y: 54, size: 66 },
  { name: "Aldridge", code: "WS9", x: 85, y: 70, size: 40 },
  { name: "Walsall", code: "WS1", x: 51, y: 84, size: 54 },
  { name: "Willenhall", code: "WV13", x: 15, y: 85, size: 40 },
] as const;
const BASE = TOWNS[3];

const chip =
  "min-h-11 rounded-full border px-4 text-[0.95rem] font-medium transition-colors duration-200";
const chipOn = "border-foreground bg-sun text-foreground";
const chipOff = "border-foreground/25 bg-card text-foreground hover:border-foreground";

function Pair<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid grid-cols-2 rounded-full border border-foreground/25 p-1"
    >
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            "min-h-11 rounded-full px-2 text-[0.95rem] font-medium transition-colors duration-200",
            value === key
              ? "bg-sun text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function QuoteMap() {
  const [request, setRequest] = useState<QuoteRequest>({
    jobs: ["Windows"],
    area: "Pelsall",
    frequency: "one-off",
    property: "home",
  });
  const set = (change: Partial<QuoteRequest>) => setRequest((r) => ({ ...r, ...change }));
  const toggle = (job: string) =>
    set({
      jobs: request.jobs.includes(job)
        ? request.jobs.filter((j) => j !== job)
        : JOBS.filter((j) => j === job || request.jobs.includes(j)),
    });

  return (
    <section id="quote" className="bg-sun text-foreground">
      <div className="mx-auto max-w-[88rem] px-5 pt-20 md:px-12 md:pt-32">
        <h2 className="rise max-w-[14ch] font-display text-[2.5rem] leading-none font-extrabold tracking-[-0.035em] text-balance md:text-7xl">
          Want a price? Just ask.
        </h2>
        <p className="mt-5 max-w-[40ch] text-lg leading-relaxed">
          Tap where you live, then what needs doing. We’ll write the message, you just press send.
        </p>

        <div className="mt-10 grid gap-10 lg:mt-16 lg:grid-cols-2 lg:gap-16">
          <div>
            <div
              className="relative aspect-[10/11] w-full"
              role="group"
              aria-label="Choose your area"
            >
              <svg
                aria-hidden
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 size-full text-foreground/30"
              >
                {TOWNS.map((t) => (
                  <line
                    key={t.name}
                    x1={BASE.x}
                    y1={BASE.y}
                    x2={t.x}
                    y2={t.y}
                    stroke="currentColor"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </svg>
              {TOWNS.map((t) => {
                const on = request.area === t.name;
                return (
                  <button
                    key={t.name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set({ area: t.name })}
                    className="group absolute flex w-24 flex-col items-center"
                    style={{
                      left: `${t.x}%`,
                      top: `${t.y}%`,
                      transform: `translate(-50%, -${t.size / 2}px)`,
                    }}
                  >
                    <span
                      className={cn(
                        "bead-day block transition-transform duration-500 group-hover:scale-110",
                        on && "scale-110 ring-3 ring-foreground ring-offset-4 ring-offset-sun",
                      )}
                      style={{ width: t.size, height: t.size * 1.06 }}
                    />
                    <span className="mt-2.5 text-[0.95rem] leading-tight font-semibold">
                      {t.name}
                    </span>
                    <span
                      className={cn(
                        "font-mono text-xs font-medium",
                        on && "underline underline-offset-4",
                      )}
                    >
                      {t.code}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              aria-pressed={request.area === "the Walsall area"}
              onClick={() => set({ area: "the Walsall area" })}
              className={cn(chip, "mt-6", request.area === "the Walsall area" ? chipOn : chipOff)}
            >
              Somewhere else nearby
            </button>
          </div>

          <div className="self-center rounded-[2rem] border border-foreground/10 bg-card p-5 md:p-9">
            <p className="font-semibold">What needs doing?</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {JOBS.map((job) => {
                const on = request.jobs.includes(job);
                return (
                  <button
                    key={job}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(job)}
                    className={cn(chip, on ? chipOn : chipOff)}
                  >
                    {job}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Pair
                label="Type of property"
                value={request.property}
                options={[
                  ["home", "Home"],
                  ["business", "Business"],
                ]}
                onChange={(property) => set({ property })}
              />
              <Pair
                label="How often"
                value={request.frequency}
                options={[
                  ["one-off", "One-off"],
                  ["regular", "Regular"],
                ]}
                onChange={(frequency) => set({ frequency })}
              />
            </div>
            <p
              aria-live="polite"
              data-testid="quote-message"
              className="mt-7 min-h-[7.5rem] rounded-2xl rounded-br-sm bg-muted p-5 leading-relaxed"
            >
              {quoteMessage(request)}
            </p>
            <WhatsAppButton href={quoteLink(request)} className="mt-4 min-h-14 w-full text-base">
              Send it on WhatsApp
            </WhatsAppButton>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              It’s free to ask, and you don’t have to go ahead.
            </p>
          </div>
        </div>
      </div>

      <footer className="mx-auto mt-20 max-w-[88rem] px-5 pb-32 md:mt-32 md:px-12 md:pb-12">
        <div className="grid gap-8 border-t border-foreground/25 pt-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <a
            href={PHONE_HREF}
            className="font-display text-[7.4vw] leading-none font-extrabold tracking-[-0.04em] whitespace-nowrap transition-opacity hover:opacity-70 sm:text-6xl lg:text-[clamp(3.75rem,5.6vw,6rem)]"
          >
            {PHONE_DISPLAY}
          </a>
          <address className="flex flex-col not-italic md:items-end">
            <a
              href={`mailto:${EMAIL}`}
              className="inline-flex min-h-11 items-center hover:underline"
            >
              {EMAIL}
            </a>
            <a
              href={FACEBOOK}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center hover:underline"
            >
              Facebook
            </a>
            <span className="mt-2 text-sm">
              JMH Crystal Clean, Pelsall, Walsall{" "}
              <span className="font-mono text-xs font-medium">WS3</span>
            </span>
          </address>
        </div>
      </footer>
    </section>
  );
}
