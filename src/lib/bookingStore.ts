import { Reservation, Hotel, RoomType } from '@/lib/types';
import { INITIAL_APPROVED_LISTINGS } from '@/lib/mockData';
import { getSupabaseClient, withSupabaseTimeout } from '@/lib/supabase';
import { sendEmail } from '@/lib/email';
import { PaystackVerifyData } from '@/lib/paystack';
import { isHotelApproved } from '@/lib/constants';

// In-Memory Global Hotel Registry for real-time synchronization with PMS
export function registerHotelInMemory(hotel: Hotel) {
  const g = globalThis as any;
  if (!g.__hotelstay_server_hotels) {
    g.__hotelstay_server_hotels = new Map<string, Hotel>();
    for (const init of INITIAL_APPROVED_LISTINGS) {
      g.__hotelstay_server_hotels.set(init.slug, init);
    }
  }
  g.__hotelstay_server_hotels.set(hotel.slug, hotel);
}

export function getHotelForBooking(hotelSlug: string): Hotel | null {
  const g = globalThis as any;
  if (g.__hotelstay_server_hotels?.has(hotelSlug)) {
    return g.__hotelstay_server_hotels.get(hotelSlug)!;
  }
  return INITIAL_APPROVED_LISTINGS.find((h) => h.slug === hotelSlug) || null;
}

/**
 * HOTELSTAY — SERVER-SIDE BOOKING & PRICING STORE
 * 
 * Central authority for:
 * 1. Server-side price calculation & verification
 * 2. Pending booking creation & reference tracking
 * 3. Idempotent payment verification and confirmation
 * 4. Dual persistence: Supabase database with in-memory fallback
 */

// Trusted Extras Catalog
export const TRUSTED_EXTRAS = [
  { id: 'transfer', name: 'Private Limousine Chauffeur Airport Transfer', price: 180 },
  { id: 'spa', name: 'Couples Holistic Thermal Spa Massage (90 mins)', price: 250 },
  { id: 'late_checkout', name: 'Guaranteed Late Checkout Privilege (3:00 PM)', price: 60 },
  { id: 'champagne', name: 'Chilled Vintage Champagne & Artisan Strawberries', price: 120 },
];

export interface PriceCalculationResult {
  hotel: Hotel;
  room: RoomType;
  nights: number;
  roomSubtotal: number;
  extrasTotal: number;
  selectedExtras: { name: string; price: number }[];
  taxesAndFees: number;
  platformFee: number;
  discountAmount: number;
  grandTotal: number;
  currency: string;
  currencySymbol: string;
}

export interface BookingInput {
  hotelSlug: string;
  roomTypeId: string;
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  children?: number;
  guestId?: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests?: string;
  selectedExtraIds?: string[];
}

/**
 * Server-side trusted price calculation. Never trusts client calculations.
 */
export function calculateServerPrice(
  hotelSlug: string,
  roomTypeId: string,
  checkInDate: string,
  checkOutDate: string,
  selectedExtraIds: string[] = []
): PriceCalculationResult {
  const hotel = getHotelForBooking(hotelSlug);
  if (!hotel) {
    throw new Error(`Hotel property "${hotelSlug}" not found.`);
  }

  // Strict Super Admin Approval Enforcement
  if (!isHotelApproved(hotel.status)) {
    throw new Error(`Hotel property "${hotel.name}" is currently pending approval and cannot accept bookings.`);
  }

  const room = hotel.roomTypes?.find((r) => r.id === roomTypeId);
  if (!room) {
    throw new Error(`Room suite "${roomTypeId}" is not available for this property.`);
  }

  // Calculate nights
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);
  const diffTime = checkOut.getTime() - checkIn.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const nights = Math.max(1, isNaN(diffDays) ? 1 : diffDays);

  // Check if room or hotel is blocked for maintenance or private reasons
  const allBlockedDates = [
    ...(room.blockedDates || []),
    ...(hotel.blockedDates || []),
  ];

  const isBlocked = allBlockedDates.some((b) => {
    return !(checkOutDate <= b.startDate || checkInDate >= b.endDate);
  });

  if (isBlocked) {
    throw new Error(`Room suite "${room.name}" is unavailable for the selected dates (blocked for maintenance or private event).`);
  }

  // Check seasonal pricing overrides
  let applicableNightlyRate = room.basePricePerNight;
  const allSeasonalRates = [
    ...(room.seasonalRates || []),
    ...(hotel.seasonalRates || []),
  ];
  for (const season of allSeasonalRates) {
    if (checkInDate >= season.startDate && checkInDate <= season.endDate) {
      applicableNightlyRate = season.pricePerNight;
      break;
    }
  }

  const roomSubtotal = applicableNightlyRate * nights;

  // Calculate extras
  const selectedExtras: { name: string; price: number }[] = [];
  let extrasTotal = 0;
  for (const extraId of selectedExtraIds) {
    const found = TRUSTED_EXTRAS.find((e) => e.id === extraId);
    if (found) {
      selectedExtras.push({ name: found.name, price: found.price });
      extrasTotal += found.price;
    }
  }

  // Taxes (12%) and Platform concierge fee ($65 / ₦65)
  const taxesAndFees = Math.round((roomSubtotal + extrasTotal) * 0.12);
  const platformFee = 65;
  const discountAmount = 0;
  const grandTotal = roomSubtotal + extrasTotal + taxesAndFees + platformFee - discountAmount;

  return {
    hotel,
    room,
    nights,
    roomSubtotal,
    extrasTotal,
    selectedExtras,
    taxesAndFees,
    platformFee,
    discountAmount,
    grandTotal,
    currency: hotel.currency || 'USD',
    currencySymbol: hotel.currencySymbol || '$',
  };
}

