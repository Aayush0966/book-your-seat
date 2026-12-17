import type { MetadataRoute } from 'next';

const BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://bookyourseat.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/home', '/ticket-rate', '/contact', '/about', '/faqs', '/terms', '/privacy', '/accessibility'].map((path) => ({
    url: `${BASE}${path}`,
    changeFrequency: path === '/home' ? 'daily' : 'monthly',
    priority: path === '/home' ? 1 : 0.5,
  }));
}
