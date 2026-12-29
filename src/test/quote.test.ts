import { describe, expect, it } from "vitest";
import { quoteLink, quoteMessage } from "@/lib/quote";

describe("WhatsApp quote", () => {
  it("lists every chosen job, the area, the property and how often", () => {
    expect(
      quoteMessage({
        jobs: ["Windows", "Gutters", "Solar panels"],
        area: "Pelsall",
        frequency: "regular",
        property: "home",
      }),
    ).toBe(
      "Hi, how much would it be for windows, gutters and solar panels please? It's a home in Pelsall. I'd like it done regularly.",
    );
  });

  it("opens a chat with JMH's number and survives an ampersand", () => {
    const url = new URL(
      quoteLink({
        jobs: ["Fascias & soffits"],
        area: "Cannock",
        frequency: "one-off",
        property: "business",
      }),
    );
    expect(url.origin + url.pathname).toBe("https://wa.me/447527055540");
    expect(url.searchParams.get("text")).toContain("fascias & soffits");
  });
});
