'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Building2,
  Compass,
  Phone,
  MessageSquare,
  Globe,
  Lock,
} from 'lucide-react';
import { SOCIAL_ACCOUNTS } from '@/lib/socialConfig';

// Official SVG Icons for Platforms
function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function YouTubeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function FacebookIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function TikTokIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1.01-.02 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 2.89 3.5 2.77 1.81-.02 3.32-1.42 3.48-3.23.09-2.02.04-4.04.04-6.06V.02z" />
    </svg>
  );
}

function ThreadsIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12.186 24C5.467 24 0 18.533 0 11.814 0 5.094 5.467 0 12.186 0c6.643 0 11.968 5.244 12.174 11.886h-2.736c-.201-5.116-4.394-9.15-9.438-9.15-5.21 0-9.45 4.24-9.45 9.45 0 5.21 4.24 9.45 9.45 9.45 4.484 0 8.28-3.13 9.227-7.397H12.186v-2.736h11.777C23.953 12.137 24 12.748 24 13.364 24 19.344 18.804 24 12.186 24z" />
    </svg>
  );
}

function XIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function renderSocialIcon(id: string) {
  switch (id) {
    case 'instagram':
      return <InstagramIcon className="w-4 h-4" />;
    case 'youtube':
      return <YouTubeIcon className="w-4 h-4" />;
    case 'facebook':
      return <FacebookIcon className="w-4 h-4" />;
    case 'tiktok':
      return <TikTokIcon className="w-4 h-4" />;
    case 'threads':
      return <ThreadsIcon className="w-4 h-4" />;
    case 'x':
      return <XIcon className="w-4 h-4" />;
    default:
      return <Globe className="w-4 h-4" />;
  }
}

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#0B0D12] text-[#FAF8F5] pt-16 pb-12 border-t border-stone-800 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* TOP BRAND & NEWSLETTER BAR */}
        <div className="pb-14 border-b border-stone-800 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="relative w-8 h-8 rounded-full overflow-hidden border border-[#C5A880]/40 shrink-0">
                <Image
                  src="/images/hotelstay-logo.jpeg"
                  alt="HotelStay Logo"
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              </div>
              <span className="font-editorial text-2xl font-bold tracking-[0.16em] text-white">
                HOTELSTAY
              </span>
            </div>
            <span className="text-xs uppercase tracking-widest text-[#C5A880] font-semibold flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              Exceptional Luxury Stays & Travel Experiences
            </span>
            <p className="text-xs text-stone-400 max-w-xl leading-relaxed">
              HotelStay is an international travel platform for discovering and booking verified boutique hotels, private cliffside villas, heritage estates, chauffeur fleets, and bespoke destination tours worldwide.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-stone-900/60 border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-300 block">
                Direct Concierge & Reservations
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-xs">
                {/* Telephone Clickable Link */}
                <a
                  href="tel:+2349160800963"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-stone-800/80 hover:bg-stone-700 text-stone-200 hover:text-white transition-colors border border-stone-700/80"
                  aria-label="Call HotelStay Concierge at 09160800963"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C5A880]" />
                  <span>Call: <strong>09160800963</strong></span>
                </a>

                {/* WhatsApp Clickable Link */}
                <a
                  href="https://wa.me/2349160800963?text=Hello%20HotelStay%2C%20I%20would%20like%20to%20inquire%20about%20booking%20a%20hotel%20stay."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#25D366] transition-colors border border-[#25D366]/30 font-semibold"
                  aria-label="Chat with HotelStay Concierge on WhatsApp at 09160800963"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
                  <span>WhatsApp: <strong>09160800963</strong></span>
                </a>
              </div>
              <p className="text-[11px] text-stone-500">
                24/7 Priority Travel Desk for reservations, suite customization, and chauffeur dispatch. Platform commission: 15%.
              </p>
            </div>
          </div>
        </div>

        {/* LINKS GRID */}
        <div className="py-14 grid grid-cols-2 md:grid-cols-4 gap-10 text-xs sm:text-sm">
          {/* Col 1: Explore & Destinations */}
          <div>
            <h4 className="text-xs uppercase tracking-widest font-semibold text-stone-400 mb-4 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#C5A880]" />
              Destinations
            </h4>
            <ul className="space-y-2.5 text-stone-300">
              <li><Link href="/destinations" className="text-[#C5A880] font-semibold hover:underline">All Terroirs & Cities →</Link></li>
              <li><Link href="/destinations/lagos" className="hover:text-white transition-colors">Lagos, Nigeria</Link></li>
              <li><Link href="/destinations/abuja" className="hover:text-white transition-colors">Abuja, Nigeria</Link></li>
              <li><Link href="/destinations/dubai" className="hover:text-white transition-colors">Dubai, UAE</Link></li>
              <li><Link href="/destinations/santorini" className="hover:text-white transition-colors">Santorini, Greece</Link></li>
              <li><Link href="/destinations/paris" className="hover:text-white transition-colors">Paris & Riviera, France</Link></li>
            </ul>
          </div>

          {/* Col 2: Hotels & Travel Services */}
          <div>
            <h4 className="text-xs uppercase tracking-widest font-semibold text-stone-400 mb-4 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C5A880]" />
              Hotels & Travel Services
            </h4>
            <ul className="space-y-2.5 text-stone-300">
              <li><Link href="/search" className="hover:text-white transition-colors">Explore Hotels & Resorts</Link></li>
              <li><Link href="/services/dmc" className="hover:text-white transition-colors">Tours & Vacation Packages</Link></li>
              <li><Link href="/services/cars" className="hover:text-white transition-colors">Car Hire & Chauffeur Fleets</Link></li>
              <li><Link href="/services/flights" className="hover:text-white transition-colors">Flights & Private Charters</Link></li>
              <li><Link href="/services/dmc?cat=honeymoon" className="hover:text-white transition-colors">Honeymoon Escapes</Link></li>
              <li><Link href="/services/dmc?cat=events" className="hover:text-white transition-colors">Bespoke Event Hosting</Link></li>
            </ul>
          </div>

          {/* Col 3: Partners & Guest Portal */}
          <div>
            <h4 className="text-xs uppercase tracking-widest font-semibold text-stone-400 mb-4 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#C5A880]" />
              Hospitality Portals
            </h4>
            <ul className="space-y-2.5 text-stone-300">
              <li><Link href="/partner/onboard" className="text-[#C5A880] font-semibold hover:underline">List Your Property (15% Commission)</Link></li>
              <li><Link href="/partner" className="hover:text-white transition-colors">Partner Ecosystem (15% Rate)</Link></li>
              <li><Link href="/guest?tab=upcoming" className="hover:text-white transition-colors">Guest Account & Stays</Link></li>
              <li><Link href="/guest?tab=support" className="hover:text-white transition-colors">Help Center & FAQs</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
            </ul>
          </div>

          {/* Col 4: Social Accounts & Security */}
          <div>
            <h4 className="text-xs uppercase tracking-widest font-semibold text-stone-400 mb-4">
              Social Community
            </h4>
            <p className="text-xs text-stone-400 mb-4 leading-relaxed">
              Join our global community across verified media channels:
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {SOCIAL_ACCOUNTS.map((account) => (
                <a
                  key={account.id}
                  href={account.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 p-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-300 hover:text-white transition-colors border border-stone-800"
                  aria-label={account.ariaLabel}
                  title={`${account.name} — ${account.handle}`}
                >
                  <span className="text-[#C5A880] shrink-0">
                    {renderSocialIcon(account.id)}
                  </span>
                  <div className="truncate">
                    <span className="font-semibold block text-[11px] leading-tight truncate">{account.name}</span>
                    <span className="text-[9px] text-stone-500 font-mono truncate block leading-tight">@{account.handle}</span>
                  </div>
                </a>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-stone-800 flex items-center gap-2 text-[11px] text-stone-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Verified Direct Settlement & Paystack SSL Gateway</span>
            </div>
          </div>
        </div>

        {/* BOTTOM COPYRIGHT & LEGAL BAR */}
        <div className="pt-8 border-t border-stone-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-4">
          <div className="flex flex-wrap items-center gap-2.5 text-center sm:text-left">
            <div className="relative w-5 h-5 rounded-full overflow-hidden shrink-0">
              <Image
                src="/images/hotelstay-logo.jpeg"
                alt="HotelStay Logo"
                fill
                sizes="20px"
                className="object-cover"
              />
            </div>
            <span className="font-editorial font-bold text-stone-300">HOTELSTAY</span>
            <span>© {currentYear} HotelStay Platform. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-5 text-xs">
            <Link href="/privacy" className="hover:text-stone-300 transition-colors">
              Privacy Policy
            </Link>
            <span className="text-stone-700">•</span>
            <Link href="/terms" className="hover:text-stone-300 transition-colors">
              Terms of Service
            </Link>
            <span className="text-stone-700">•</span>
            <Link href="/guest?tab=support" className="hover:text-stone-300 transition-colors">
              Help Center & FAQs
            </Link>
          </div>
        </div>

      </div>
    </footer>
  );
}
