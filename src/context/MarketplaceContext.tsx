'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Hotel,
  RoomType,
  SeasonalRate,
  BlockedDateRange,
  HotelApprovalAuditEntry,
  Reservation,
  IndividualRoom,
  Review,
  TenantApplication,
  PayoutRequest,
  Destination,
  MobilityVehicle,
  DMCExperience,
  FlightRoute,
  NotificationItem,
  HotelApprovalStatus,
  PublicPlace,
  ListingCategory,
} from '@/lib/types';
import { isHotelApproved, HOTEL_STATUSES, PLATFORM_COMMISSION_PERCENT } from '@/lib/constants';
import {
  INITIAL_DESTINATIONS,
  INITIAL_HOTELS,
  INITIAL_APPROVED_LISTINGS,
  INITIAL_PUBLIC_PLACES,
  INITIAL_RESERVATIONS,
  INITIAL_ROOMS,
  INITIAL_REVIEWS,
  INITIAL_TENANT_APPLICATIONS,
  INITIAL_PAYOUTS,
  INITIAL_VEHICLES,
  INITIAL_EXPERIENCES,
  INITIAL_FLIGHTS,
  INITIAL_NOTIFICATIONS,
} from '@/lib/mockData';
import { getSupabaseClient } from '@/lib/supabase';

export interface SearchFilters {
  destination: string;
  category: 'hotels' | 'flights' | 'cars' | 'experiences' | 'holiday_rentals' | 'transport' | 'public_attractions' | 'all';
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  children: number;
  priceRange: [number, number];
  starRatings: number[];
  propertyTypes: string[];
  amenities: string[];
  sortBy: 'recommended' | 'price_low' | 'price_high' | 'rating';
}

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface MarketplaceContextType {
  destinations: Destination[];
  hotels: Hotel[];
  approvedHotels: Hotel[];
  publicPlaces: PublicPlace[];
  reservations: Reservation[];
  rooms: IndividualRoom[];
  reviews: Review[];
  applications: TenantApplication[];
  payouts: PayoutRequest[];
  vehicles: MobilityVehicle[];
  experiences: DMCExperience[];
  flights: FlightRoute[];
  notifications: NotificationItem[];
  auditLogs: HotelApprovalAuditEntry[];
  wishlist: string[];
  toggleWishlist: (hotelId: string) => void;
  isWishlisted: (hotelId: string) => boolean;
  filters: SearchFilters;
  setFilters: React.Dispatch<React.SetStateAction<SearchFilters>>;
  addHotel: (hotel: Hotel) => void;
  updateHotel: (hotel: Hotel) => void;
  deleteHotel: (hotelId: string) => void;
  submitHotelForReview: (hotel: Hotel) => void;
  updateHotelStatus: (hotelId: string, status: HotelApprovalStatus, adminFeedbackNotes?: string) => void;
  updateRoomType: (hotelId: string, room: RoomType) => void;
  addRoomType: (hotelId: string, room: Omit<RoomType, 'id'>) => void;
  deleteRoomType: (hotelId: string, roomTypeId: string) => void;
  addSeasonalRate: (hotelId: string, roomTypeId: string, rate: Omit<SeasonalRate, 'id'>) => void;
  deleteSeasonalRate: (hotelId: string, roomTypeId: string, rateId: string) => void;
  addBlockedDate: (hotelId: string, blocked: Omit<BlockedDateRange, 'id'>) => void;
  deleteBlockedDate: (hotelId: string, blockedId: string) => void;
  addPublicPlace: (place: PublicPlace) => void;
  updatePublicPlace: (place: PublicPlace) => void;
  deletePublicPlace: (placeId: string) => void;
  addDestination: (destination: Destination) => void;
  updateDestination: (destination: Destination) => void;
  createReservation: (newReservation: Omit<Reservation, 'id' | 'createdAt'>) => Reservation;
  updateReservationStatus: (reservationId: string, status: Reservation['status']) => void;
  updateRoomStatus: (roomId: string, status: IndividualRoom['status']) => void;
  updateApplicationStatus: (appId: string, status: 'approved' | 'rejected' | 'needs_changes') => void;
  updatePayoutStatus: (payoutId: string, status: PayoutRequest['status']) => void;
  markNotificationAsRead: (notificationId: string) => void;
  addNotification: (notification: Omit<NotificationItem, 'id' | 'date' | 'read'> & { read?: boolean }) => void;
  toasts: ToastMessage[];
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
}

