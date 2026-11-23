export type UserRole = 'guest' | 'hotel_owner' | 'hotel_manager' | 'front_desk' | 'housekeeping' | 'super_admin';

export type ListingCategory =
  | 'hotels'
  | 'holiday_rentals'
  | 'transport'
  | 'tours_experiences'
  | 'other_hospitality'
  | 'public_attractions';

export type HotelApprovalStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'pending_review'
  | 'approved'
  | 'needs_changes'
  | 'changes_requested'
  | 'rejected'
  | 'suspended'
  | 'active'
  | 'live'
  | 'pending';

export interface SeasonalRate {
  id: string;
  label: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  pricePerNight: number;
}

export interface BlockedDateRange {
  id: string;
  roomTypeId?: string;
  roomId?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
  createdAt?: string;
}

export interface HotelApprovalAuditEntry {
  id: string;
  hotelId: string;
  hotelName: string;
  action: 'APPROVED' | 'REJECTED' | 'SUSPENDED' | 'CHANGES_REQUESTED';
  adminEmail: string;
  notes?: string;
  timestamp: string;
}

export interface Amenity {
  id: string;
  name: string;
  icon: string;
  category: 'wellness' | 'dining' | 'comfort' | 'services' | 'activities';
}

export interface RoomType {
  id: string;
  hotelId: string;
  name: string;
  slug: string;
  description: string;
  sizeSqFt: number;
  bedType: string;
  maxGuests: number;
  view?: string;
  basePricePerNight: number;
  images: string[];
  amenities: string[];
  cancellationPolicy?: string;
  mealPlan?: string;
  availableCount: number;
  seasonalRates?: SeasonalRate[];
  blockedDates?: BlockedDateRange[];
}

export interface IndividualRoom {
  id: string;
  hotelId: string;
  roomNumber: string;
  roomTypeId: string;
  roomTypeName: string;
  floor: number;
  status: 'available' | 'occupied' | 'reserved' | 'cleaning' | 'maintenance' | 'out_of_service';
  currentGuestName?: string;
  currentReservationId?: string;
  lastCleaned?: string;
  notes?: string;
}

export interface Review {
  id: string;
  hotelId: string;
  authorName: string;
  authorLocation: string;
  authorAvatar?: string;
  rating: number;
  subRatings: {
    cleanliness: number;
    comfort: number;
    location: number;
    service: number;
    value: number;
  };
  date: string;
  title: string;
  comment: string;
  verifiedBooking: boolean;
  hotelResponse?: {
    date: string;
    text: string;
  };
}

export interface HotelPolicy {
  checkInTime: string;
  checkOutTime: string;
  cancellationDeadlineHours: number;
  cancellationFeePercent: number;
  petPolicy: string;
  smokingPolicy: string;
  childPolicy: string;
}

export type LuxuryTier =
  | 'Boutique'
  | '5-Star Luxury'
  | 'Ocean Resort'
  | 'Heritage Chateau'
  | 'Guesthouse'
  | 'Beachfront Villa'
  | 'Bed & Breakfast'
  | 'Resort & Spa';

export interface CategoryDetails {
  // Holiday Rentals
  propertyType?: string;
  bedroomsCount?: number;
  bathroomsCount?: number;
  maxCapacity?: number;
  minimumStayNights?: number;
  nightlyRate?: number;

  // Transport
  vehicleType?: string;
  passengerCapacity?: number;
  luggageCapacity?: number;
  driverOption?: 'self_drive' | 'with_driver' | 'both';
  dailyRate?: number;
  hourlyRate?: number;
  serviceAreas?: string[];

  // Tours & Experiences
  durationHours?: number;
  groupSizeLimit?: number;
  includedServices?: string[];
  pricePerPerson?: number;
  meetingPoint?: string;
  scheduleDays?: string[];
}

export interface PublicPlace {
  id: string;
  slug: string;
  name: string;
  category: 'landmark' | 'beach' | 'museum' | 'park' | 'cultural' | 'nature' | 'market';
  description: string;
  location: {
    city: string;
    country: string;
    address: string;
    latitude?: number;
    longitude?: number;
  };
  heroImage: string;
  galleryImages: string[];
  facilities: string[];
  visitorInfo: {
    openingHours?: string;
    entryFee?: string;
    bestTimeToVisit?: string;
    contactPhone?: string;
    website?: string;
  };
  verificationStatus: 'verified' | 'unverified';
  verificationSource?: string;
  isBookable: boolean;
  createdAt: string;
}