// In-Memory Global Store to preserve pending reservations across requests
function getSharedReservationStore(): Map<string, Reservation> {
  const g = globalThis as any;
  if (!g.__hotelstay_server_reservations) {
    g.__hotelstay_server_reservations = new Map<string, Reservation>();
  }
  return g.__hotelstay_server_reservations;
}

/**
 * Creates a pending reservation record linked to a unique Paystack reference.
 */
export async function createPendingReservation(
  input: BookingInput,
  paymentReference: string
): Promise<Reservation> {
  const pricing = calculateServerPrice(
    input.hotelSlug,
    input.roomTypeId,
    input.checkInDate,
    input.checkOutDate,
    input.selectedExtraIds
  );

  const reservationId = 'HS-' + Math.floor(10000 + Math.random() * 90000);

  const newReservation: Reservation = {
    id: reservationId,
    hotelId: pricing.hotel.id,
    hotelName: pricing.hotel.name,
    hotelCity: `${pricing.hotel.location.city}, ${pricing.hotel.location.country}`,
    hotelImage: pricing.hotel.heroImage,
    roomTypeId: pricing.room.id,
    roomTypeName: pricing.room.name,
    guestId: input.guestId || `guest_${Date.now()}`,
    guestName: input.guestName.trim(),
    guestEmail: input.guestEmail.trim().toLowerCase(),
    guestPhone: input.guestPhone.trim(),
    checkInDate: input.checkInDate,
    checkOutDate: input.checkOutDate,
    nightsCount: pricing.nights,
    guestsCount: { adults: input.adults || 2, children: input.children || 0 },
    basePrice: pricing.roomSubtotal,
    taxesAndFees: pricing.taxesAndFees + pricing.platformFee,
    extrasTotal: pricing.extrasTotal,
    discountAmount: pricing.discountAmount,
    totalAmount: pricing.grandTotal,
    status: 'pending',
    paymentStatus: 'pending',
    paymentReference,
    currency: pricing.currency,
    bookingSource: 'Marketplace',
    specialRequests: input.specialRequests,
    selectedExtras: pricing.selectedExtras,
    createdAt: new Date().toISOString(),
  };

  // 1. Save to in-memory store
  const store = getSharedReservationStore();
  store.set(paymentReference, newReservation);
  store.set(reservationId, newReservation);

  // 2. Persist to Supabase if available
  try {
    const supabase = getSupabaseClient();
    if (supabase) {
      await withSupabaseTimeout(
        supabase.from('reservations').insert({
          id: newReservation.id,
          hotel_id: newReservation.hotelId,
          hotel_name: newReservation.hotelName,
          hotel_city: newReservation.hotelCity,
          hotel_image: newReservation.hotelImage,
          room_type_id: newReservation.roomTypeId,
          room_type_name: newReservation.roomTypeName,
          guest_id: newReservation.guestId,
          guest_name: newReservation.guestName,
          guest_email: newReservation.guestEmail,
          guest_phone: newReservation.guestPhone,
          check_in_date: newReservation.checkInDate,
          check_out_date: newReservation.checkOutDate,
          nights_count: newReservation.nightsCount,
          guests_count: newReservation.guestsCount,
          base_price: newReservation.basePrice,
          taxes_and_fees: newReservation.taxesAndFees,
          extras_total: newReservation.extrasTotal,
          discount_amount: newReservation.discountAmount,
          total_amount: newReservation.totalAmount,
          status: newReservation.status,
          payment_status: newReservation.paymentStatus,
          booking_source: newReservation.bookingSource,
          special_requests: newReservation.specialRequests,
          selected_extras: newReservation.selectedExtras,
        }) as any,
        2500
      );
    }
  } catch (err: any) {
    console.warn('[HotelStay BookingStore] Supabase reservation insert notice (using fallback):', err.message);
  }

  return newReservation;
}

