import { useCallback, useState } from "react";
import { Phone } from "lucide-react";
import { useScrollFrame } from "@/hooks/use-stage";
import { PHONE_DISPLAY, PHONE_HREF, WHATSAPP } from "@/lib/quote";
import { cn } from "@/lib/utils";
import { WhatsAppButton } from "./Marks";

const LINKS = [
  ["The five jobs", "#jobs"],
  ["Before & after", "#before-after"],
  ["Where we clean", "#quote"],
] as const;

export function SiteHeader() {
  const [dark, setDark] = useState(true);
  const read = useCallback(() => {
    const hero = document.getElementById("top");
    const quote = document.getElementById("quote");
    const box = hero?.getBoundingClientRect();
    // the hero is night for its first two thirds, then daylight
    const overHero = box ? -box.top < (box.height - window.innerHeight) * 0.66 : false;
    setDark(overHero || (quote?.getBoundingClientRect().top ?? 1) < 40);
  }, []);
  useScrollFrame(read);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 md:px-6 md:pt-5">
      <div
        className={cn(
          "pointer-events-auto mx-auto flex h-14 max-w-[88rem] items-center justify-between rounded-full pr-2 pl-5 transition-colors duration-500",
          dark ? "glass-night text-on-night" : "glass-day text-foreground",
        )}
      >
        <a href="#top" className="font-display text-[1.05rem] font-extrabold tracking-tight">
          JMH <span className="font-bold opacity-80">Crystal Clean</span>
        </a>
        <nav
          aria-label="On this page"
          className="hidden items-center gap-8 text-sm font-medium lg:flex"
        >
          {LINKS.map(([label, href]) => (
            <a key={href} href={href} className="underline-offset-8 hover:underline">
              {label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-5 md:flex">
          <a href={PHONE_HREF} className="text-sm font-semibold underline-offset-8 hover:underline">
            {PHONE_DISPLAY}
          </a>
          <WhatsAppButton href={WHATSAPP} className="min-h-10 px-5 text-sm">
            Free quote
          </WhatsAppButton>
        </div>
        <span className="pr-4 font-mono text-xs font-medium md:hidden">WS3</span>
      </div>
    </header>
  );
}

export function ActionBar() {
  return (
    <nav
      aria-label="Get in touch"
      className="fixed inset-x-3 bottom-[calc(0.75rem_+_env(safe-area-inset-bottom))] z-40 grid grid-cols-[auto_minmax(0,1fr)] gap-2 rounded-full glass-night p-2 text-on-night md:hidden"
    >
      <a
        href={PHONE_HREF}
        className="inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-[0.95rem] font-semibold"
      >
        <Phone aria-hidden className="size-[1.1rem]" />
        Call
      </a>
      <WhatsAppButton href={WHATSAPP}>Free WhatsApp quote</WhatsAppButton>
    </nav>
  );
}
