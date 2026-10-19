import { NextResponse } from 'next/server';
import { verifyPaystackWebhookSignature } from '@/lib/paystack';
import { confirmReservationPayment } from '@/lib/bookingStore';

/**
 * POST /api/paystack/webhook
 * 
 * Secure Paystack webhook listener:
 * 1. Validates x-paystack-signature header using HMAC SHA-512 on raw request text
 * 2. Filters for 'charge.success' events
 * 3. Confirms booking and payment idempotently
 * 4. Responds with HTTP 200 OK immediately
 * 
 * Paystack Webhook Configuration URL:
 * https://<your-deployed-domain>/api/paystack/webhook
 */
export async function POST(req: Request) {
  try {
    // 1. Read raw body text for signature validation
    const rawBody = await req.text();
    const signature = req.headers.get('x-paystack-signature');

    // 2. Validate cryptographic signature
    const isValid = verifyPaystackWebhookSignature(signature, rawBody);
    if (!isValid) {
      console.warn('[HotelStay Paystack Webhook] Invalid or missing signature header.');
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    // 3. Parse JSON event payload
    let event: any;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Malformed JSON payload.' }, { status: 400 });
    }

    const { event: eventName, data } = event;

    // 4. Handle 'charge.success'
    if (eventName === 'charge.success' && data) {
      const reference = data.reference;

      if (reference) {
        try {
          const result = await confirmReservationPayment(reference, data);
          if (result.alreadyConfirmed) {
            console.log(`[HotelStay Paystack Webhook] Reference "${reference}" was already confirmed (idempotent).`);
          } else {
            console.log(`[HotelStay Paystack Webhook] Successfully processed and confirmed reservation for "${reference}".`);
          }
        } catch (confirmError: any) {
          console.error(
            `[HotelStay Paystack Webhook] Failed to confirm reservation for "${reference}":`,
            confirmError.message
          );
        }
      }
    }

    // Always return HTTP 200 OK to acknowledge receipt to Paystack
    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('[HotelStay Paystack Webhook] Uncaught webhook handler error:', error);
    return NextResponse.json({ error: 'Webhook processing error.' }, { status: 500 });
  }
}