/**
 * Retrieves a reservation by its Paystack payment reference.
 */
export async function getReservationByReference(reference: string): Promise<Reservation | null> {
  if (!reference) return null;
  const store = getSharedReservationStore();
  const cached = store.get(reference);
  if (cached) return cached;

  // Attempt lookup from Supabase
  try {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error }: any = await withSupabaseTimeout(
        supabase.from('reservations').select('*').eq('id', reference).maybeSingle() as any,
        2000
      );
      if (!error && data) {
        return mapDatabaseReservationToModel(data);
      }
    }
  } catch {
    // fallback
  }

  return null;
}

/**
 * Idempotently confirms a reservation after verified Paystack payment.
 */
export async function confirmReservationPayment(
  reference: string,
  paystackData: PaystackVerifyData
): Promise<{ reservation: Reservation; alreadyConfirmed: boolean }> {
  const store = getSharedReservationStore();
  let reservation: Reservation | null | undefined = store.get(reference);

  if (!reservation) {
    reservation = await getReservationByReference(reference);
  }

  if (!reservation) {
    throw new Error(`No reservation found corresponding to reference "${reference}".`);
  }

  // Idempotency check: If already paid and confirmed, do not re-process
  if (reservation.status === 'confirmed' && reservation.paymentStatus === 'paid') {
    return { reservation, alreadyConfirmed: true };
  }

  // Verify amount: Paystack amount is in smallest currency unit (kobo/cents)
  const expectedSmallestUnit = Math.round(reservation.totalAmount * 100);
  if (paystackData.amount !== expectedSmallestUnit) {
    console.error(
      `[HotelStay Paystack] Amount mismatch! Expected: ${expectedSmallestUnit}, Paid: ${paystackData.amount}`
    );
    throw new Error(
      `Payment amount (${paystackData.amount / 100}) does not match expected booking amount (${reservation.totalAmount}).`
    );
  }

  // Update reservation state
  const updatedReservation: Reservation = {
    ...reservation,
    status: 'confirmed',
    paymentStatus: 'paid',
    paystackTransactionId: String(paystackData.id),
    paymentChannel: paystackData.channel,
    paidAt: paystackData.paid_at || new Date().toISOString(),
  };

  // Update in memory
  store.set(reference, updatedReservation);
  store.set(updatedReservation.id, updatedReservation);

  // Update in Supabase if available
  try {
    const supabase = getSupabaseClient();
    if (supabase) {
      await withSupabaseTimeout(
        supabase
          .from('reservations')
          .update({
            status: 'confirmed',
            payment_status: 'paid',
          })
          .eq('id', updatedReservation.id) as any,
        2500
      );
    }
  } catch (err: any) {
    console.warn('[HotelStay BookingStore] Supabase reservation update notice:', err.message);
  }

  // Dispatch formal email confirmation in background
  sendBookingConfirmationEmail(updatedReservation, paystackData).catch((err) => {
    console.warn('[HotelStay BookingStore] Email dispatch notice:', err.message);
  });

  return { reservation: updatedReservation, alreadyConfirmed: false };
}

/**
 * Marks a reservation as failed or abandoned.
 */
export async function markReservationFailed(
  reference: string,
  reason: string
): Promise<Reservation | null> {
  const store = getSharedReservationStore();
  const reservation = store.get(reference);
  if (!reservation) return null;

  const updated: Reservation = {
    ...reservation,
    status: 'cancelled',
    paymentStatus: 'pending',
  };

  store.set(reference, updated);
  return updated;
}

/**
 * Sends a luxury reservation voucher confirmation email.
 */
