import { ArrowUpRight } from "lucide-react";
import { FACEBOOK } from "@/lib/quote";

export function Neighbours() {
  return (
    <section className="overflow-hidden bg-background">
      <figure className="mx-auto max-w-[88rem] px-5 py-14 md:px-12 md:py-28">
        <blockquote className="rise font-display text-[1.85rem] leading-[1.12] font-bold tracking-[-0.03em] text-balance md:text-[3.6rem] md:leading-[1.06]">
          “I received a good service, punctual, kind, good price and don’t hesitate to call for
          another service.”
        </blockquote>
        <figcaption className="mt-8 flex items-center gap-4 text-muted-foreground">
          <span aria-hidden className="h-px w-14 bg-water" />
          <span>
            <span className="font-semibold text-foreground">Rachel</span>, one of our customers
          </span>
        </figcaption>
      </figure>

      <div className="mx-auto max-w-[88rem] px-5 pb-20 md:px-12 md:pb-32">
        <div className="grid gap-8 border-t border-foreground/15 pt-10 md:grid-cols-12 md:pt-14">
          <h2 className="rise font-display text-[2.35rem] leading-[0.98] font-extrabold tracking-[-0.04em] md:col-span-7 md:text-[5rem]">
            Know someone who’d love a free clean?
          </h2>
          <div className="md:col-span-4 md:col-start-9 md:self-end">
            <p className="text-lg leading-relaxed text-muted-foreground">
              We do free cleans for elderly neighbours and local heroes. We call it{" "}
              <strong className="font-semibold text-foreground">JMH Gives Back</strong>. If you’ve
              just thought of somebody, tell us about them.
            </p>
            <a
              href={FACEBOOK}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex min-h-11 items-center gap-2 border-b-2 border-water font-semibold"
            >
              Message us on Facebook
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
