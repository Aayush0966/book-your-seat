import { Price, Pricing } from "@/types/movie"
import { clsx, type ClassValue } from "clsx"
import { signOut } from "next-auth/react"
import { twMerge } from "tailwind-merge"
import { CINEMA_TZ } from "./cinemaTime"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const genOTP = async () => {
  const numbers = '123456789'
  let otp = '';
  for (let i =0; i <= 5; i++) {
      otp += numbers.charAt(Math.floor(Math.random() * numbers.length))
  }
  return parseInt(otp);
}



// Nepal time, wherever the page is rendered or viewed.
export const formatTime = (timestamp: number) => {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: CINEMA_TZ,
    hour: 'numeric',
    minute: 'numeric',
    hour12: true
  }).format(new Date(timestamp * 1000));
};

export const formatDate = (timestamp: number) => {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: CINEMA_TZ,
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(new Date(timestamp * 1000));
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-NP', {
      style: 'currency',
      currency: 'NPR'
  }).format(amount);
};

const getPrice = (category: string, showPrices:Pricing) => {
  switch (category) {
    case 'silver':
      return showPrices?.silver;
    case 'gold':
      return showPrices?.gold;
    case 'platinum':
      return showPrices?.platinum;
    default:
      return 150;
  }
};

export const getTotalPrice = (selectedSeats: string[], showPrices: Pricing) => {
  const prices = selectedSeats.map((seat) => getPrice(seat.split('/')[0], showPrices));
  return prices.reduce((total, price) => total! + (price || 0), 0);
};

export const generateTicketId = () => {
  return "T" + Math.random().toString(16).slice(2)
}

export const generateBookingId = () => {
  return "B" + Math.random().toString(16).slice(2)
}

export const generateCouponId = () => {
  return "C" + Math.random().toString(16).slice(2)
}

export const isBookingExpired = (bookingDate: number, bookingStatus: string): boolean => {
  if (bookingStatus !== 'PENDING') return false;
  const thirtyMinutesAgo = Math.floor((Date.now() - 30 * 60 * 1000) / 1000);
  return bookingDate < thirtyMinutesAgo;
}

export const SCREEN_TYPES = [
  { screenId: 1, type: "STANDARD", displayName: "Standard" },
  { screenId: 2, type: "THREED", displayName: "3D" },
  { screenId: 3, type: "IMAX", displayName: "IMAX" }
];

export const getScreenTypeDisplayName = (type: string): string => {
  const screenType = SCREEN_TYPES.find(st => st.type === type);
  return screenType?.displayName || type;
};