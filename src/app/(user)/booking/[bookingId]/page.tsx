import BookingPage from "@/components/Booking/BookingPage";
import { fetchBookingDetails } from "@/services/showServices";
import Link from "next/link";
import { Metadata } from "next";

// Force dynamic rendering to prevent build-time database queries
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ bookingId: string }> }): Promise<Metadata> {
  const bookingId = (await params).bookingId;
  
  return {
    title: `Booking Details - ${bookingId} | Book Your Seat`,
    description: "View your movie booking details, tickets, and confirmation information. Download your tickets and check booking status.",
    keywords: ["booking details", "movie tickets", "booking confirmation", "ticket download"],
    authors: [{ name: "Book Your Seat" }],
    openGraph: {
      title: `Booking Details - Book Your Seat`,
      description: "View your movie booking details and download your tickets.",
      url: `/booking/${bookingId}`,
      siteName: "Book Your Seat",
      type: "website",
    },
    robots: {
      index: false, // Booking details should not be indexed
      follow: false,
    },
  };
}

const page = async ({ params }: { params: Promise<{ bookingId: string }> }) => {
    const bookingId = (await params).bookingId
    
    let bookingDetails = null;
    try {
        bookingDetails = await fetchBookingDetails(bookingId);
    } catch (error) {
        console.error('Error fetching booking details:', error);
    }

    if (!bookingDetails) {
        return (
            <div className="grid min-h-screen place-items-center bg-[#0c0708] px-4 pb-16 pt-28 text-white">
                <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center">
                    <h1 className="text-2xl font-bold">Booking not found</h1>
                    <p className="mb-6 mt-2 text-white/60">
                        This booking doesn&apos;t exist, or it belongs to another account.
                    </p>
                    <Link
                        href="/profile"
                        className="inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold shadow-lg shadow-primary/30 transition hover:bg-dark-primary"
                    >
                        See my bookings
                    </Link>
                </div>
            </div>
        );
    }

    return <BookingPage bookingDetails={bookingDetails} />;
};

export default page;