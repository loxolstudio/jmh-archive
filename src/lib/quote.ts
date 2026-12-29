export const PHONE_DISPLAY = "07527 055540";
export const PHONE_HREF = "tel:+447527055540";
export const WHATSAPP = "https://wa.me/447527055540";
export const EMAIL = "jmhcrystalclean@gmail.com";
export const FACEBOOK = "https://www.facebook.com/p/JMH-Crystal-Clean-61592833267403";

export const JOBS = [
  "Windows",
  "Gutters",
  "Fascias & soffits",
  "Conservatory",
  "Solar panels",
] as const;

export interface QuoteRequest {
  jobs: readonly string[];
  area: string;
  frequency: "one-off" | "regular";
  property: "home" | "business";
}

function joinList(items: readonly string[]) {
  if (items.length < 2) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1] ?? ""}`;
}

/** The message a visitor sends to JMH, in the order they'd say it. */
export function quoteMessage({ jobs, area, frequency, property }: QuoteRequest) {
  const work = jobs.length ? joinList(jobs.map((j) => j.toLowerCase())) : "some cleaning";
  const often = frequency === "regular" ? "I'd like it done regularly." : "Just a one-off.";
  return `Hi, how much would it be for ${work} please? It's a ${property} in ${area}. ${often}`;
}

export function quoteLink(request: QuoteRequest) {
  return `${WHATSAPP}?text=${encodeURIComponent(quoteMessage(request))}`;
}
