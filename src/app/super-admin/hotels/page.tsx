'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useMarketplace } from '@/context/MarketplaceContext';
import { useAuth } from '@/context/AuthContext';
import { Hotel, HotelApprovalStatus } from '@/lib/types';
import { HOTEL_STATUSES, isHotelApproved, isHotelPendingApproval } from '@/lib/constants';
import {
  Building2,
  Star,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ExternalLink,
  Eye,
  Check,
  X,
  FileText,
  Clock,
  Shield,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Sparkles,
  BedDouble,
  DollarSign,
  AlertCircle,
  History,
} from 'lucide-react';

export default function SuperAdminHotelsPage() {
  const { hotels, updateHotelStatus, auditLogs, showToast } = useMarketplace();
  const { setPersona } = useAuth();

  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [inspectingHotel, setInspectingHotel] = useState<Hotel | null>(null);

  // Action Dialog States
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [changesModalOpen, setChangesModalOpen] = useState(false);
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [activeHotelForAction, setActiveHotelForAction] = useState<Hotel | null>(null);

  const pendingHotels = hotels.filter((h) => isHotelPendingApproval(h.status));

  const filteredHotels = hotels.filter((h) => {
    if (selectedStatusFilter === 'all') return true;
    if (selectedStatusFilter === 'pending') return isHotelPendingApproval(h.status);
    if (selectedStatusFilter === 'approved') return isHotelApproved(h.status);
    if (selectedStatusFilter === 'rejected') return h.status.toLowerCase().includes('reject');
    if (selectedStatusFilter === 'suspended') return h.status.toLowerCase().includes('suspend');
    return h.status === selectedStatusFilter;
  });

  const handleApprove = (hotel: Hotel) => {
    updateHotelStatus(hotel.id, HOTEL_STATUSES.APPROVED, 'Hotel verified and approved for public marketplace discovery.');
    showToast({
      title: 'Property Approved & Published!',
      description: `"${hotel.name}" is now live on HotelStay Discover and accepts reservations.`,
      type: 'success',
    });
    if (inspectingHotel?.id === hotel.id) {
      setInspectingHotel(null);
    }
  };

  const handleOpenRejectModal = (hotel: Hotel) => {
    setActiveHotelForAction(hotel);
    setFeedbackNotes('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = () => {
    if (!activeHotelForAction) return;
    updateHotelStatus(activeHotelForAction.id, HOTEL_STATUSES.REJECTED, feedbackNotes || 'Does not meet current luxury criteria.');
    setRejectModalOpen(false);
    if (inspectingHotel?.id === activeHotelForAction.id) {
      setInspectingHotel(null);
    }
  };

  const handleOpenChangesModal = (hotel: Hotel) => {
    setActiveHotelForAction(hotel);
    setFeedbackNotes('');
    setChangesModalOpen(true);
  };

  const handleConfirmChanges = () => {
    if (!activeHotelForAction) return;
    updateHotelStatus(
      activeHotelForAction.id,
      'changes_requested',
      feedbackNotes || 'Please upload high-resolution suite photos and complete check-in policies.'
    );
    setChangesModalOpen(false);
    if (inspectingHotel?.id === activeHotelForAction.id) {
      setInspectingHotel(null);
    }
  };

  const handleSuspend = (hotel: Hotel) => {
    updateHotelStatus(hotel.id, HOTEL_STATUSES.SUSPENDED, 'Listing temporarily suspended by Super Admin.');
    showToast({
      title: 'Property Suspended',
      description: `"${hotel.name}" has been taken down from public search and booking.`,
      type: 'warning',
    });
  };

  const getStatusBadge = (status: string) => {
    if (isHotelApproved(status)) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
          APPROVED
        </span>
      );
    }
    if (isHotelPendingApproval(status)) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800">
          <Clock className="w-3 h-3 text-amber-400" />
          PENDING APPROVAL
        </span>
      );
    }
    if (status.toLowerCase().includes('reject')) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800">
          <XCircle className="w-3 h-3 text-rose-400" />
          REJECTED
        </span>
      );
    }
    if (status.toLowerCase().includes('suspend')) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-stone-800 text-stone-300 border border-stone-700">
          <AlertTriangle className="w-3 h-3 text-stone-400" />
          SUSPENDED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-800">
        CHANGES REQUESTED
      </span>
    );
  };

  return (
    <main className="p-6 sm:p-10 space-y-8 max-w-7xl">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-800 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-widest font-bold text-amber-400">
              Super Admin Gateway
            </span>
            {pendingHotels.length > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
                {pendingHotels.length} Awaiting Verification
              </span>
            )}
          </div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white mt-1">
            Hotel Onboarding & Approval Workflow
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Strict editorial governance. Only hotels with APPROVED status are published on HotelStay Discover and open for guest reservations.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { id: 'all', label: `All (${hotels.length})` },
            { id: 'pending', label: `Pending (${pendingHotels.length})` },
            { id: 'approved', label: 'Approved' },
            { id: 'rejected', label: 'Rejected' },
            { id: 'suspended', label: 'Suspended' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setSelectedStatusFilter(item.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                selectedStatusFilter === item.id
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-md'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* HOTELS DATA TABLE */}
      {filteredHotels.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
          <Building2 className="w-10 h-10 text-amber-400 mx-auto opacity-70" />
          <h3 className="text-lg font-bold text-white">No Hotels Found</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            No hotel properties match the current status filter. Newly onboarded hotels will appear here in PENDING APPROVAL status.
          </p>
        </div>
      ) : (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-4 px-6 font-semibold">Hotel Property</th>
                  <th className="py-4 px-6 font-semibold">Location</th>
                  <th className="py-4 px-6 font-semibold">Suites & Inventory</th>
                  <th className="py-4 px-6 font-semibold">Base Rate</th>
                  <th className="py-4 px-6 font-semibold">Commission</th>
                  <th className="py-4 px-6 font-semibold">Approval Status</th>
                  <th className="py-4 px-6 font-semibold text-right">Super Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredHotels.map((h) => {
                  const isApproved = isHotelApproved(h.status);
                  const isPending = isHotelPendingApproval(h.status);

                  return (
                    <tr key={h.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-editorial text-sm font-bold text-white flex items-center gap-2">
                          <span>{h.name}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-amber-300 font-mono">
                            {h.luxuryTier || 'Luxury'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          /hotels/{h.slug}
                        </div>
                      </td>
                      <td className="py-4 px-6 font-medium">
                        {h.location.city}, {h.location.country}
                      </td>
                      <td className="py-4 px-6 font-mono text-slate-300">
                        {h.roomTypes?.length || 1} suite categories
                      </td>
                      <td className="py-4 px-6 font-mono font-bold text-white">
                        {h.currencySymbol || '₦'}{h.startingPrice?.toLocaleString()} / night
                      </td>
                      <td className="py-4 px-6 font-mono text-amber-400 font-bold">
                        {h.commissionRatePercent || 15}%
                      </td>
                      <td className="py-4 px-6">
                        {getStatusBadge(h.status)}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Full Inspection Button */}
                          <button
                            onClick={() => setInspectingHotel(h)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-amber-400" />
                            <span>Review Dossier</span>
                          </button>

                          {/* Quick Approve if Pending */}
                          {isPending && (
                            <button
                              onClick={() => handleApprove(h)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-sm"
                            >
                              Approve
                            </button>
                          )}

                          {/* Quick Suspend if Active */}
                          {isApproved && (
                            <button
                              onClick={() => handleSuspend(h)}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950 hover:text-rose-300 text-slate-400 text-xs font-semibold transition-colors cursor-pointer"
                              title="Suspend Listing"
                            >
                              Suspend
                            </button>
                          )}

                          {/* Impersonate PMS */}
                          <button
                            onClick={() => {
                              setPersona(h.id);
                              window.location.href = '/hotel-admin';
                            }}
                            className="text-xs text-slate-400 hover:text-white underline font-semibold ml-1 cursor-pointer"
                          >
                            PMS
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          AUDIT LOG: SUPER ADMIN APPROVAL ACTIONS
          ========================================================================= */}
      {auditLogs && auditLogs.length > 0 && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-amber-400" />
            <h3 className="font-editorial text-lg font-bold text-white">
              Super Admin Approval Audit Trail
            </h3>
          </div>
          <div className="divide-y divide-slate-800/60 max-h-56 overflow-y-auto text-xs text-slate-300">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-amber-400 font-bold">{log.action}</span>
                  <span className="text-white font-semibold">{log.hotelName}</span>
                  {log.notes && <span className="text-slate-400 italic font-mono text-[11px]">— {log.notes}</span>}
                </div>
                <div className="text-slate-500 font-mono text-[10px] shrink-0">
                  {new Date(log.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          FULL INSPECTION & APPROVAL DOSSIER MODAL
          ========================================================================= */}
      {inspectingHotel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-4xl w-full max-h-[92vh] overflow-y-auto space-y-6 shadow-2xl border border-slate-700 text-slate-200">
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-amber-400">
                    Onboarding Verification Dossier
                  </span>
                  {getStatusBadge(inspectingHotel.status)}
                </div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white mt-1">
                  {inspectingHotel.name}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {inspectingHotel.location.address}, {inspectingHotel.location.city}, {inspectingHotel.location.country}
                </p>
              </div>

              <button
                onClick={() => setInspectingHotel(null)}
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Photos Strip */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Property Visuals & Photography ({inspectingHotel.galleryImages?.length || 1} images)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="relative h-28 rounded-xl overflow-hidden border border-slate-700">
                  <Image
                    src={inspectingHotel.heroImage}
                    alt="Hero"
                    fill
                    className="object-cover"
                  />
                  <span className="absolute bottom-1 left-1 bg-black/80 text-[9px] px-1.5 py-0.5 rounded text-white">Hero</span>
                </div>
                {(inspectingHotel.galleryImages || []).slice(0, 3).map((img, i) => (
                  <div key={i} className="relative h-28 rounded-xl overflow-hidden border border-slate-700">
                    <Image src={img} alt={`Gallery ${i}`} fill className="object-cover" />
                  </div>
                ))}
              </div>
            </div>

            {/* General Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Tier & Category</span>
                <span className="text-white font-bold">{inspectingHotel.luxuryTier || 'Boutique'}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Base Price Per Night</span>
                <span className="text-amber-400 font-bold">{inspectingHotel.currencySymbol || '₦'}{inspectingHotel.startingPrice?.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Platform Commission</span>
                <span className="text-white font-bold">{inspectingHotel.commissionRatePercent || 15}%</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Contact Email</span>
                <span className="text-slate-200">{inspectingHotel.contactEmail}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Contact Phone</span>
                <span className="text-slate-200">{inspectingHotel.contactPhone}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Check-in / Check-out</span>
                <span className="text-slate-200">{inspectingHotel.policies?.checkInTime} / {inspectingHotel.policies?.checkOutTime}</span>
              </div>
            </div>

            {/* Editorial Description */}
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Public Narrative & Tagline
              </h4>
              <p className="text-xs italic text-amber-300">"{inspectingHotel.tagline}"</p>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
                {inspectingHotel.description}
              </p>
            </div>

            {/* Room Suites Breakdown */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Configured Room Types & Inventory ({inspectingHotel.roomTypes?.length || 0})
              </h4>
              <div className="space-y-2">
                {(inspectingHotel.roomTypes || []).map((room) => (
                  <div
                    key={room.id}
                    className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-white flex items-center gap-2">
                        <span>{room.name}</span>
                        <span className="text-slate-400 text-[11px]">({room.bedType} · max {room.maxGuests} guests)</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{room.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-sm font-bold text-emerald-400 block">
                        {inspectingHotel.currencySymbol || '₦'}{room.basePricePerNight?.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-500">{room.availableCount || 5} units</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Link
                  href={`/hotels/${inspectingHotel.slug}`}
                  target="_blank"
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                  <span>Preview Public Page</span>
                </Link>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() => handleOpenChangesModal(inspectingHotel)}
                  className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-colors cursor-pointer"
                >
                  Request Changes
                </button>
                <button
                  onClick={() => handleOpenRejectModal(inspectingHotel)}
                  className="px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-bold transition-colors cursor-pointer"
                >
                  Reject Property
                </button>
                <button
                  onClick={() => handleApprove(inspectingHotel)}
                  className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors shadow-lg cursor-pointer"
                >
                  ✓ Approve & Publish Live
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REJECTION REASON MODAL */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-slate-900 rounded-3xl p-6 max-w-md w-full space-y-4 border border-rose-800 shadow-2xl text-slate-200">
            <div className="flex items-center gap-2 text-rose-400">
              <XCircle className="w-5 h-5" />
              <h3 className="font-bold text-lg text-white">Reject Property Onboarding</h3>
            </div>
            <p className="text-xs text-slate-400">
              Provide a clear reason for rejecting "{activeHotelForAction?.name}". This explanation will be sent to the hotel manager.
            </p>
            <textarea
              rows={3}
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
              placeholder="e.g. Unverified business documentation or imagery did not meet luxury marketplace criteria..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold uppercase tracking-wider"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REQUEST CHANGES MODAL */}
      {changesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-slate-900 rounded-3xl p-6 max-w-md w-full space-y-4 border border-amber-800 shadow-2xl text-slate-200">
            <div className="flex items-center gap-2 text-amber-400">
              <AlertCircle className="w-5 h-5" />
              <h3 className="font-bold text-lg text-white">Request Corrections from Manager</h3>
            </div>
            <p className="text-xs text-slate-400">
              Specify what corrections or additional information "{activeHotelForAction?.name}" must provide before approval.
            </p>
            <textarea
              rows={3}
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
              placeholder="e.g. Please upload high-resolution photos for the Executive Suite and verify front desk contact number..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setChangesModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmChanges}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider"
              >
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