async function sendBookingConfirmationEmail(
  reservation: Reservation,
  paystackData: PaystackVerifyData
) {
  const currencySymbol = reservation.currency === 'NGN' ? '₦' : '$';
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F5; border-radius: 16px; overflow: hidden; border: 1px solid #E8E2D8;">
      <div style="background: #141413; padding: 32px; text-align: center; color: #FAF8F5;">
        <h1 style="margin: 0; font-size: 24px; letter-spacing: 2px; color: #C5A880;">HOTELSTAY</h1>
        <p style="margin: 8px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #FAF8F5;">Official Stay Voucher & Payment Receipt</p>
      </div>
      <div style="padding: 32px; color: #141413;">
        <h2 style="margin: 0 0 8px; font-size: 20px;">Your Reservation Is Confirmed</h2>
        <p style="color: #575650; font-size: 14px; line-height: 1.5;">Dear ${reservation.guestName}, thank you for choosing HotelStay. Your suite has been reserved and your payment has been verified via Paystack.</p>
        
        <div style="background: #FFFFFF; border: 1px solid #E8E2D8; border-radius: 12px; padding: 20px; margin: 24px 0;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr>
              <td style="padding: 8px 0; color: #85837B;">Booking Reference:</td>
              <td style="padding: 8px 0; font-weight: bold; text-align: right; color: #141413;">${reservation.id}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #85837B;">Paystack Reference:</td>
              <td style="padding: 8px 0; font-family: monospace; text-align: right; color: #141413;">${paystackData.reference}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #85837B;">Hotel Property:</td>
              <td style="padding: 8px 0; font-weight: bold; text-align: right; color: #141413;">${reservation.hotelName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #85837B;">Suite Category:</td>
              <td style="padding: 8px 0; font-weight: bold; text-align: right; color: #141413;">${reservation.roomTypeName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #85837B;">Check-in / Check-out:</td>
              <td style="padding: 8px 0; text-align: right; color: #141413;">${reservation.checkInDate} → ${reservation.checkOutDate} (${reservation.nightsCount} nights)</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #85837B; border-top: 1px solid #E8E2D8;">Total Settled:</td>
              <td style="padding: 8px 0; font-weight: bold; font-size: 16px; color: #15803d; text-align: right; border-top: 1px solid #E8E2D8;">${currencySymbol}${reservation.totalAmount.toLocaleString()}</td>
            </tr>
          </table>
        </div>

        <p style="font-size: 12px; color: #85837B; text-align: center; margin: 24px 0 0;">
          Please present this voucher or your booking reference upon check-in at the hotel front desk.
        </p>
      </div>
      <div style="background: #FAF8F5; border-top: 1px solid #E8E2D8; padding: 20px; text-align: center; font-size: 11px; color: #85837B;">
        © ${new Date().getFullYear()} HotelStay Platform. All rights reserved.
      </div>
    </div>
  `;

  await sendEmail({
    to: reservation.guestEmail,
    subject: `HotelStay Stay Voucher Confirmed — ${reservation.hotelName} (${reservation.id})`,
    html,
    text: `Your reservation at ${reservation.hotelName} (${reservation.id}) is confirmed. Total paid: ${currencySymbol}${reservation.totalAmount}. Check-in: ${reservation.checkInDate}.`,
  });
}

function mapDatabaseReservationToModel(data: any): Reservation {
  return {
    id: data.id,
    hotelId: data.hotel_id,
    hotelName: data.hotel_name || '',
    hotelCity: data.hotel_city || '',
    hotelImage: data.hotel_image || '',
    roomTypeId: data.room_type_id || '',
    roomTypeName: data.room_type_name || '',
    roomNumber: data.room_number,
    guestId: data.guest_id || '',
    guestName: data.guest_name,
    guestEmail: data.guest_email,
    guestPhone: data.guest_phone || '',
    checkInDate: data.check_in_date,
    checkOutDate: data.check_out_date,
    nightsCount: data.nights_count || 1,
    guestsCount: data.guests_count || { adults: 2, children: 0 },
    basePrice: Number(data.base_price || 0),
    taxesAndFees: Number(data.taxes_and_fees || 0),
    extrasTotal: Number(data.extras_total || 0),
    discountAmount: Number(data.discount_amount || 0),
    totalAmount: Number(data.total_amount),
    status: data.status,
    paymentStatus: data.payment_status,
    bookingSource: data.booking_source || 'Marketplace',
    specialRequests: data.special_requests,
    selectedExtras: data.selected_extras || [],
    createdAt: data.created_at,
  };
}