export interface Hotel {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category?: ListingCategory;
  categoryDetails?: CategoryDetails;
  managerId?: string;
  managerEmail?: string;
  destinationId?: string;
  location: {
    city: string;
    country: string;
    address: string;
    latitude: number;
    longitude: number;
    neighborhoodDescription: string;
  };
  starRating: number;
  guestRating: number;
  reviewCount: number;
  heroImage: string;
  galleryImages: string[];
  categorizedPhotos?: {
    cover: string;
    exterior: string[];
    lobby: string[];
    rooms: string[];
    dining: string[];
    pool: string[];
    facilities: string[];
  };
  startingPrice: number;
  currency: string;
  currencySymbol: string;
  featured: boolean;
  luxuryTier: LuxuryTier;
  amenities: string[];
  roomTypes: RoomType[];
  policies: HotelPolicy;
  contactEmail: string;
  contactPhone: string;
  website?: string;
  brandColors?: {
    primary: string;
    accent: string;
  };
  status: HotelApprovalStatus;
  adminFeedbackNotes?: string;
  commissionRatePercent: number;
  subscriptionPlan: 'starter' | 'pro' | 'enterprise';
  seasonalRates?: SeasonalRate[];
  blockedDates?: BlockedDateRange[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Reservation {
  id: string;
  hotelId: string;
  hotelName: string;
  hotelCity: string;
  hotelImage: string;
  roomTypeId: string;
  roomTypeName: string;
  roomNumber?: string;
  guestId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkInDate: string;
  checkOutDate: string;
  nightsCount: number;
  guestsCount: {
    adults: number;
    children: number;
  };
  basePrice: number;
  taxesAndFees: number;
  extrasTotal: number;
  discountAmount: number;
  totalAmount: number;
  status: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'pending';
  paymentStatus: 'paid' | 'pending' | 'refunded' | 'partially_refunded';
  bookingSource: 'Marketplace' | 'Direct Website' | 'Corporate' | 'Concierge';
  specialRequests?: string;
  selectedExtras?: {
    name: string;
    price: number;
  }[];
  paymentReference?: string;
  paystackTransactionId?: string;
  paidAt?: string;
  currency?: string;
  paymentChannel?: string;
  createdAt: string;
}

export interface GuestProfile {
  id: string;
  hotelId?: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  totalStays: number;
  lifetimeSpend: number;
  vipStatus: boolean;
  preferences: string[];
  internalStaffNotes?: string;
  lastStayDate?: string;
}

export interface StaffMember {
  id: string;
  hotelId: string;
  fullName: string;
  email: string;
  role: 'Owner' | 'General Manager' | 'Front Desk' | 'Housekeeping' | 'Accountant';
  phone: string;
  status: 'active' | 'invited' | 'inactive';
  lastActive: string;
}

export interface HousekeepingTask {
  id: string;
  hotelId: string;
  roomNumber: string;
  taskType: 'Full Turnover' | 'Daily Refresh' | 'Deep Clean' | 'Inspection';
  assignedTo: string;
  priority: 'High' | 'Normal' | 'Urgent';
  status: 'pending' | 'in_progress' | 'completed';
  dueDate: string;
  notes?: string;
}

export interface TenantApplication {
  id: string;
  hotelName: string;
  applicantName: string;
  applicantEmail: string;
  location: string;
  roomsCount: number;
  starRatingProposed: number;
  requestedTier: 'starter' | 'pro' | 'enterprise';
  status: 'pending' | 'approved' | 'rejected' | 'needs_changes';
  submittedAt: string;
  notes?: string;
}

export interface PayoutRequest {
  id: string;
  hotelId: string;
  hotelName: string;
  amount: number;
  currency: string;
  period: string;
  status: 'pending' | 'approved' | 'processed' | 'rejected';
  bankAccountLast4: string;
  requestedAt: string;
}

export interface Destination {
  id: string;
  slug: string;
  city: string;
  country: string;
  region?: string;
  headline: string;
  description: string;
  heroImage: string;
  galleryImages: string[];
  attractions: string[];
  travelTips?: string[];
  featured: boolean;
  climate?: string;
  bestTimeToVisit?: string;
}

export interface MobilityVehicle {
  id: string;
  name: string;
  category: 'SUV' | 'Luxury Sedan' | 'Executive Van' | 'Armored / VIP' | 'Convertible';
  passengers: number;
  luggage: number;
  transmission: 'Automatic' | 'Manual';
  pricePerDay: number;
  priceWithDriverPerHour?: number;
  image: string;
  features: string[];
  availableCities: string[];
}

export interface DMCExperience {
  id: string;
  title: string;
  slug: string;
  category: 'Tours' | 'Vacation Packages' | 'Honeymoon Packages' | 'Events';
  destinationCity: string;
  destinationCountry: string;
  durationDays: number;
  pricePerPerson: number;
  heroImage: string;
  galleryImages: string[];
  highlights: string[];
  includedServices: string[];
  description: string;
  groupSizeLimit?: number;
}

export interface FlightRoute {
  id: string;
  fromCity: string;
  fromCode: string;
  toCity: string;
  toCode: string;
  airline: string;
  duration: string;
  indicativePrice: number;
  cabinClasses: string[];
  direct: boolean;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'booking' | 'payment' | 'partner_approval' | 'system' | 'promotion' | 'review';
  date: string;
  read: boolean;
  linkUrl?: string;
}
