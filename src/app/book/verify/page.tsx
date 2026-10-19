'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Reservation } from '@/lib/types';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Printer,
  ArrowRight,
  MapPin,
  Calendar,
  Lock,
  RefreshCw,
  MessageSquare,
} from 'lucide-react';
import confetti from 'canvas-confetti';

function VerifyPaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reference = searchParams.get('reference') || searchParams.get('trxref');
  const hotelSlug = searchParams.get('slug');

  const { createReservation } = useMarketplace();

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [verificationDetails, setVerificationDetails] = useState<{
    channel?: string;
    paidAt?: string;
    amount?: number;
    currency?: string;
  } | null>(null);

  useEffect(() => {
    if (!reference) {
      setLoading(false);
      setErrorMessage('No payment reference was supplied. Unable to verify payment.');
      return;
    }

    let isMounted = true;

    async function verify() {
      try {
        const response = await fetch(`/api/paystack/verify?reference=${encodeURIComponent(reference!)}`);
        const data = await response.json();

        if (!isMounted) return;

        if (response.ok && data.success) {
          setSuccess(true);
          setReservation(data.reservation);
          setVerificationDetails({
            channel: data.channel,
            paidAt: data.paidAt,
            amount: data.amount,
            currency: data.currency,
          });

          // Sync into local client marketplace context if present
          if (data.reservation) {
            try {
              createReservation(data.reservation);
            } catch {
              // Ignore if already in context
            }
          }

          // Trigger luxury celebration confetti
          try {
            confetti({
              particleCount: 120,
              spread: 80,
              origin: { y: 0.6 },
            });
          } catch {
            // Ignore confetti in SSR or if unavailable
          }
        } else {
          setSuccess(false);
          setErrorMessage(
            data.message || data.error || 'The payment was not confirmed by Paystack.'
          );
        }
      } catch (err: any) {
        if (!isMounted) return;
        setSuccess(false);
        setErrorMessage(err.message || 'Network error while verifying transaction with Paystack.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    verify();

    return () => {
      isMounted = false;
    };
  }, [reference, createReservation]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 w-full flex items-center justify-center">
        {/* 1. VERIFYING STATE */}
        {loading && (
          <div className="bg-white rounded-3xl p-8 sm:p-14 border border-[#E8E2D8] shadow-md text-center max-w-lg w-full space-y-5 animate-in fade-in duration-300">
            <div className="w-16 h-16 rounded-full bg-amber-50 text-[#C5A880] flex items-center justify-center mx-auto ring-8 ring-amber-50/50">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#AF8F64]">
                Paystack Live Gateway
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413] mt-1">
                Verifying Transaction
              </h2>
              <p className="text-xs text-[#575650] mt-2 leading-relaxed">
                We are validating your payment reference <span className="font-mono font-semibold text-black">{reference}</span> with Paystack’s official settlement network. Please do not close this window.
              </p>
            </div>
            <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-[#85837B]">
              <Lock className="w-3.5 h-3.5 text-emerald-600" />
              <span>256-Bit SSL Encrypted Verification</span>
            </div>
          </div>
        )}

        {/* 2. SUCCESS STATE */}
        {!loading && success && reservation && (
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E2D8] shadow-md space-y-8 max-w-3xl w-full animate-in fade-in zoom-in-95 duration-300">
            <div className="text-center max-w-xl mx-auto">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4 ring-8 ring-emerald-50">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <span className="text-xs uppercase tracking-widest text-emerald-700 font-bold">
                Payment Verified · Reservation Confirmed
              </span>
              <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#141413] mt-1">
                Your Sanctuary Is Reserved
              </h1>
              <p className="text-xs text-[#575650] mt-2 leading-relaxed">
                Your transaction has been confirmed by Paystack. An official stay voucher has been generated and sent to <span className="font-semibold text-black">{reservation.guestEmail}</span>.
              </p>
            </div>

            {/* OFFICIAL STAY VOUCHER */}
            <div className="border border-[#D5CCC0] rounded-3xl overflow-hidden bg-[#FAF8F5] shadow-xs">
              <div className="bg-[#141413] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-[#C5A880] font-bold">
                    Official Stay Voucher
                  </span>
                  <h3 className="font-editorial text-2xl font-bold">{reservation.hotelName}</h3>
                  <p className="text-xs text-stone-300 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#C5A880]" />
                    {reservation.hotelCity}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[10px] uppercase tracking-widest text-stone-400 block">
                    Booking Reference
                  </span>
                  <span className="font-mono text-xl sm:text-2xl font-bold text-[#C5A880]">
                    {reservation.id}
                  </span>
                  <span className="text-[10px] text-stone-400 block mt-0.5 font-mono">
                    Paystack Ref: {reference}
                  </span>
                </div>
              </div>

              <div className="p-6 sm:p-8 grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs border-b border-[#E8E2D8]">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#85837B] block">Primary Guest</span>
                  <span className="font-bold text-[#141413] mt-1 block text-sm">{reservation.guestName}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#85837B] block">Suite Category</span>
                  <span className="font-bold text-[#141413] mt-1 block text-sm">{reservation.roomTypeName}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#85837B] block">Itinerary Dates</span>
                  <span className="font-bold text-[#141413] mt-1 block text-sm">
                    {reservation.checkInDate} → {reservation.checkOutDate}
                  </span>
                  <span className="text-[10px] text-stone-500 font-medium">({reservation.nightsCount} Nights)</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#85837B] block">Total Settled</span>
                  <span className="font-bold text-emerald-700 text-base mt-1 block">
                    {reservation.currency === 'NGN' ? '₦' : '$'}
                    {reservation.totalAmount.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-medium uppercase">
                    Paid via Paystack
                  </span>
                </div>
              </div>

              <div className="p-6 bg-white flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="font-semibold text-[#141413]">Front Desk Check-in Note:</div>
                  <p className="text-stone-500 text-[11px] max-w-md">
                    Please present this official booking reference upon arrival. Valid identification matching the primary guest name is required.
                  </p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 sm:flex-none px-4 py-2.5 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Pass</span>
                  </button>
                  <Link
                    href="/guest?tab=upcoming"
                    className="flex-1 sm:flex-none px-6 py-2.5 rounded-full bg-[#141413] text-white hover:bg-[#2A2925] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <span>View in Stays</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#C5A880]" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. FAILED / CANCELLED STATE */}
        {!loading && (!success || !reservation) && (
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#E8E2D8] shadow-md text-center max-w-lg w-full space-y-6 animate-in fade-in zoom-in-95 duration-300">
            <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto ring-8 ring-rose-50">
              <XCircle className="w-9 h-9" />
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-rose-700">
                Payment Not Completed
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413] mt-1">
                Transaction Incomplete
              </h2>
              <p className="text-xs text-[#575650] mt-2 leading-relaxed">
                {errorMessage || 'The payment transaction was cancelled, abandoned, or could not be verified by Paystack.'}
              </p>
              <p className="text-[11px] text-stone-400 mt-2">
                No charges were confirmed on your payment card. Your suite reservation has not been finalized.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              {hotelSlug ? (
                <Link
                  href={`/book/${hotelSlug}`}
                  className="flex-1 py-3 px-4 rounded-full bg-[#141413] hover:bg-[#2A2925] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#C5A880]" />
                  <span>Try Again</span>
                </Link>
              ) : (
                <Link
                  href="/search"
                  className="flex-1 py-3 px-4 rounded-full bg-[#141413] hover:bg-[#2A2925] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Explore Sanctuaries</span>
                </Link>
              )}

              <a
                href="https://wa.me/2349160800963?text=Hello%20HotelStay%2C%20I%20need%20assistance%20with%20my%20booking%20payment."
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3 px-4 rounded-full border border-stone-300 hover:border-stone-400 text-stone-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
                <span>WhatsApp Concierge</span>
              </a>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function VerifyPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-xs text-stone-400">
          Loading payment verification...
        </div>
      }
    >
      <VerifyPaymentContent />
    </Suspense>
  );
}
