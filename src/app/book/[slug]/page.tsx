'use client';

import React, { useState, use, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';
import { useMarketplace } from '@/context/MarketplaceContext';
import { useAuth } from '@/context/AuthContext';
import { RoomType } from '@/lib/types';
import { isHotelApproved } from '@/lib/constants';
import {
  Check,
  ShieldCheck,
  Lock,
  ArrowRight,
  Sparkles,
  CreditCard,
  User,
  Coffee,
  CheckCircle2,
  Calendar,
  MapPin,
  Clock,
  Printer,
  FileCheck,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';

function BookingFlowContent({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hotels, createReservation } = useMarketplace();
  const { currentUser, currentPersona, isAuthenticated, openAuthModal } = useAuth();

  const hotel = hotels.find((h) => h.slug === resolvedParams.slug) || null;
  const initialRoomId = searchParams.get('roomId') || hotel?.roomTypes?.[0]?.id;
  const initialRoom = hotel?.roomTypes?.find((r) => r.id === initialRoomId) || hotel?.roomTypes?.[0] || null;

  // Booking Flow Steps: 1 -> 2 -> 3 -> 4 -> 5
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Form State
  const [selectedRoom, setSelectedRoom] = useState<RoomType | null>(initialRoom);
  const [checkInDate, setCheckInDate] = useState(searchParams.get('checkIn') || '2026-09-24');
  const [checkOutDate, setCheckOutDate] = useState(searchParams.get('checkOut') || '2026-09-28');
  const [adults, setAdults] = useState(Number(searchParams.get('guests')) || 2);

  // Guest Information
  const [firstName, setFirstName] = useState(currentUser?.name.split(' ')[0] || '');
  const [lastName, setLastName] = useState(currentUser?.name.split(' ')[1] || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '+1 (555) 019-2834');
  const [specialRequests, setSpecialRequests] = useState('High floor preferred. Chilled sparkling water upon check-in.');
  const [estimatedArrival, setEstimatedArrival] = useState('15:00 - 17:00');

  // Extras
  const EXTRAS_OPTIONS = [
    { id: 'transfer', name: 'Private Limousine Chauffeur Airport Transfer', price: 180, description: 'Mercedes S-Class meet-and-greet directly at the jet bridge.' },
    { id: 'spa', name: 'Couples Holistic Thermal Spa Massage (90 mins)', price: 250, description: 'Organic herbal essential oils & heated mineral stones.' },
    { id: 'late_checkout', name: 'Guaranteed Late Checkout Privilege (3:00 PM)', price: 60, description: 'Relax without rushing on your departure day.' },
    { id: 'champagne', name: 'Chilled Vintage Champagne & Artisan Strawberries', price: 120, description: 'Arranged inside your suite prior to arrival.' },
  ];
  const [selectedExtras, setSelectedExtras] = useState<string[]>(['transfer']);

  // Payment & Paystack State
  const [isInitializingPayment, setIsInitializingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Completed Booking Details (used if confirmation is rendered directly)
  const [confirmedBookingId, setConfirmedBookingId] = useState<string>('');

  // Calculations: Calculate real nights dynamically
  const calcNights = () => {
    try {
      const inTime = new Date(checkInDate).getTime();
      const outTime = new Date(checkOutDate).getTime();
      const diffDays = Math.ceil((outTime - inTime) / (1000 * 60 * 60 * 24));
      return Math.max(1, isNaN(diffDays) ? 1 : diffDays);
    } catch {
      return 1;
    }
  };

  const nights = calcNights();

  // PMS dynamic pricing: Check for active seasonal rates on stay dates
  const applicableNightlyRate = (() => {
    if (!selectedRoom) return 0;
    const allSeasonalRates = [
      ...(selectedRoom.seasonalRates || []),
      ...(hotel?.seasonalRates || []),
    ];
    for (const season of allSeasonalRates) {
      if (checkInDate >= season.startDate && checkInDate <= season.endDate) {
        return season.pricePerNight;
      }
    }
    return selectedRoom.basePricePerNight;
  })();

  // PMS availability: Check if room or hotel is blocked for maintenance
  const isRoomBlocked = (() => {
    if (!selectedRoom || !hotel) return false;
    const allBlocked = [
      ...(selectedRoom.blockedDates || []),
      ...(hotel.blockedDates || []),
    ];
    return allBlocked.some(
      (b) => !(checkOutDate <= b.startDate || checkInDate >= b.endDate)
    );
  })();

  const roomSubtotal = applicableNightlyRate * nights;
  const extrasTotal = selectedExtras.reduce((sum, extraId) => {
    const item = EXTRAS_OPTIONS.find((e) => e.id === extraId);
    return sum + (item ? item.price : 0);
  }, 0);
  const taxes = Math.round((roomSubtotal + extrasTotal) * 0.12);
  const platformFee = 65;
  const discountAmount = 0;
  const grandTotal = roomSubtotal + extrasTotal + taxes + platformFee - discountAmount;

  const toggleExtra = (id: string) => {
    setSelectedExtras((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  /**
   * Initializes server-validated Paystack Checkout
   */
  const handlePaystackCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotel || !selectedRoom) return;

    setIsInitializingPayment(true);
    setPaymentError(null);

    try {
      const response = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotelSlug: hotel.slug,
          roomTypeId: selectedRoom.id,
          checkInDate,
          checkOutDate,
          adults,
          guestId: currentPersona?.id,
          guestName: `${firstName} ${lastName}`.trim(),
          guestEmail: email.trim(),
          guestPhone: phone.trim(),
          specialRequests,
          selectedExtraIds: selectedExtras,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Unable to initialize Paystack checkout.');
      }

      if (data.authorization_url) {
        // Redirect directly to Paystack official checkout
        window.location.href = data.authorization_url;
      } else {
        throw new Error('Paystack did not return an authorization URL.');
      }
    } catch (err: any) {
      console.error('[HotelStay Checkout] Initialization error:', err);
      setPaymentError(err.message || 'Payment initialization failed. Please try again.');
      setIsInitializingPayment(false);
    }
  };

  const STEPS = [
    { num: 1, label: 'Room', shortLabel: 'Room' },
    { num: 2, label: 'Guest Details', shortLabel: 'Guest' },
    { num: 3, label: 'Preferences', shortLabel: 'Extras' },
    { num: 4, label: 'Payment', shortLabel: 'Pay' },
    { num: 5, label: 'Confirmation', shortLabel: 'Done' },
  ];

  if (!hotel || !selectedRoom) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full text-center">
          <h1 className="font-editorial text-3xl font-bold text-[#141413] mb-4">No Reservation Available</h1>
          <p className="text-sm text-[#575650] mb-8">This property does not currently have open suites for reservation.</p>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#141413] hover:bg-[#2A2925] text-white rounded-full text-xs font-bold uppercase tracking-wider"
          >
            Explore Hotels & Stays
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  // Strict Super Admin Approval Check: unapproved properties cannot be booked
  if (!isHotelApproved(hotel.status)) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full text-center">
          <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto mb-4 border border-amber-300">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="font-editorial text-3xl font-bold text-[#141413] mb-3">Property Pending Approval</h1>
          <p className="text-sm text-[#575650] max-w-lg mx-auto mb-8 leading-relaxed">
            "{hotel.name}" is currently undergoing Super Admin verification and quality inspection. Public reservations are not active until approval is granted.
          </p>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#141413] hover:bg-[#2A2925] text-white rounded-full text-xs font-bold uppercase tracking-wider"
          >
            Explore Approved Hotels
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Step Progress Bar */}
        <div className="max-w-3xl mx-auto mb-10 px-2 sm:px-0">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-[#E8E2D8] -translate-y-1/2 z-0" />
            {STEPS.map((step) => {
              const isPassed = currentStep > step.num;
              const isCurrent = currentStep === step.num;

              return (
                <div key={step.num} className="relative z-10 flex flex-col items-center">
                  <div
                    className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-bold transition-all ${isPassed
                        ? 'bg-emerald-700 text-white'
                        : isCurrent
                          ? 'bg-[#141413] text-[#C5A880] ring-3 sm:ring-4 ring-[#C5A880]/30 shadow-md'
                          : 'bg-white text-stone-400 border border-[#D5CCC0]'
                      }`}
                  >
                    {isPassed ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : step.num}
                  </div>
                  <span
                    className={`text-[9px] sm:text-[11px] font-semibold mt-1 uppercase tracking-wider text-center ${isCurrent ? 'text-[#141413]' : 'text-stone-400'
                      }`}
                  >
                    <span className="sm:hidden">{step.shortLabel}</span>
                    <span className="hidden sm:inline">{step.label}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2-Column Checkout Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Step Content */}
          <div className="lg:col-span-8">
            {/* STEP 1: SELECT / CONFIRM ROOM */}
            {currentStep === 1 && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E2D8] shadow-xs space-y-6">
                <div>
                  <span className="text-xs uppercase tracking-widest text-[#AF8F64] font-bold">
                    Step 1 of 5
                  </span>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413] mt-1">
                    Confirm Accommodation & Rate Plan
                  </h2>
                  <p className="text-xs text-[#575650] mt-1">
                    Select between available suites at {hotel.name} for your scheduled itinerary.
                  </p>
                </div>

                <div className="space-y-4">
                  {hotel.roomTypes.map((room) => {
                    const isSelected = selectedRoom.id === room.id;
                    return (
                      <div
                        key={room.id}
                        onClick={() => setSelectedRoom(room)}
                        className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row gap-5 ${isSelected
                            ? 'border-[#141413] ring-2 ring-[#C5A880] bg-[#FAF8F5]'
                            : 'border-[#E8E2D8] hover:border-stone-400'
                          }`}
                      >
                        <div className="relative w-full sm:w-36 h-28 rounded-xl overflow-hidden shrink-0 bg-stone-200">
                          <Image
                            src={room.images[0] || hotel.heroImage}
                            alt={room.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between">
                              <h3 className="font-editorial text-lg font-bold text-[#141413]">
                                {room.name}
                              </h3>
                              <span className="text-xs font-bold text-[#141413]">
                                {hotel.currencySymbol}{room.basePricePerNight} / night
                              </span>
                            </div>
                            <p className="text-xs text-[#575650] mt-1">{room.description}</p>
                            <div className="text-[11px] text-stone-500 mt-2 flex gap-3">
                              <span>{room.bedType}</span>
                              <span>•</span>
                              <span>{room.view}</span>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between text-xs">
                            <span className="text-emerald-700 font-medium">{room.mealPlan}</span>
                            <span
                              className={`font-semibold ${isSelected ? 'text-[#141413]' : 'text-stone-400'
                                }`}
                            >
                              {isSelected ? '✓ Selected Plan' : 'Click to select'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {isRoomBlocked && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
                    <div>
                      <strong className="block font-bold">Suite Unavailable for Selected Dates</strong>
                      This room category is currently blocked for maintenance or private reservations between {checkInDate} and {checkOutDate}. Please choose a different suite or select other dates.
                    </div>
                  </div>
                )}

                <div className="pt-4 flex justify-end">
                  <button
                    disabled={isRoomBlocked}
                    onClick={() => setCurrentStep(2)}
                    className={`w-full sm:w-auto px-8 py-3.5 text-white text-xs uppercase tracking-wider font-bold rounded-full flex items-center justify-center gap-2 transition-transform ${isRoomBlocked
                        ? 'bg-stone-400 cursor-not-allowed opacity-60'
                        : 'bg-[#141413] hover:bg-black hover:scale-105'
                      }`}
                  >
                    <span>Proceed to Guest Details</span>
                    <ArrowRight className="w-4 h-4 text-[#C5A880]" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: GUEST INFORMATION */}
            {currentStep === 2 && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E2D8] shadow-xs space-y-6">
                <div>
                  <span className="text-xs uppercase tracking-widest text-[#AF8F64] font-bold">
                    Step 2 of 5
                  </span>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413] mt-1">
                    Primary Guest & Contact Information
                  </h2>
                  <p className="text-xs text-[#575650] mt-1">
                    We securely transmit this record directly to the hotel front desk.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#141413] block mb-1.5">First Name</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                      className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#141413] block mb-1.5">Last Name</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                      className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#141413] block mb-1.5">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#141413] block mb-1.5">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#141413] block mb-1.5">Estimated Arrival Time</label>
                  <select
                    value={estimatedArrival}
                    onChange={(e) => setEstimatedArrival(e.target.value)}
                    className="w-full sm:w-72 bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-xs text-[#141413] focus:outline-hidden"
                  >
                    <option>14:00 - 16:00 (Standard Check-in)</option>
                    <option>16:00 - 18:00</option>
                    <option>18:00 - 20:00 (Evening)</option>
                    <option>Late Arrival (After 20:00)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#141413] block mb-1.5">
                    Special Requests & Concierge Notes (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Dietary preferences, anniversary arrangements, room placement..."
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl p-3 text-xs text-[#141413] focus:outline-hidden"
                  />
                </div>

                <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#F0EAE1]">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="text-xs font-semibold text-stone-600 hover:text-black text-center py-2 sm:py-0"
                  >
                    ← Back to Room
                  </button>
                  <button
                    onClick={() => setCurrentStep(3)}
                    className="w-full sm:w-auto px-8 py-3.5 bg-[#141413] hover:bg-black text-white text-xs uppercase tracking-wider font-bold rounded-full flex items-center justify-center gap-2 transition-transform hover:scale-105"
                  >
                    <span>Proceed to Extras</span>
                    <ArrowRight className="w-4 h-4 text-[#C5A880]" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: EXTRAS & PREFERENCES */}
            {currentStep === 3 && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E2D8] shadow-xs space-y-6">
                <div>
                  <span className="text-xs uppercase tracking-widest text-[#AF8F64] font-bold">
                    Step 3 of 5
                  </span>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413] mt-1">
                    Bespoke Extras & Amenities
                  </h2>
                  <p className="text-xs text-[#575650] mt-1">
                    Tailor your stay with private experiences curated exclusively by {hotel.name}.
                  </p>
                </div>

                <div className="space-y-3.5">
                  {EXTRAS_OPTIONS.map((extra) => {
                    const isChecked = selectedExtras.includes(extra.id);
                    return (
                      <div
                        key={extra.id}
                        onClick={() => toggleExtra(extra.id)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-4 ${isChecked
                            ? 'border-[#141413] ring-1 ring-[#C5A880] bg-[#FAF8F5]'
                            : 'border-[#E8E2D8] hover:border-stone-400'
                          }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => { }}
                            className="mt-0.5 rounded border-[#D5CCC0] text-[#141413]"
                          />
                          <div>
                            <h4 className="text-xs font-bold text-[#141413]">{extra.name}</h4>
                            <p className="text-xs text-[#575650] mt-0.5">{extra.description}</p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#141413] shrink-0">
                          +{hotel.currencySymbol}{extra.price}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#F0EAE1]">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="text-xs font-semibold text-stone-600 hover:text-black text-center py-2 sm:py-0"
                  >
                    ← Back to Guest Details
                  </button>
                  <button
                    onClick={() => setCurrentStep(4)}
                    className="w-full sm:w-auto px-8 py-3.5 bg-[#141413] hover:bg-black text-white text-xs uppercase tracking-wider font-bold rounded-full flex items-center justify-center gap-2 transition-transform hover:scale-105"
                  >
                    <span>Proceed to Payment</span>
                    <ArrowRight className="w-4 h-4 text-[#C5A880]" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: PAYMENT WITH PAYSTACK */}
            {currentStep === 4 && (
              <form onSubmit={handlePaystackCheckout} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E2D8] shadow-xs space-y-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-widest text-[#AF8F64] font-bold">
                      Step 4 of 5
                    </span>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      Official Paystack Live Gateway
                    </span>
                  </div>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413] mt-1">
                    Secure Payment & Authorization
                  </h2>
                  <p className="text-xs text-[#575650] mt-1 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    256-Bit SSL End-to-End Encrypted Settlement
                  </p>
                </div>

                {/* Paystack Channel Overview Card */}
                <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-[#141413] to-[#252320] text-white space-y-4 shadow-sm border border-stone-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#00C3F7]/10 border border-[#00C3F7]/30 flex items-center justify-center font-bold text-[#00C3F7] text-xs">
                        P
                      </div>
                      <div>
                        <div className="text-xs font-bold tracking-wider uppercase text-stone-200">
                          Paystack Live Checkout
                        </div>
                        <div className="text-[11px] text-stone-400">
                          Direct Settlement & Tokenized Security
                        </div>
                      </div>
                    </div>
                    <CreditCard className="w-5 h-5 text-[#C5A880]" />
                  </div>

                  <div className="border-t border-white/10 pt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
                    <div className="bg-white/5 rounded-xl p-2.5 text-center">
                      <span className="block text-stone-400 text-[10px] uppercase">Bank Cards</span>
                      <span className="font-semibold text-stone-200">Mastercard / Visa / Verve</span>
                    </div>
                    <div className="bg-white/5 rounded-xl p-2.5 text-center">
                      <span className="block text-stone-400 text-[10px] uppercase">Direct</span>
                      <span className="font-semibold text-stone-200">Bank Transfer</span>
                    </div>
                    <div className="bg-white/5 rounded-xl p-2.5 text-center">
                      <span className="block text-stone-400 text-[10px] uppercase">Mobile</span>
                      <span className="font-semibold text-stone-200">Apple Pay / USSD</span>
                    </div>
                    <div className="bg-white/5 rounded-xl p-2.5 text-center">
                      <span className="block text-stone-400 text-[10px] uppercase">Currencies</span>
                      <span className="font-semibold text-emerald-400">{hotel.currency} / Multi-Currency</span>
                    </div>
                  </div>
                </div>

                {/* Primary Guest Receipt Confirmation */}
                <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#85837B] font-semibold block">
                      Voucher Recipient
                    </span>
                    <span className="font-semibold text-[#141413] mt-0.5 block">
                      {firstName} {lastName}
                    </span>
                    <span className="text-[11px] text-stone-500 font-mono">{email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#85837B] font-semibold block">
                      Contact Mobile
                    </span>
                    <span className="font-semibold text-[#141413] mt-0.5 block">{phone}</span>
                    <span className="text-[11px] text-stone-500">Instant SMS & WhatsApp voucher copy</span>
                  </div>
                </div>

                {/* Error Banner */}
                {paymentError && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 animate-in fade-in">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Payment Initialization Notice</span>
                      <span className="text-[11px] leading-relaxed">{paymentError}</span>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/60 text-xs text-amber-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                    HotelStay Direct Settlement Guarantee
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    By clicking below, you will be redirected to Paystack’s official live checkout to complete authorization of {hotel.currencySymbol}{grandTotal.toLocaleString()}. Your reservation is verified server-side immediately upon successful transaction.
                  </p>
                </div>

                <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#F0EAE1]">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    disabled={isInitializingPayment}
                    className="text-xs font-semibold text-stone-600 hover:text-black text-center py-2 sm:py-0 disabled:opacity-50"
                  >
                    ← Back to Preferences
                  </button>
                  <button
                    type="submit"
                    disabled={isInitializingPayment}
                    className="w-full sm:w-auto px-8 py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs uppercase tracking-wider font-bold rounded-full flex items-center justify-center gap-2 transition-transform hover:scale-105 shadow-md disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
                  >
                    {isInitializingPayment ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Connecting to Paystack...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Pay with Paystack ({hotel.currencySymbol}{grandTotal.toLocaleString()})</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 5: BOOKING CONFIRMATION */}
            {currentStep === 5 && (
              <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E2D8] shadow-md space-y-8 animate-in fade-in zoom-in-95 duration-300">
                <div className="text-center max-w-xl mx-auto">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <span className="text-xs uppercase tracking-widest text-[#AF8F64] font-bold">
                    Reservation Confirmed
                  </span>
                  <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#141413] mt-1">
                    Your Stay Is Reserved
                  </h2>
                  <p className="text-xs text-[#575650] mt-2 leading-relaxed">
                    A formal booking voucher has been issued and dispatched to <span className="font-semibold text-black">{email}</span>. Your host hotel has registered your arrival.
                  </p>
                </div>

                {/* BOARDING PASS / LUXURY VOUCHER */}
                <div className="border border-[#D5CCC0] rounded-3xl overflow-hidden bg-[#FAF8F5] shadow-xs">
                  <div className="bg-[#141413] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] uppercase tracking-widest text-[#C5A880] font-bold">
                        Official Stay Voucher
                      </span>
                      <h3 className="font-editorial text-xl font-bold">{hotel.name}</h3>
                      <p className="text-xs text-stone-300 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#C5A880]" />
                        {hotel.location.address}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] uppercase tracking-widest text-stone-400 block">
                        Booking Reference
                      </span>
                      <span className="font-mono text-xl font-bold text-[#C5A880]">
                        {confirmedBookingId || 'RES-8892'}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs border-b border-[#E8E2D8]">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#85837B] block">Primary Guest</span>
                      <span className="font-bold text-[#141413] mt-1 block">{firstName} {lastName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#85837B] block">Suite Category</span>
                      <span className="font-bold text-[#141413] mt-1 block">{selectedRoom.name}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#85837B] block">Itinerary Dates</span>
                      <span className="font-bold text-[#141413] mt-1 block">{checkInDate} → {checkOutDate}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#85837B] block">Total Settled</span>
                      <span className="font-bold text-emerald-700 text-sm mt-1 block">{hotel.currencySymbol}{grandTotal}</span>
                    </div>
                  </div>

                  <div className="p-6 bg-white flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="font-semibold text-[#141413]">Check-in Directions:</div>
                      <p className="text-stone-500 text-[11px]">
                        Front desk concierge will welcome you upon arrival. Valid photo identification matching the guest name is required.
                      </p>
                    </div>

                    <div className="flex gap-3 shrink-0">
                      <button
                        onClick={() => window.print()}
                        className="px-4 py-2 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print Pass
                      </button>
                      <Link
                        href="/guest"
                        className="px-5 py-2 rounded-full bg-[#141413] text-white hover:bg-black text-xs font-semibold flex items-center gap-1.5"
                      >
                        <span>View in Bookings</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Persistent Itemized Booking Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-28 bg-white border border-[#E8E2D8] rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-[#F0EAE1]">
                <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 bg-stone-100">
                  <Image
                    src={hotel.heroImage}
                    alt={hotel.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#AF8F64] tracking-wider">
                    {hotel.location.city}, {hotel.location.country}
                  </span>
                  <h4 className="font-editorial text-sm font-bold text-[#141413] leading-snug">
                    {hotel.name}
                  </h4>
                  <div className="flex items-center gap-1 text-[11px] text-stone-500 mt-0.5">
                    <span>★ {hotel.guestRating}</span>
                    <span>({hotel.reviewCount} reviews)</span>
                  </div>
                </div>
              </div>

              {/* Itinerary Details */}
              <div className="space-y-2.5 text-xs text-[#575650]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-[#C5A880]" />
                    Dates
                  </span>
                  <span className="font-semibold text-[#141413]">
                    {checkInDate} — {checkOutDate} ({nights} nights)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-medium">
                    <User className="w-3.5 h-3.5 text-[#C5A880]" />
                    Guests
                  </span>
                  <span className="font-semibold text-[#141413]">{adults} Adults</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-[#C5A880]" />
                    Suite
                  </span>
                  <span className="font-semibold text-[#141413]">{selectedRoom.name}</span>
                </div>
              </div>

              {/* Itemized Price Breakdown */}
              <div className="pt-4 border-t border-[#F0EAE1] space-y-2 text-xs text-[#575650]">
                <div className="flex justify-between">
                  <span>{hotel.currencySymbol}{selectedRoom.basePricePerNight} × {nights} nights</span>
                  <span className="font-semibold text-[#141413]">{hotel.currencySymbol}{roomSubtotal}</span>
                </div>

                {extrasTotal > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Selected Extras ({selectedExtras.length})</span>
                    <span className="font-semibold">+{hotel.currencySymbol}{extrasTotal}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span>Occupancy Taxes & Tourism Surcharges (12%)</span>
                  <span className="font-semibold text-[#141413]">{hotel.currencySymbol}{taxes}</span>
                </div>

                <div className="flex justify-between">
                  <span>Platform Protection & Service Fee</span>
                  <span className="font-semibold text-[#141413]">{hotel.currencySymbol}{platformFee}</span>
                </div>

                <div className="flex justify-between pt-3 border-t border-[#F0EAE1] text-sm">
                  <span className="font-bold text-[#141413]">Total (All inclusive)</span>
                  <span className="font-editorial text-xl font-bold text-[#141413]">
                    {hotel.currencySymbol}{grandTotal}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] text-[11px] text-[#575650] flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    No hidden resort charges. Cancellation allowed without penalty up to 48 hours before check-in.
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function BookingFlowPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm font-semibold">Loading booking reservation...</div>}>
      <BookingFlowContent params={params} />
    </Suspense>
  );
}
