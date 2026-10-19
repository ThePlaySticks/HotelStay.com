-- ===================================================================
-- HOTELSTAY — PAYSTACK LIVE INTEGRATION MIGRATION
-- Run this in your Supabase SQL Editor if you are syncing reservations
-- to your Supabase PostgreSQL database.
-- ===================================================================

-- 1. Add Paystack transaction tracking columns to reservations table
ALTER TABLE public.reservations
ADD COLUMN IF NOT EXISTS payment_reference TEXT,
ADD COLUMN IF NOT EXISTS paystack_transaction_id TEXT,
ADD COLUMN IF NOT EXISTS payment_channel TEXT,
ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'NGN',
ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;

-- 2. Add performance index on payment_reference for fast webhook & verification lookup
CREATE INDEX IF NOT EXISTS idx_reservations_payment_reference 
ON public.reservations(payment_reference);

-- 3. Add performance index on guest_email for customer portal filtering
CREATE INDEX IF NOT EXISTS idx_reservations_guest_email 
ON public.reservations(guest_email);
