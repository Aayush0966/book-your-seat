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
            <div className="min-h-screen bg-[#0c0708] text-white flex items-center justify-center px-4 pt-28 pb-16">
                <div className="w-full max-w-md rounded-2xl bg-white/5 p-8 text-center ring-1 ring-white/10">
                    <h2 className="text-2xl font-bold tracking-tight text-white">Ticket Not Found</h2>
                    <p className="mb-6 mt-2 text-white/60">
                        The ticket you&apos;re looking for doesn&apos;t exist or has been removed.
                    </p>
                    <Link
                        href="/"
                        className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition hover:bg-dark-primary"
                    >
                        Return to Home
                    </Link>
                </div>
            </div>
        );
    }

    return <TicketPage ticketDetails={ticketDetails} />;
}

export default page;