/**
 * HOTELSTAY — CENTRAL PLATFORM CONSTANTS & CONFIGURATION
 */

// Platform Commission Rate (15%)
export const PLATFORM_COMMISSION_PERCENT = 15;
export const PLATFORM_COMMISSION_RATE = 0.15;

// Hotel Approval Statuses
export const HOTEL_STATUSES = {
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
} as const;

export type HotelApprovalStatusValue =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'suspended'
  | 'submitted'
  | 'draft'
  | 'needs_changes'
  | 'changes_requested'
  | 'active'
  | 'live'
  | 'pending'
  | 'pending_review';

/**
 * Checks whether a hotel status represents an approved, publicly discoverable and bookable hotel.
 */
export function isHotelApproved(status?: string | null): boolean {
  if (!status) return false;
  const s = status.trim().toUpperCase();
  return s === 'APPROVED' || s === 'ACTIVE' || s === 'LIVE';
}

/**
 * Checks whether a hotel status is pending super admin approval.
 */
export function isHotelPendingApproval(status?: string | null): boolean {
  if (!status) return true;
  const s = status.trim().toUpperCase();
  return (
    s === 'PENDING_APPROVAL' ||
    s === 'PENDING' ||
    s === 'PENDING_REVIEW' ||
    s === 'SUBMITTED' ||
    s === 'DRAFT'
  );
}

/**
 * Normalizes any legacy or variant status string into standard HotelStay status.
 */
export function normalizeHotelStatus(status?: string | null): string {
  if (!status) return HOTEL_STATUSES.PENDING_APPROVAL;
  const s = status.trim().toUpperCase();
  if (s === 'APPROVED' || s === 'ACTIVE' || s === 'LIVE') return HOTEL_STATUSES.APPROVED;
  if (s === 'REJECTED') return HOTEL_STATUSES.REJECTED;
  if (s === 'SUSPENDED') return HOTEL_STATUSES.SUSPENDED;
  if (s === 'NEEDS_CHANGES' || s === 'CHANGES_REQUESTED') return 'CHANGES_REQUESTED';
  return HOTEL_STATUSES.PENDING_APPROVAL;
}
