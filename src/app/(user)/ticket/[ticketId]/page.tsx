import TicketPage from "@/components/Booking/TicketPage";
import { fetchShowDetailsByTicketId } from "@/services/showServices";
import Link from "next/link";
import { Metadata } from "next";

// Force dynamic rendering to prevent build-time database queries
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ ticketId: string }> }): Promise<Metadata> {
  const ticketId = (await params).ticketId;
  
  return {
    title: `Ticket Details - ${ticketId} | Book Your Seat`,
    description: "View your movie ticket details, seat information, and show timings. Present this ticket at the cinema for entry.",
    keywords: ["movie ticket", "ticket details", "cinema entry", "seat information"],
    authors: [{ name: "Book Your Seat" }],
    openGraph: {
      title: `Movie Ticket - Book Your Seat`,
      description: "View your movie ticket details and seat information.",
      url: `/ticket/${ticketId}`,
      siteName: "Book Your Seat",
      type: "website",
    },
    robots: {
      index: false, // Ticket details should not be indexed
      follow: false,
    },
  };
}

const page = async ({params}: {params: Promise<{ticketId: string}>}) => {
    const ticketId = (await params).ticketId;
    
    let ticketDetails = null;
    try {
        ticketDetails = await fetchShowDetailsByTicketId(ticketId);
    } catch (error) {
        console.error('Error fetching ticket details:', error);
    }
    
    if (!ticketDetails) {
        return (
            <main className="cinema-wrap flex min-h-[60vh] flex-col items-start justify-center gap-4 py-12">
                <h1 className="display-type text-6xl">Ticket not found</h1>
                <p className="text-muted">This ticket is unavailable for your account.</p>
                <Link href="/profile" className="cinema-button cinema-button-primary">My bookings</Link>
            </main>
        );
    }

    return <TicketPage ticketDetails={ticketDetails} />;
}

export default page;