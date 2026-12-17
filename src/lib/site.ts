// One place for the details the footer, contact page and info pages show, so
// they can never disagree with each other again.
export const SITE = {
  name: 'Book Your Seat',
  shortName: 'BookYourSeat',
  email: process.env.NEXT_PUBLIC_EMAIL || 'aayushx699@gmail.com',
  location: 'Itahari, Sunsari, Nepal',
  repoUrl: 'https://github.com/Aayush0966/book-your-seat',
  // Response time we can actually keep for a one-person project.
  replyTime: 'within two working days',
} as const;

/** Info pages linked from the footer. Every href here must have a real page. */
export const INFO_LINKS = [
  { href: '/about', label: 'About' },
  { href: '/faqs', label: 'FAQs' },
  { href: '/terms', label: 'Terms & Conditions' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/accessibility', label: 'Accessibility' },
] as const;
