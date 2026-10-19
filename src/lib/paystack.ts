import crypto from 'crypto';

/**
 * HOTELSTAY — PAYSTACK PAYMENT CLIENT & UTILITIES
 * 
 * Handles secure communication with the Paystack API:
 * - Transaction Initialization
 * - Transaction Verification
 * - Webhook HMAC SHA-512 Signature Validation
 * 
 * Complies with official Paystack API guidelines:
 * https://paystack.com/docs/api/transaction/
 */

const PAYSTACK_API_BASE = 'https://api.paystack.co';

/**
 * Returns the server-side Paystack Secret Key.
 * Throws a clean error if not configured.
 */
export function getPaystackSecretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key || key.trim() === '') {
    throw new Error(
      'PAYSTACK_SECRET_KEY is not configured in environment variables. Please configure your live or test secret key.'
    );
  }
  return key.trim();
}

/**
 * Returns the public application URL for redirects and webhooks.
 */
export function getApplicationBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  }
  if (process.env.NEXTAUTH_URL) {
    return process.env.NEXTAUTH_URL.replace(/\/$/, '');
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/$/, '')}`;
  }
  return 'http://localhost:3001';
}

export interface InitializePaystackParams {
  email: string;
  amount: number; // Major currency unit (e.g., 5400.00)
  currency: string; // e.g. 'NGN' | 'USD'
  reference: string;
  callbackUrl?: string;
  metadata?: Record<string, any>;
}

export interface PaystackInitResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface PaystackVerifyData {
  id: number;
  domain: string; // 'live' | 'test'
  status: 'success' | 'failed' | 'abandoned' | 'pending';
  reference: string;
  amount: number; // In kobo/cents (smallest currency unit)
  message: string | null;
  gateway_response: string;
  paid_at: string | null;
  created_at: string;
  channel: string;
  currency: string;
  ip_address: string;
  metadata?: Record<string, any>;
  customer?: {
    id: number;
    email: string;
    customer_code?: string;
    first_name?: string;
    last_name?: string;
    phone?: string;
  };
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: PaystackVerifyData;
}

/**
 * Initializes a transaction on Paystack Checkout.
 */
export async function initializePaystackTransaction(
  params: InitializePaystackParams
): Promise<PaystackInitResponse> {
  const secretKey = getPaystackSecretKey();
  const baseUrl = getApplicationBaseUrl();

  // Convert major units to smallest currency units (e.g., NGN to kobo, USD to cents)
  // Paystack strictly requires integer amounts in smallest unit:
  const amountInSmallestUnit = Math.round(Number(params.amount) * 100);

  if (isNaN(amountInSmallestUnit) || amountInSmallestUnit <= 0) {
    throw new Error(`Invalid payment amount: ${params.amount}`);
  }

  const callbackUrl =
    params.callbackUrl || `${baseUrl}/book/verify?reference=${encodeURIComponent(params.reference)}`;

  const payload: Record<string, any> = {
    email: params.email.trim().toLowerCase(),
    amount: amountInSmallestUnit,
    currency: (params.currency || 'NGN').toUpperCase(),
    reference: params.reference,
    callback_url: callbackUrl,
    metadata: {
      ...params.metadata,
      platform: 'HotelStay Luxury Marketplace',
      site_url: baseUrl,
    },
  };

  const response = await fetch(`${PAYSTACK_API_BASE}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  const data = await response.json();

  if (!response.ok || !data.status) {
    const errorMsg = data?.message || `Paystack initialization failed with HTTP ${response.status}`;
    console.error('[HotelStay Paystack] Initialization error:', errorMsg);
    throw new Error(errorMsg);
  }

  return data as PaystackInitResponse;
}

/**
 * Server-side transaction verification using Paystack's official Verify Transaction API.
 */
export async function verifyPaystackTransaction(
  reference: string
): Promise<PaystackVerifyResponse> {
  if (!reference || reference.trim() === '') {
    throw new Error('Transaction reference is required for verification.');
  }

  const secretKey = getPaystackSecretKey();

  const response = await fetch(
    `${PAYSTACK_API_BASE}/transaction/verify/${encodeURIComponent(reference.trim())}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    }
  );

  const data = await response.json();

  if (!response.ok || !data.status) {
    const errorMsg = data?.message || `Paystack verification failed with HTTP ${response.status}`;
    console.error('[HotelStay Paystack] Verification error:', errorMsg);
    throw new Error(errorMsg);
  }

  return data as PaystackVerifyResponse;
}

/**
 * Validates the HMAC SHA-512 signature of a Paystack webhook payload against raw request bytes.
 */
export function verifyPaystackWebhookSignature(
  signatureHeader: string | null | undefined,
  rawBody: string | Buffer
): boolean {
  if (!signatureHeader) return false;

  try {
    const secretKey = getPaystackSecretKey();
    const hash = crypto
      .createHmac('sha512', secretKey)
      .update(rawBody)
      .digest('hex');

    // Timing-safe buffer comparison to prevent timing attacks
    const sigBuffer = Buffer.from(signatureHeader, 'utf8');
    const hashBuffer = Buffer.from(hash, 'utf8');

    if (sigBuffer.length !== hashBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(sigBuffer, hashBuffer);
  } catch (err) {
    console.error('[HotelStay Paystack] Signature verification exception:', err);
    return false;
  }
}
