import { NextResponse } from 'next/server';
import { createPendingReservation, getHotelForBooking } from '@/lib/bookingStore';
import { initializePaystackTransaction } from '@/lib/paystack';
import { isHotelApproved } from '@/lib/constants';

/**
 * POST /api/paystack/initialize
 * 
 * Secure server-side endpoint that:
 * 1. Validates hotel, room, dates, and guest parameters
 * 2. Calculates trusted total price on the server
 * 3. Creates a pending booking record
 * 4. Initializes transaction with Paystack API
 * 5. Returns checkout authorization URL to client
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      hotelSlug,
      roomTypeId,
      checkInDate,
      checkOutDate,
      adults = 2,
      children = 0,
      guestId,
      guestName,
      guestEmail,
      guestPhone,
      specialRequests,
      selectedExtraIds = [],
    } = body;

    // Validate required fields
    if (!hotelSlug || !roomTypeId) {
      return NextResponse.json(
        { error: 'Hotel and room selection are required.' },
        { status: 400 }
      );
    }

    // Verify hotel status before allowing booking initialization
    const targetHotel = getHotelForBooking(hotelSlug);
    if (targetHotel && !isHotelApproved(targetHotel.status)) {
      return NextResponse.json(
        { error: `"${targetHotel.name}" is pending admin verification and cannot accept bookings at this time.` },
        { status: 403 }
      );
    }

    if (!checkInDate || !checkOutDate) {
      return NextResponse.json(
        { error: 'Check-in and check-out dates are required.' },
        { status: 400 }
      );
    }

    if (!guestName || !guestEmail) {
      return NextResponse.json(
        { error: 'Guest name and email address are required for reservation.' },
        { status: 400 }
      );
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(guestEmail.trim())) {
      return NextResponse.json(
        { error: 'Please enter a valid guest email address.' },
        { status: 400 }
      );
    }

    // Generate unique payment reference
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomHex = Math.random().toString(36).substring(2, 7).toUpperCase();
    const paymentReference = `HS-PAY-${timestamp}-${randomHex}`;

    // 1. Create server-validated pending reservation record
    const pendingReservation = await createPendingReservation(
      {
        hotelSlug,
        roomTypeId,
        checkInDate,
        checkOutDate,
        adults: Number(adults) || 2,
        children: Number(children) || 0,
        guestId,
        guestName,
        guestEmail,
        guestPhone: guestPhone || '',
        specialRequests,
        selectedExtraIds,
      },
      paymentReference
    );

    // 2. Initialize transaction on Paystack
    const paystackResponse = await initializePaystackTransaction({
      email: pendingReservation.guestEmail,
      amount: pendingReservation.totalAmount,
      currency: pendingReservation.currency || 'USD',
      reference: paymentReference,
      metadata: {
        bookingId: pendingReservation.id,
        hotelId: pendingReservation.hotelId,
        hotelName: pendingReservation.hotelName,
        roomTypeId: pendingReservation.roomTypeId,
        roomTypeName: pendingReservation.roomTypeName,
        guestName: pendingReservation.guestName,
        guestEmail: pendingReservation.guestEmail,
        nights: pendingReservation.nightsCount,
        checkIn: pendingReservation.checkInDate,
        checkOut: pendingReservation.checkOutDate,
        custom_fields: [
          {
            display_name: 'Hotel Property',
            variable_name: 'hotel_name',
            value: pendingReservation.hotelName,
          },
          {
            display_name: 'Booking Code',
            variable_name: 'booking_code',
            value: pendingReservation.id,
          },
        ],
      },
    });

    return NextResponse.json({
      success: true,
      authorization_url: paystackResponse.data.authorization_url,
      access_code: paystackResponse.data.access_code,
      reference: paymentReference,
      reservationId: pendingReservation.id,
      amount: pendingReservation.totalAmount,
      currency: pendingReservation.currency,
    });
  } catch (error: any) {
    console.error('[HotelStay Paystack API] Initialization handler error:', error);
    return NextResponse.json(
      {
        error: error.message || 'Payment initialization failed. Please try again.',
      },
      { status: 500 }
    );
  }
}
