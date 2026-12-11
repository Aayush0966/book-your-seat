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
            <main className="cinema-wrap flex min-h-[60vh] flex-col items-start justify-center gap-4 py-12">
                <h1 className="display-type text-6xl">Booking not found</h1>
                <p className="text-muted">This booking is unavailable for your account.</p>
                <Link href="/profile" className="cinema-button cinema-button-primary">My bookings</Link>
            </main>
        );
    }

    return <BookingPage bookingDetails={bookingDetails} />;
};

export default page;