const defaultFilters: SearchFilters = {
  destination: '',
  category: 'all',
  checkInDate: '2026-09-24',
  checkOutDate: '2026-09-28',
  adults: 2,
  children: 0,
  priceRange: [0, 5000],
  starRatings: [],
  propertyTypes: [],
  amenities: [],
  sortBy: 'recommended',
};

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

function generateUniqueToastId(): string {
  return 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);
}

function generateReservationReference(): string {
  return 'HS-' + Math.floor(10000 + Math.random() * 90000);
}

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [destinations, setDestinations] = useState<Destination[]>(INITIAL_DESTINATIONS);
  const [hotels, setHotels] = useState<Hotel[]>(INITIAL_APPROVED_LISTINGS);
  const [publicPlaces, setPublicPlaces] = useState<PublicPlace[]>(INITIAL_PUBLIC_PLACES);
  const [reservations, setReservations] = useState<Reservation[]>(INITIAL_RESERVATIONS);
  const [rooms, setRooms] = useState<IndividualRoom[]>(INITIAL_ROOMS);
  const [reviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [applications, setApplications] = useState<TenantApplication[]>(INITIAL_TENANT_APPLICATIONS);
  const [payouts, setPayouts] = useState<PayoutRequest[]>(INITIAL_PAYOUTS);
  const [vehicles] = useState<MobilityVehicle[]>(INITIAL_VEHICLES);
  const [experiences] = useState<DMCExperience[]>(INITIAL_EXPERIENCES);
  const [flights] = useState<FlightRoute[]>(INITIAL_FLIGHTS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<HotelApprovalAuditEntry[]>([]);
  const [wishlist, setWishlist] = useState<string[]>(['hotel-eko-royal', 'rental-ikoyi-villa']);
  const [filters, setFilters] = useState<SearchFilters>(defaultFilters);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const savedHotels = localStorage.getItem('hotelstay_v2_hotels');
        if (savedHotels) {
          const parsed = JSON.parse(savedHotels);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const customItems = parsed.filter((h: Hotel) => h && !INITIAL_APPROVED_LISTINGS.some((init) => init.id === h.id));
            setHotels([...INITIAL_APPROVED_LISTINGS, ...customItems]);
          }
        }

        const savedPublicPlaces = localStorage.getItem('hotelstay_v2_public_places');
        if (savedPublicPlaces) {
          const parsedPlaces = JSON.parse(savedPublicPlaces);
          if (Array.isArray(parsedPlaces) && parsedPlaces.length > 0) {
            setPublicPlaces(parsedPlaces);
          }
        }

        const savedDestinations = localStorage.getItem('hotelstay_v2_destinations');
        if (savedDestinations) setDestinations(JSON.parse(savedDestinations));

        const savedWishlist = localStorage.getItem('hotelstay_v2_wishlist');
        if (savedWishlist) setWishlist(JSON.parse(savedWishlist));

        const savedReservations = localStorage.getItem('hotelstay_v2_reservations');
        if (savedReservations) {
          const parsedRes = JSON.parse(savedReservations);
          if (Array.isArray(parsedRes)) setReservations(parsedRes);
        }

        const savedRooms = localStorage.getItem('hotelstay_v2_rooms');
        if (savedRooms) {
          const parsedRooms = JSON.parse(savedRooms);
          if (Array.isArray(parsedRooms)) setRooms(parsedRooms);
        }

        const savedNotifs = localStorage.getItem('hotelstay_v2_notifs');
        if (savedNotifs) setNotifications(JSON.parse(savedNotifs));

        const savedAudit = localStorage.getItem('hotelstay_v2_audit_logs');
        if (savedAudit) setAuditLogs(JSON.parse(savedAudit));
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Approved managed listings MUST NOT appear publicly before approval and publication
  const approvedHotels = hotels.filter((h) => isHotelApproved(h.status));

  const addPublicPlace = (place: PublicPlace) => {
    setPublicPlaces((prev) => {
      const updated = [place, ...prev.filter((p) => p.id !== place.id)];
      localStorage.setItem('hotelstay_v2_public_places', JSON.stringify(updated));
      return updated;
    });
    showToast({
      title: 'Public Attraction Curated',
      description: `${place.name} is now discoverable in search.`,
      type: 'success',
    });
  };

  const updatePublicPlace = (updatedPlace: PublicPlace) => {
    setPublicPlaces((prev) => {
      const updated = prev.map((p) => (p.id === updatedPlace.id ? updatedPlace : p));
      localStorage.setItem('hotelstay_v2_public_places', JSON.stringify(updated));
      return updated;
    });
    showToast({
      title: 'Attraction Updated',
      description: `${updatedPlace.name} details saved.`,
      type: 'info',
    });
  };

  const deletePublicPlace = (placeId: string) => {
    setPublicPlaces((prev) => {
      const updated = prev.filter((p) => p.id !== placeId);
      localStorage.setItem('hotelstay_v2_public_places', JSON.stringify(updated));
      return updated;
    });
    showToast({
      title: 'Attraction Removed',
      description: 'Public place record deleted.',
      type: 'info',
    });
  };

  const addHotel = (newHotel: Hotel) => {
    setHotels((prev) => {
      const updated = [newHotel, ...prev.filter((h) => h.id !== newHotel.id)];
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });
    if (newHotel.managerId) {
      addNotification({
        userId: newHotel.managerId,
        title: 'Property Listed & Domain Live',
        message: `${newHotel.name} is now listed in HotelStay and ready for reservations.`,
        type: 'partner_approval',
        linkUrl: `/hotel/${newHotel.slug}`,
      });
    }
    showToast({
      title: 'Property Registered',
      description: `${newHotel.name} has been added to the system.`,
      type: 'success',
    });
  };

  const updateHotel = (updatedHotel: Hotel) => {
    setHotels((prev) => {
      const updated = prev.map((h) => (h.id === updatedHotel.id ? updatedHotel : h));
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });
    showToast({
      title: 'Property Updated',
      description: `${updatedHotel.name} details were saved successfully.`,
      type: 'info',
    });
  };

  const deleteHotel = (hotelId: string) => {
    setHotels((prev) => {
      const updated = prev.filter((h) => h.id !== hotelId);
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });
    showToast({
      title: 'Hotel Removed',
      description: 'Property removed from directory.',
      type: 'info',
    });
  };

  const submitHotelForReview = (hotel: Hotel) => {
    const submittedHotel: Hotel = {
      ...hotel,
      status: HOTEL_STATUSES.PENDING_APPROVAL,
      commissionRatePercent: PLATFORM_COMMISSION_PERCENT,
      updatedAt: new Date().toISOString(),
    };
    setHotels((prev) => {
      const exists = prev.some((h) => h.id === hotel.id);
      const updated = exists ? prev.map((h) => (h.id === hotel.id ? submittedHotel : h)) : [submittedHotel, ...prev];
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });

    // Notify Super Admin
    addNotification({
      userId: 'persona-super-admin',
      title: 'New Property Submission',
      message: `${hotel.name} in ${hotel.location.city} was submitted for marketplace review.`,
      type: 'partner_approval',
      linkUrl: '/super-admin/hotels',
    });

    // Notify submitting Partner
    if (hotel.managerId) {
      addNotification({
        userId: hotel.managerId,
        title: 'Property Submission Received',
        message: `Your property "${hotel.name}" has been received and is pending Super Admin review.`,
        type: 'partner_approval',
        linkUrl: '/hotel-admin',
      });
    }

    showToast({
      title: 'Submission Received',
      description: `${hotel.name} submitted for HotelStay administrative review.`,
      type: 'success',
    });

    // Background sync to Supabase
    const client = getSupabaseClient();
    if (client) {
      client
        .from('hotels')
        .upsert({
          id: submittedHotel.id,
          name: submittedHotel.name,
          slug: submittedHotel.slug,
          city: submittedHotel.location.city,
          country: submittedHotel.location.country,
          address: submittedHotel.location.address,
          status: HOTEL_STATUSES.PENDING_APPROVAL,
        })
        .then(
          ({ error }) => {
            if (error) console.warn('[HotelStay Supabase] Background hotel sync notice:', error.message);
          },
          () => { }
        );
    }
  };

  const updateHotelStatus = (hotelId: string, status: HotelApprovalStatus, adminFeedbackNotes?: string) => {
    const targetHotel = hotels.find((h) => h.id === hotelId);
    const normalizedStatus = status.toUpperCase() === 'APPROVED' ? HOTEL_STATUSES.APPROVED : status;

    setHotels((prev) => {
      const updated = prev.map((h) => {
        if (h.id === hotelId) {
          return {
            ...h,
            status: normalizedStatus,
            adminFeedbackNotes: adminFeedbackNotes !== undefined ? adminFeedbackNotes : h.adminFeedbackNotes,
            updatedAt: new Date().toISOString(),
          };
        }
        return h;
      });
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });

    // Record in Audit Log
    const auditEntry: HotelApprovalAuditEntry = {
      id: 'audit-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6),
      hotelId,
      hotelName: targetHotel?.name || hotelId,
      action: (status.toUpperCase() as any),
      adminEmail: 'superadmin@hotelstay.com',
      notes: adminFeedbackNotes,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => {
      const updated = [auditEntry, ...prev];
      localStorage.setItem('hotelstay_v2_audit_logs', JSON.stringify(updated));
      return updated;
    });

    // Background sync to Supabase
    const client = getSupabaseClient();
    if (client) {
      client
        .from('hotels')
        .update({ status: normalizedStatus, admin_notes: adminFeedbackNotes })
        .eq('id', hotelId)
        .then(
          ({ error }) => {
            if (error) console.warn('[HotelStay Supabase] Background hotel status sync notice:', error.message);
          },
          () => { }
        );
    }

    // Notify the managing partner of the real status decision
    if (targetHotel?.managerId) {
      if (isHotelApproved(status)) {
        addNotification({
          userId: targetHotel.managerId,
          title: 'Property Approved & Published!',
          message: `Your property "${targetHotel.name}" has been approved by Super Admin and is now live for public booking!`,
          type: 'partner_approval',
          linkUrl: '/hotel-admin',
        });
      } else if (status.toUpperCase() === 'REJECTED' || status === 'rejected') {
        addNotification({
          userId: targetHotel.managerId,
          title: 'Property Review Decision: Rejected',
          message: adminFeedbackNotes
            ? `Your submission for "${targetHotel.name}" was rejected. Reason: ${adminFeedbackNotes}`
            : `Your submission for "${targetHotel.name}" was not approved at this time.`,
          type: 'partner_approval',
          linkUrl: '/hotel-admin',
        });
      } else if (status.toUpperCase() === 'SUSPENDED' || status === 'suspended') {
        addNotification({
          userId: targetHotel.managerId,
          title: 'Property Listing Suspended',
          message: adminFeedbackNotes
            ? `Listing for "${targetHotel.name}" suspended. Reason: ${adminFeedbackNotes}`
            : `Listing for "${targetHotel.name}" has been temporarily suspended by Super Admin.`,
          type: 'partner_approval',
          linkUrl: '/hotel-admin',
        });
      } else if (status === 'changes_requested' || status === 'needs_changes') {
        addNotification({
          userId: targetHotel.managerId,
          title: 'Property Changes Requested',
          message:
            adminFeedbackNotes ||
            `Changes requested for "${targetHotel.name}". Please update details and resubmit.`,
          type: 'partner_approval',
          linkUrl: '/hotel-admin',
        });
      }
    }

    showToast({
      title: `Status: ${status.toUpperCase().replace('_', ' ')}`,
      description: `${targetHotel?.name || 'Property'} is now marked as ${status}.`,
      type: isHotelApproved(status) ? 'success' : status.toLowerCase().includes('reject') ? 'error' : 'warning',
    });
  };

  // =========================================================================
  // PROPERTY MANAGEMENT SYSTEM (PMS) METHODS & DATABASE SYNCHRONISATION
  // =========================================================================
  const updateRoomType = (hotelId: string, updatedRoom: RoomType) => {
    setHotels((prev) => {
      const updated = prev.map((h) => {
        if (h.id === hotelId) {
          const updatedRooms = (h.roomTypes || []).map((r) =>
            r.id === updatedRoom.id ? updatedRoom : r
          );
          const minPrice = Math.min(...updatedRooms.map((r) => r.basePricePerNight).filter(Boolean));
          return {
            ...h,
            roomTypes: updatedRooms,
            startingPrice: minPrice !== Infinity && minPrice > 0 ? minPrice : h.startingPrice,
            updatedAt: new Date().toISOString(),
          };
        }
        return h;
      });
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });

    // Background sync to Supabase
    const client = getSupabaseClient();
    if (client) {
      client
        .from('room_types')
        .upsert({
          id: updatedRoom.id,
          hotel_id: hotelId,
          name: updatedRoom.name,
          base_price_per_night: updatedRoom.basePricePerNight,
          description: updatedRoom.description,
          max_guests: updatedRoom.maxGuests,
          size_sq_ft: updatedRoom.sizeSqFt,
          bed_type: updatedRoom.bedType,
          amenities: updatedRoom.amenities,
          images: updatedRoom.images,
        })
        .then(
          ({ error }) => {
            if (error) console.warn('[HotelStay Supabase] Room type update notice:', error.message);
          },
          () => { }
        );
    }

    showToast({
      title: 'Room Updated in PMS',
      description: `${updatedRoom.name} updated. Public website now reflects the new rate (₦${updatedRoom.basePricePerNight.toLocaleString()}/night).`,
      type: 'success',
    });
  };

  const addRoomType = (hotelId: string, newRoomData: Omit<RoomType, 'id'>) => {
    const newId = 'rt-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6);
    const newRoom: RoomType = {
      ...newRoomData,
      id: newId,
      hotelId,
    };
    setHotels((prev) => {
      const updated = prev.map((h) => {
        if (h.id === hotelId) {
          const updatedRooms = [...(h.roomTypes || []), newRoom];
          const minPrice = Math.min(...updatedRooms.map((r) => r.basePricePerNight).filter(Boolean));
          return {
            ...h,
            roomTypes: updatedRooms,
            startingPrice: minPrice !== Infinity && minPrice > 0 ? minPrice : h.startingPrice,
            updatedAt: new Date().toISOString(),
          };
        }
        return h;
      });
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });

    showToast({
      title: 'New Suite Added to PMS',
      description: `${newRoom.name} added to inventory and public catalog.`,
      type: 'success',
    });
  };

  const deleteRoomType = (hotelId: string, roomTypeId: string) => {
    setHotels((prev) => {
      const updated = prev.map((h) => {
        if (h.id === hotelId) {
          const updatedRooms = (h.roomTypes || []).filter((r) => r.id !== roomTypeId);
          return {
            ...h,
            roomTypes: updatedRooms,
            updatedAt: new Date().toISOString(),
          };
        }
        return h;
      });
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });

    showToast({
      title: 'Suite Removed',
      description: 'Room type removed from PMS inventory.',
      type: 'info',
    });
  };

  const addSeasonalRate = (hotelId: string, roomTypeId: string, rateData: Omit<SeasonalRate, 'id'>) => {
    const newRate: SeasonalRate = {
      ...rateData,
      id: 'season-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6),
    };
    setHotels((prev) => {
      const updated = prev.map((h) => {
        if (h.id === hotelId) {
          const updatedRooms = (h.roomTypes || []).map((r) => {
            if (r.id === roomTypeId) {
              return {
                ...r,
                seasonalRates: [...(r.seasonalRates || []), newRate],
              };
            }
            return r;
          });
          return {
            ...h,
            roomTypes: updatedRooms,
            seasonalRates: [...(h.seasonalRates || []), newRate],
            updatedAt: new Date().toISOString(),
          };
        }
        return h;
      });
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });

    showToast({
      title: 'Seasonal Rate Applied',
      description: `Rate of ₦${rateData.pricePerNight.toLocaleString()}/night set for ${rateData.label} (${rateData.startDate} to ${rateData.endDate}).`,
      type: 'success',
    });
  };

  const deleteSeasonalRate = (hotelId: string, roomTypeId: string, rateId: string) => {
    setHotels((prev) => {
      const updated = prev.map((h) => {
        if (h.id === hotelId) {
          const updatedRooms = (h.roomTypes || []).map((r) => {
            if (r.id === roomTypeId) {
              return {
                ...r,
                seasonalRates: (r.seasonalRates || []).filter((s) => s.id !== rateId),
              };
            }
            return r;
          });
          return {
            ...h,
            roomTypes: updatedRooms,
            seasonalRates: (h.seasonalRates || []).filter((s) => s.id !== rateId),
            updatedAt: new Date().toISOString(),
          };
        }
        return h;
      });
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });

    showToast({
      title: 'Seasonal Rate Removed',
      description: 'Special pricing override removed.',
      type: 'info',
    });
  };

  const addBlockedDate = (hotelId: string, blockedData: Omit<BlockedDateRange, 'id'>) => {
    const newBlocked: BlockedDateRange = {
      ...blockedData,
      id: 'block-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6),
      createdAt: new Date().toISOString(),
    };
    setHotels((prev) => {
      const updated = prev.map((h) => {
        if (h.id === hotelId) {
          const updatedRooms = (h.roomTypes || []).map((r) => {
            if (!blockedData.roomTypeId || r.id === blockedData.roomTypeId) {
              return {
                ...r,
                blockedDates: [...(r.blockedDates || []), newBlocked],
              };
            }
            return r;
          });
          return {
            ...h,
            roomTypes: updatedRooms,
            blockedDates: [...(h.blockedDates || []), newBlocked],
            updatedAt: new Date().toISOString(),
          };
        }
        return h;
      });
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });

    showToast({
      title: 'Dates Blocked in PMS',
      description: `Inventory blocked from ${blockedData.startDate} to ${blockedData.endDate} (${blockedData.reason}). Users cannot book these dates.`,
      type: 'warning',
    });
  };

  const deleteBlockedDate = (hotelId: string, blockedId: string) => {
    setHotels((prev) => {
      const updated = prev.map((h) => {
        if (h.id === hotelId) {
          const updatedRooms = (h.roomTypes || []).map((r) => ({
            ...r,
            blockedDates: (r.blockedDates || []).filter((b) => b.id !== blockedId),
          }));
          return {
            ...h,
            roomTypes: updatedRooms,
            blockedDates: (h.blockedDates || []).filter((b) => b.id !== blockedId),
            updatedAt: new Date().toISOString(),
          };
        }
        return h;
      });
      localStorage.setItem('hotelstay_v2_hotels', JSON.stringify(updated));
      return updated;
    });

    showToast({
      title: 'Block Lifted',
      description: 'Room availability restored for booking.',
      type: 'info',
    });
  };

  const addDestination = (destination: Destination) => {
    setDestinations((prev) => {
      const updated = [...prev, destination];
      localStorage.setItem('hotelstay_v2_destinations', JSON.stringify(updated));
      return updated;
    });
    showToast({
      title: 'Destination Added',
      description: `${destination.city}, ${destination.country} added to the travel catalog.`,
      type: 'success',
    });
  };

  const updateDestination = (destination: Destination) => {
    setDestinations((prev) => {
      const updated = prev.map((d) => (d.id === destination.id ? destination : d));
      localStorage.setItem('hotelstay_v2_destinations', JSON.stringify(updated));
      return updated;
    });
    showToast({
      title: 'Destination Updated',
      description: `${destination.city} details saved.`,
      type: 'info',
    });
  };

  const toggleWishlist = (hotelId: string) => {
    setWishlist((prev) => {
      const next = prev.includes(hotelId) ? prev.filter((id) => id !== hotelId) : [...prev, hotelId];
      localStorage.setItem('hotelstay_v2_wishlist', JSON.stringify(next));
      return next;
    });
  };

  const isWishlisted = (hotelId: string) => wishlist.includes(hotelId);

  const showToast = ({ title, description, type }: Omit<ToastMessage, 'id'>) => {
    const id = generateUniqueToastId();
    setToasts((prev) => [...prev, { id, title, description, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const createReservation = (newReservationData: Omit<Reservation, 'id' | 'createdAt'>): Reservation => {
    const randomCode = generateReservationReference();
    const newReservation: Reservation = {
      ...newReservationData,
      id: randomCode,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };

    setReservations((prev) => {
      const updated = [newReservation, ...prev];
      localStorage.setItem('hotelstay_v2_reservations', JSON.stringify(updated));
      return updated;
    });

    addNotification({
      userId: newReservation.guestId,
      title: `Booking Confirmed (${newReservation.id})`,
      message: `Your stay at ${newReservation.hotelName} is confirmed for ${newReservation.checkInDate}.`,
      type: 'booking',
      linkUrl: '/guest?tab=upcoming',
    });

    showToast({
      title: 'Reservation Confirmed',
      description: `Your stay at ${newReservation.hotelName} is booked. Reference: ${newReservation.id}`,
      type: 'success',
    });

    // Background asynchronous sync to Supabase (non-blocking)
    const client = getSupabaseClient();
    if (client) {
      client
        .from('reservations')
        .insert({
          id: newReservation.id,
          hotel_id: newReservation.hotelId,
          room_type_id: newReservation.roomTypeId,
          guest_id: newReservation.guestId,
          guest_name: newReservation.guestName,
          guest_email: newReservation.guestEmail,
          guest_phone: newReservation.guestPhone,
          check_in_date: newReservation.checkInDate,
          check_out_date: newReservation.checkOutDate,
          nights_count: newReservation.nightsCount,
          total_amount: newReservation.totalAmount,
          status: newReservation.status,
          payment_status: newReservation.paymentStatus,
        })
        .then(
          ({ error }) => {
            if (error) console.warn('[HotelStay Supabase] Background reservation write notice:', error.message);
          },
          () => { }
        );
    }

    return newReservation;
  };

  const updateReservationStatus = (reservationId: string, status: Reservation['status']) => {
    setReservations((prev) => {
      const updated = prev.map((r) => (r.id === reservationId ? { ...r, status } : r));
      localStorage.setItem('hotelstay_v2_reservations', JSON.stringify(updated));
      return updated;
    });

    // Background sync to Supabase
    const client = getSupabaseClient();
    if (client) {
      client
        .from('reservations')
        .update({ status })
        .eq('id', reservationId)
        .then(
          ({ error }) => {
            if (error) console.warn('[HotelStay Supabase] Reservation status sync notice:', error.message);
          },
          () => { }
        );
    }

    showToast({
      title: 'Status Updated',
      description: `Reservation ${reservationId} is now marked as ${status.replace('_', ' ')}.`,
      type: 'info',
    });
  };

  const updateRoomStatus = (roomId: string, status: IndividualRoom['status']) => {
    setRooms((prev) => {
      const updated = prev.map((room) => (room.id === roomId ? { ...room, status } : room));
      localStorage.setItem('hotelstay_v2_rooms', JSON.stringify(updated));
      return updated;
    });
    showToast({
      title: 'Room Status Updated',
      description: `Room updated to ${status.toUpperCase()}`,
      type: 'info',
    });
  };

  const updateApplicationStatus = (appId: string, status: 'approved' | 'rejected' | 'needs_changes') => {
    setApplications((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
    showToast({
      title: `Application ${status === 'approved' ? 'Approved' : status === 'needs_changes' ? 'Requested Changes' : 'Rejected'}`,
      description: `Tenant onboarding application has been updated.`,
      type: status === 'approved' ? 'success' : 'warning',
    });
  };

  const updatePayoutStatus = (payoutId: string, status: PayoutRequest['status']) => {
    setPayouts((prev) => prev.map((p) => (p.id === payoutId ? { ...p, status } : p)));
    showToast({
      title: `Payout ${status.toUpperCase()}`,
      description: `Disbursement batch updated successfully.`,
      type: 'success',
    });
  };

  const markNotificationAsRead = (notificationId: string) => {
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n));
      localStorage.setItem('hotelstay_v2_notifs', JSON.stringify(updated));
      return updated;
    });
  };

  const addNotification = (notification: Omit<NotificationItem, 'id' | 'date' | 'read'> & { read?: boolean }) => {
    const newItem: NotificationItem = {
      userId: notification.userId,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      linkUrl: notification.linkUrl,
      read: notification.read ?? false,
      id: 'notif-' + Math.random().toString(36).substring(2, 9),
      date: 'Just now',
    };
    setNotifications((prev) => {
      const updated = [newItem, ...prev];
      localStorage.setItem('hotelstay_v2_notifs', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <MarketplaceContext.Provider
      value={{
        destinations,
        hotels,
        approvedHotels,
        publicPlaces,
        reservations,
        rooms,
        reviews,
        applications,
        payouts,
        vehicles,
        experiences,
        flights,
        notifications,
        auditLogs,
        wishlist,
        toggleWishlist,
        isWishlisted,
        filters,
        setFilters,
        addHotel,
        updateHotel,
        deleteHotel,
        submitHotelForReview,
        updateHotelStatus,
        updateRoomType,
        addRoomType,
        deleteRoomType,
        addSeasonalRate,
        deleteSeasonalRate,
        addBlockedDate,
        deleteBlockedDate,
        addPublicPlace,
        updatePublicPlace,
        deletePublicPlace,
        addDestination,
        updateDestination,
        createReservation,
        updateReservationStatus,
        updateRoomStatus,
        updateApplicationStatus,
        updatePayoutStatus,
        markNotificationAsRead,
        addNotification,
        toasts,
        showToast,
        removeToast,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const context = useContext(MarketplaceContext);
  if (!context) {
    throw new Error('useMarketplace must be used within a MarketplaceProvider');
  }
  return context;
}
