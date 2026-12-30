import { useCallback, useRef, useState } from "react";
import { Phone } from "lucide-react";
import { useScrollFrame } from "@/hooks/use-stage";
import { PHONE_DISPLAY, PHONE_HREF, WHATSAPP } from "@/lib/quote";
import { cn } from "@/lib/utils";
import { WhatsAppButton } from "./Marks";

const LINKS = [
  ["What we do", "#jobs"],
  ["Before & after", "#before-after"],
  ["Get a price", "#quote"],
] as const;

function useScrollVisibility() {
  const [visible, setVisible] = useState(true);
  const lastDirectionY = useRef(0);
  const read = useCallback(() => {
    const scrollY = window.scrollY;
    if (scrollY < 24) {
      setVisible(true);
      lastDirectionY.current = scrollY;
      return;
    }

    const delta = scrollY - lastDirectionY.current;
    if (Math.abs(delta) >= 6) {
      setVisible(delta < 0);
      lastDirectionY.current = scrollY;
    }
  }, []);
  useScrollFrame(read);
  return visible;
}

export function SiteHeader() {
  const [dark, setDark] = useState(true);
  const visible = useScrollVisibility();
  const read = useCallback(() => {
    const hero = document.getElementById("top");
    const box = hero?.getBoundingClientRect();
    // the hero is night for its first two thirds, then daylight
    setDark(box ? -box.top < (box.height - window.innerHeight) * 0.66 : false);
  }, []);
  useScrollFrame(read);

  return (
    <header
      aria-hidden={!visible}
      inert={!visible}
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 transition-transform duration-300 ease-out motion-reduce:transition-none md:px-6 md:pt-5",
        visible ? "translate-y-0" : "-translate-y-full",
      )}
    >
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
      </div>
    </header>
  );
}

export function ActionBar() {
  const visible = useScrollVisibility();
  return (
    <nav
      aria-label="Get in touch"
      aria-hidden={!visible}
      inert={!visible}
      className={cn(
        "fixed inset-x-3 bottom-[calc(0.75rem_+_env(safe-area-inset-bottom))] z-40 grid grid-cols-[auto_minmax(0,1fr)] gap-1.5 rounded-full border border-foreground/10 bg-background p-1.5 text-foreground shadow-lg transition-transform duration-300 ease-out motion-reduce:transition-none md:hidden",
        visible ? "translate-y-0" : "translate-y-full",
      )}
    >
      <a
        href={PHONE_HREF}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold"
      >
        <Phone aria-hidden className="size-[1.1rem]" />
        Call
      </a>
      <WhatsAppButton href={WHATSAPP} className="min-h-10 px-4 text-sm">
        Get a free quote
      </WhatsAppButton>
    </nav>
  );
}
