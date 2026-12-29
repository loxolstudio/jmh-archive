import { createFileRoute } from "@tanstack/react-router";
import { BeforeAfter } from "@/components/site/BeforeAfter";
import { ActionBar, SiteHeader } from "@/components/site/Chrome";
import { Hero } from "@/components/site/Hero";
import { HouseTour } from "@/components/site/HouseTour";
import { Neighbours } from "@/components/site/Neighbours";
import { QuoteMap } from "@/components/site/QuoteMap";
import { Readout } from "@/components/site/Readout";
import { EMAIL, FACEBOOK } from "@/lib/quote";

const title = "JMH Crystal Clean | Window, gutter & solar cleaning, Walsall";
const description =
  "Window cleaners from Pelsall. We do windows, gutters, fascias, conservatories and solar panels across Walsall and Cannock. Message us for a free quote.";

const business = {
  "@context": "https://schema.org",
  "@type": "HomeAndConstructionBusiness",
  name: "JMH Crystal Clean",
  description,
  telephone: "+447527055540",
  email: EMAIL,
  sameAs: [FACEBOOK],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Pelsall, Walsall",
    addressRegion: "West Midlands",
    postalCode: "WS3",
    addressCountry: "GB",
  },
  areaServed: [
    "Pelsall",
    "Brownhills",
    "Aldridge",
    "Cannock",
    "Willenhall",
    "Cheslyn Hay",
    "Walsall",
  ],
};

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(business) }],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <HouseTour />
        <BeforeAfter />
        <Neighbours />
        <QuoteMap />
      </main>
      <ActionBar />
      <Readout />
    </>
  );
}
