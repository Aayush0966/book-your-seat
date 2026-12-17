'use client'
import React, { useState } from 'react';
import Link from 'next/link';
import { Star, Film, Clapperboard, Info } from 'lucide-react';
import { getScreenTypeDisplayName } from '@/lib/utils';
import { DEFAULT_PRICES, TIER_LABEL, TIER_ORDER, formatRs } from '@/lib/pricing';

const TicketPricingPageClient = () => {
  const pricing = [
    {
      screenId: 1,
      type: "STANDARD",
      hall: 1,
      prices: DEFAULT_PRICES.STANDARD,
      icon: Film,
      description: "Classic digital projection with crystal clear sound",
      features: [
        "2K Digital Projection",
        "Dolby Digital Sound",
        "Comfortable Seating",
        "Standard Concessions"
      ]
    },
    {
      screenId: 2,
      type: "THREED",
      hall: 2,
      prices: DEFAULT_PRICES.THREED,
      icon: Clapperboard,
      description: "Immersive 3D experience with depth-enhanced visuals",
      features: [
        "RealD 3D Technology",
        "Enhanced Brightness",
        "Premium 3D Glasses",
        "Surround Sound"
      ]
    },
    {
      screenId: 3,
      type: "IMAX",
      hall: 3,
      prices: DEFAULT_PRICES.IMAX,
      icon: Star,
      description: "Ultimate movie experience with massive screen and precision audio",
      features: [
        "IMAX Screen",
        "Dual 4K Projection",
        "IMAX Enhanced Sound",
        "Premium Seating"
      ]
    }
  ];

  // Same names and order as the seat map and checkout.
  const seatTiers = {
    platinum: {
      where: 'Middle rows',
      features: ['Best viewing angle', 'Centre of the hall', 'Highest view scores'],
    },
    gold: {
      where: 'Front rows',
      features: ['Closest to the screen', 'Big, immersive picture', 'Easy to get in and out'],
    },
    silver: {
      where: 'Back rows',
      features: ['Whole screen in view', 'Raised seating', 'Lowest price'],
    },
  } as const;

  const [selectedScreen, setSelectedScreen] = useState(pricing[0]);

  return (
    <div className="min-h-screen bg-[#0c0708] text-white">
      <section className="relative overflow-hidden px-4 pb-16 pt-28 md:px-8 md:pt-32">
        {/* Decorative elements, like home */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.12),transparent_65%)]" />
        <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-primary/10 blur-3xl"></div>

        <div className="container relative z-10 mx-auto max-w-7xl">
          <div className="mb-16 text-center">
            <div className="mb-2 flex items-center justify-center gap-2">
              <Star className="h-5 w-5 text-primary" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-primary">Select Your Experience</h2>
            </div>
            <h1 className="mb-6 text-4xl font-black tracking-tight md:text-5xl">
              Cinema Experience
            </h1>
            <p className="text-xl font-light text-white/60">
              Select your preferred viewing experience
            </p>
          </div>

          {/* Screen Type Selection */}
          <div className="mb-16 grid grid-cols-1 gap-8 md:grid-cols-3">
            {pricing.map((screen) => {
              const Icon = screen.icon;
              const selected = selectedScreen.screenId === screen.screenId;
              return (
                <button
                  key={screen.screenId}
                  onClick={() => setSelectedScreen(screen)}
                  aria-pressed={selected}
                  className={`rounded-2xl p-8 text-left transition-all duration-300 ring-1 ${
                    selected
                      ? 'bg-gradient-to-br from-primary to-dark-primary text-white shadow-lg shadow-primary/30 ring-primary/40'
                      : 'bg-white/5 text-white/80 ring-white/10 hover:bg-white/10'
                  }`}
                >
                  <Icon className={`mb-4 h-6 w-6 ${selected ? 'text-white' : 'text-primary'}`} />
                  <h3 className="mb-1 text-xl font-semibold">{getScreenTypeDisplayName(screen.type)}</h3>
                  <p className="mb-3 text-sm opacity-70">{`Hall ${screen.hall}`}</p>
                  <p className="mb-6 text-sm opacity-80">{screen.description}</p>
                  <ul className="space-y-3 text-sm">
                    {screen.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-3">
                        <div className={`h-1 w-1 rounded-full ${selected ? 'bg-white' : 'bg-primary'}`} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {TIER_ORDER.map((tier) => {
              const details = seatTiers[tier];
              return (
              <div
                key={tier}
                className="overflow-hidden rounded-2xl bg-white/5 shadow-lg ring-1 ring-white/10"
              >
                <div className="border-b border-white/10 p-6">
                  <h3 className="text-center text-xl font-semibold text-white">
                    {TIER_LABEL[tier]}
                  </h3>
                  <p className="mt-1 text-center text-sm text-white/50">{details.where}</p>
                  <div className="mt-4 text-center">
                    <div className="text-3xl font-semibold text-primary">
                      {formatRs(selectedScreen.prices[tier])}
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <ul className="space-y-3 text-white/70">
                    {details.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-3">
                        <div className="h-1 w-1 rounded-full bg-primary" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              );
            })}
          </div>

          {/* Additional Info */}
          <div className="mt-16 rounded-2xl bg-white/5 p-8 ring-1 ring-white/10">
            <div className="mb-6 flex items-center gap-3">
              <Info className="h-5 w-5 text-primary" />
              <h4 className="text-lg font-semibold text-white">Additional Information</h4>
            </div>
            <ul className="grid grid-cols-1 gap-4 text-white/70 md:grid-cols-2">
              <li>Prices are per seat and include all taxes. There is no booking fee.</li>
              <li>The price on the seat map is the price you pay at checkout.</li>
              <li>
                Have a coupon? Enter it at checkout. The demo code <b className="text-white">WELCOME10</b> takes 10% off.
              </li>
              <li>
                Questions? See the{' '}
                <Link href="/faqs" className="font-medium text-primary hover:underline">FAQs</Link>.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};

export default TicketPricingPageClient;
