import { NextResponse } from 'next/server';
import { verifyPaystackTransaction } from '@/lib/paystack';
import { confirmReservationPayment, getReservationByReference, markReservationFailed } from '@/lib/bookingStore';

/**
 * GET /api/paystack/verify?reference=...
 * POST /api/paystack/verify
 * 
 * Verifies transaction with Paystack official Verify Transaction API:
 * - Checks status === 'success'
 * - Checks reference matches
 * - Checks amount paid matches expected booking amount
 * - Confirms reservation idempotently
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const reference = searchParams.get('reference');

  return handleVerification(reference);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reference = body?.reference;
    return handleVerification(reference);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}

async function handleVerification(reference: string | null) {
  if (!reference || reference.trim() === '') {
    return NextResponse.json(
      { error: 'Missing transaction reference.' },
      { status: 400 }
    );
  }

  const cleanReference = reference.trim();

  try {
    // 1. Query Paystack official verify API
    const verifyResult = await verifyPaystackTransaction(cleanReference);
    const data = verifyResult.data;

    // 2. Validate transaction status
    if (data.status !== 'success') {
      await markReservationFailed(cleanReference, data.gateway_response || 'Payment not completed');
      return NextResponse.json(
        {
          success: false,
          status: data.status,
          message: data.gateway_response || 'Payment was not completed successfully.',
          reference: cleanReference,
        },
        { status: 400 }
      );
    }

    // 3. Confirm reservation idempotently
    const { reservation, alreadyConfirmed } = await confirmReservationPayment(
      cleanReference,
      data
    );

    return NextResponse.json({
      success: true,
      status: 'success',
      alreadyConfirmed,
      reservation,
      message: 'Transaction successfully verified and booking confirmed.',
      reference: cleanReference,
      paidAt: data.paid_at,
      channel: data.channel,
      amount: data.amount / 100,
      currency: data.currency,
    });
  } catch (error: any) {
    console.error('[HotelStay Paystack API] Verification handler error:', error);
    
    // Check if reservation exists in store to return context
    const existing = await getReservationByReference(cleanReference);

    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Transaction verification failed.',
        reference: cleanReference,
        reservation: existing,
      },
      { status: 500 }
    );
  }
}
