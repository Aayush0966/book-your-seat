import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  compiler: {
    removeConsole: process.env.APP_ENV === 'production',
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  output: 'standalone',
  compress: true,
  images: {
    remotePatterns: [
      {
        hostname: 'img.icons8.com',
        protocol: 'https'
      },
      {
        hostname: 'inicinemas.com',
        protocol: 'https'
      },
      {
        hostname: 'image.tmdb.org',
        protocol: 'https'
      },
      {
        hostname: 'd346azgjfhsciq.cloudfront.net',
        protocol: 'https'
      },
      {
        hostname: 'ia.media-imdb.com',
        protocol: 'https'
      }
    ],
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    unoptimized: process.env.NODE_ENV === 'production',
  },
  // Old footer slugs, in case anyone bookmarked or indexed them.
  async redirects() {
    return [
      { source: '/about-us', destination: '/about', permanent: true },
      { source: '/terms---conditions', destination: '/terms', permanent: true },
      { source: '/terms-and-conditions', destination: '/terms', permanent: true },
      { source: '/privacy-policy', destination: '/privacy', permanent: true },
      { source: '/cookies', destination: '/privacy#cookies', permanent: true },
      { source: '/sitemap', destination: '/sitemap.xml', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
          {
            key: 'Service-Worker-Allowed',
            value: '/',
          },
        ],
      },
      {
        source: '/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // API responses are per-user (bookings, coupons, sessions): never let a
        // browser or CDN reuse one for someone else.
        source: '/api/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-store',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
