import Hero from "@/components/Hero";
import Movies from "@/components/Movies";
import { ShowProvider } from "@/context/showContext";
import { fetchHomeMovies } from "@/services/showServices";
import DemoBanner from "@/components/DemoBanner";
import HowItWorks from "@/components/HowItWorks";
import SeatSpotlight from "@/components/SeatSpotlight";
import Testimonials from "@/components/Testimonials";
import { Star } from "lucide-react";
import { Metadata } from "next";
import { after } from "next/server";

// The catalog changes rarely (admin adds movies, TMDB tops it up, show
// windows lapse), so serve the rendered page from cache and revalidate in
// the background. This is what makes home load like the static pages
// instead of re-running dozens of database queries on every visit.
export const revalidate = 60;

// Keep the homepage focused on a small, evergreen set of movies.
const MAX_ACTIVE_DISPLAY = 8;
const MAX_UPCOMING_DISPLAY = 8;

export const metadata: Metadata = {
  title: "Book Your Seat - Premium Movie Ticket Booking",
  description: "Book movie tickets online with ease. Choose from the latest movies, select your preferred seats, and enjoy a seamless booking experience. Premium cinema halls with comfortable seating.",
  keywords: ["movie tickets", "cinema booking", "online booking", "movie theater", "film tickets", "seat selection", "entertainment"],
  authors: [{ name: "Book Your Seat" }],
  creator: "Book Your Seat",
  publisher: "Book Your Seat",
  openGraph: {
    title: "Book Your Seat - Premium Movie Ticket Booking",
    description: "Book movie tickets online with ease. Choose from the latest movies, select your preferred seats, and enjoy a seamless booking experience.",
    url: "/home",
    siteName: "Book Your Seat",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Book Your Seat - Movie Ticket Booking",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Book Your Seat - Premium Movie Ticket Booking",
    description: "Book movie tickets online with ease. Choose from the latest movies and select your preferred seats.",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default async function Home() {
  // Keep the catalog topped up from TMDB without blocking the render:
  // the freshness check runs after the response is sent.
  after(async () => {
    try {
      const { ensureCatalogFresh } = await import("@/services/tmdbService");
      await ensureCatalogFresh();
    } catch (error) {
      console.error("Catalog freshness check failed:", error);
    }
  });

  let activeShows: Awaited<ReturnType<typeof fetchHomeMovies>>["active"] = [];
  let upcomingShows: Awaited<ReturnType<typeof fetchHomeMovies>>["upcoming"] = [];

  try {
    const catalog = await fetchHomeMovies();
    // Keep the homepage focused on a small, evergreen set of movies.
    activeShows = (catalog.active || []).slice(0, MAX_ACTIVE_DISPLAY);
    upcomingShows = (catalog.upcoming || []).slice(0, MAX_UPCOMING_DISPLAY);
  } catch (error) {
    console.error('Error fetching movies:', error);
    // Continue with empty arrays - the UI will handle the empty state
  }

  // A few live numbers for the "how it works" strip.
  const now = Math.floor(Date.now() / 1000);
  const liveShows = activeShows.flatMap((m) => m?.shows ?? []).filter((s) => s.startDate <= now && s.endDate > now);
  const screens = new Set(liveShows.map((s) => s.screenId)).size;
  const active = activeShows.filter(Boolean) as NonNullable<(typeof activeShows)[number]>[];
  const upcoming = upcomingShows.filter(Boolean) as NonNullable<(typeof upcomingShows)[number]>[];

  return (
    <ShowProvider>
      <div className="min-h-screen bg-[#0c0708] text-white">
        <Hero activeShows={active} />

        <section className="relative z-10 -mt-2 pb-4 md:-mt-6">
          <DemoBanner />
        </section>

        <section className="relative py-14 md:py-20">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.12),transparent_65%)]" />
          <Movies activeShows={active} upcomingShows={upcoming} />
        </section>

        <SeatSpotlight film={active[0] ? { title: active[0].title, backdropUrl: active[0].backdropUrl } : null} />

        <section className="border-y border-white/5 bg-white/[0.02] py-14 md:py-16" aria-labelledby="how-title">
          <h2 id="how-title" className="sr-only">How booking works</h2>
          <HowItWorks moviesShowing={active.length} showsToday={liveShows.length} screens={screens} />
        </section>

        {/* Testimonials */}
        <section className="relative overflow-hidden px-4 py-20 md:px-8">
          <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-primary/10 blur-3xl"></div>
          <div className="container relative z-10 mx-auto">
            <div className="mb-2 flex items-center justify-center gap-2">
              <Star className="h-5 w-5 text-primary" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-primary">Audience reviews</h2>
            </div>
            <h3 className="mb-12 text-center text-3xl font-black tracking-tight md:text-4xl">What moviegoers say</h3>
            <Testimonials />
          </div>
        </section>
      </div>
    </ShowProvider>
  );
}
