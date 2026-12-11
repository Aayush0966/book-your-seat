import Hero from "@/components/Hero";
import Movies from "@/components/Movies";
import { fetchHomeMovies } from "@/services/showServices";
import DemoBanner from "@/components/DemoBanner";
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
        url: "/icon.png",
        width: 512,
        height: 512,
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
    images: ["/icon.png"],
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

  const active = activeShows.filter(Boolean) as NonNullable<(typeof activeShows)[number]>[];
  const upcoming = upcomingShows.filter(Boolean) as NonNullable<(typeof upcomingShows)[number]>[];

  return (
    <main>
      <Hero activeShows={active} />
      <section className="border-t border-line bg-canvas py-12 sm:py-16">
        <Movies activeShows={active} upcomingShows={upcoming} />
      </section>
      <DemoBanner />
    </main>
  );
}
