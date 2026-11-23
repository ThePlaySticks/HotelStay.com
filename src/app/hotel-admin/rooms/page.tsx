'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { useMarketplace } from '@/context/MarketplaceContext';
import { RoomType, IndividualRoom, SeasonalRate, BlockedDateRange } from '@/lib/types';
import {
  BedDouble,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Brush,
  Wrench,
  ShieldAlert,
  Plus,
  Edit2,
  Calendar,
  DollarSign,
  Trash2,
  Sliders,
  Check,
  X,
  Layers,
  Sparkles,
  Info,
  CalendarRange,
} from 'lucide-react';

export default function RoomsManagementPage() {
  const { currentPersona } = useAuth();
  const {
    hotels,
    rooms,
    updateRoomStatus,
    updateRoomType,
    addRoomType,
    deleteRoomType,
    addSeasonalRate,
    deleteSeasonalRate,
    addBlockedDate,
    deleteBlockedDate,
    showToast,
  } = useMarketplace();

  const currentHotelId = currentPersona.hotelId || 'hotel-azure';
  const currentHotel = hotels.find((h) => h.id === currentHotelId) || hotels[0] || null;
  const tenantRooms = rooms.filter((r) => r.hotelId === currentHotelId);
  const roomTypes = currentHotel?.roomTypes || [];

  const [activeTab, setActiveTab] = useState<'types' | 'physical'>('types');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modals state
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomType | null>(null);
  const [seasonalModalRoom, setSeasonalModalRoom] = useState<RoomType | null>(null);
  const [blockModalRoom, setBlockModalRoom] = useState<RoomType | null>(null);

  // Add/Edit Form State
  const [roomName, setRoomName] = useState('');
  const [roomDesc, setRoomDesc] = useState('');
  const [bedType, setBedType] = useState('King Bed');
  const [maxGuests, setMaxGuests] = useState(2);
  const [sizeSqFt, setSizeSqFt] = useState(450);
  const [basePrice, setBasePrice] = useState(85000);
  const [availableCount, setAvailableCount] = useState(5);
  const [imageUrl, setImageUrl] = useState('https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80');
  const [amenityInput, setAmenityInput] = useState('Ocean View, High-Speed WiFi, Mini Bar, Marble Bath');

  // Seasonal Form State
  const [seasonLabel, setSeasonLabel] = useState('Peak Holiday Season');
  const [seasonStart, setSeasonStart] = useState('2026-12-15');
  const [seasonEnd, setSeasonEnd] = useState('2027-01-05');
  const [seasonPrice, setSeasonPrice] = useState(120000);

  // Block Dates Form State
  const [blockStart, setBlockStart] = useState('2026-10-01');
  const [blockEnd, setBlockEnd] = useState('2026-10-05');
  const [blockReason, setBlockReason] = useState('HVAC Maintenance & Deep Sanitization');

  const filteredPhysicalRooms = tenantRooms.filter(
    (r) => statusFilter === 'all' || r.status === statusFilter
  );

  const STATUS_STYLES = {
    available: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', icon: CheckCircle2, label: 'Available (Clean)' },
    occupied: { bg: 'bg-blue-50 text-blue-800 border-blue-200', icon: BedDouble, label: 'Occupied' },
    reserved: { bg: 'bg-purple-50 text-purple-800 border-purple-200', icon: Clock, label: 'Reserved' },
    cleaning: { bg: 'bg-amber-50 text-amber-800 border-amber-200', icon: Brush, label: 'Cleaning in Progress' },
    maintenance: { bg: 'bg-rose-50 text-rose-800 border-rose-200', icon: Wrench, label: 'Under Maintenance' },
    out_of_service: { bg: 'bg-stone-100 text-stone-700 border-stone-300', icon: ShieldAlert, label: 'Out of Service' },
  };

  const handleOpenAddModal = () => {
    setRoomName('');
    setRoomDesc('');
    setBedType('King Bed');
    setMaxGuests(2);
    setSizeSqFt(450);
    setBasePrice(currentHotel?.currency === 'NGN' ? 95000 : 250);
    setAvailableCount(5);
    setImageUrl('https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80');
    setAmenityInput('High-Speed WiFi, Mini Bar, Marble Bath, 24/7 Butler');
    setShowAddRoomModal(true);
  };

  const handleOpenEditModal = (room: RoomType) => {
    setEditingRoom(room);
    setRoomName(room.name);
    setRoomDesc(room.description || '');
    setBedType(room.bedType || 'King Bed');
    setMaxGuests(room.maxGuests || 2);
    setSizeSqFt(room.sizeSqFt || 450);
    setBasePrice(room.basePricePerNight);
    setAvailableCount(room.availableCount || 5);
    setImageUrl(room.images[0] || '');
    setAmenityInput((room.amenities || []).join(', '));
  };

  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentHotel) return;

    const parsedAmenities = amenityInput
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    if (editingRoom) {
      const updated: RoomType = {
        ...editingRoom,
        name: roomName,
        description: roomDesc,
        bedType,
        maxGuests: Number(maxGuests),
        sizeSqFt: Number(sizeSqFt),
        basePricePerNight: Number(basePrice),
        availableCount: Number(availableCount),
        images: imageUrl ? [imageUrl] : editingRoom.images,
        amenities: parsedAmenities.length > 0 ? parsedAmenities : editingRoom.amenities,
      };
      updateRoomType(currentHotel.id, updated);
      setEditingRoom(null);
    } else {
      const newRoom: Omit<RoomType, 'id'> = {
        hotelId: currentHotel.id,
        name: roomName,
        slug: roomName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: roomDesc,
        bedType,
        maxGuests: Number(maxGuests),
        sizeSqFt: Number(sizeSqFt),
        basePricePerNight: Number(basePrice),
        availableCount: Number(availableCount),
        images: [imageUrl],
        amenities: parsedAmenities,
      };
      addRoomType(currentHotel.id, newRoom);
      setShowAddRoomModal(false);
    }
  };

  const handleAddSeasonalRate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentHotel || !seasonalModalRoom) return;

    addSeasonalRate(currentHotel.id, seasonalModalRoom.id, {
      label: seasonLabel,
      startDate: seasonStart,
      endDate: seasonEnd,
      pricePerNight: Number(seasonPrice),
    });
    setSeasonalModalRoom(null);
  };

  const handleAddBlockDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentHotel) return;

    addBlockedDate(currentHotel.id, {
      roomTypeId: blockModalRoom?.id,
      startDate: blockStart,
      endDate: blockEnd,
      reason: blockReason,
    });
    setBlockModalRoom(null);
  };

  return (
    <main className="p-6 sm:p-10 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-[#E8E2D8] gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-widest font-bold text-[#AF8F64]">
            Property Management System (PMS)
          </span>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413] mt-1">
            Room Inventory, Pricing & Availability Control
          </h1>
          <p className="text-xs text-[#575650] mt-0.5">
            Primary source of truth for {currentHotel?.name || 'Hotel Property'}. Changes automatically reflect on the public HotelStay website.
          </p>
        </div>

        {/* Tab Controls & Add Action */}
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-full border border-[#D5CCC0] p-1 bg-white shadow-2xs">
            <button
              onClick={() => setActiveTab('types')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${activeTab === 'types'
                  ? 'bg-[#141413] text-white shadow-sm'
                  : 'text-stone-600 hover:text-black'
                }`}
            >
              Room Types & Rates ({roomTypes.length})
            </button>
            <button
              onClick={() => setActiveTab('physical')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${activeTab === 'physical'
                  ? 'bg-[#141413] text-white shadow-sm'
                  : 'text-stone-600 hover:text-black'
                }`}
            >
              Key Grid ({tenantRooms.length})
            </button>
          </div>

          {activeTab === 'types' && (
            <button
              onClick={handleOpenAddModal}
              className="px-4 py-2 rounded-full bg-[#AF8F64] hover:bg-[#8C6D44] text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Room Type</span>
            </button>
          )}
        </div>
      </div>

      {/* =========================================================================
          TAB 1: ROOM TYPES, PRICING, SEASONAL OVERRIDES & MAINTENANCE BLOCKS
          ========================================================================= */}
      {activeTab === 'types' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {roomTypes.map((room) => {
              const activeSeasonalRates = room.seasonalRates || [];
              const activeBlockedDates = room.blockedDates || [];

              return (
                <div
                  key={room.id}
                  className="bg-white border border-[#E8E2D8] rounded-3xl overflow-hidden shadow-xs flex flex-col justify-between hover:border-[#C5A880] transition-all group"
                >
                  <div>
                    {/* Room Image with Badges */}
                    <div className="relative w-full h-44 bg-stone-200">
                      <Image
                        src={room.images[0] || currentHotel?.heroImage || '/placeholder.jpg'}
                        alt={room.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end">
                        <span className="px-3 py-1 rounded-full bg-[#141413]/90 text-[#C5A880] text-xs font-bold shadow-md">
                          {currentHotel?.currencySymbol || '₦'}{room.basePricePerNight.toLocaleString()} / night
                        </span>
                        {activeSeasonalRates.length > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold shadow-sm">
                            {activeSeasonalRates.length} Seasonal Rate{activeSeasonalRates.length > 1 ? 's' : ''}
                          </span>
                        )}
                        {activeBlockedDates.length > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold shadow-sm">
                            {activeBlockedDates.length} Blocked Date{activeBlockedDates.length > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Room Details */}
                    <div className="p-5 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-editorial text-lg font-bold text-[#141413]">
                            {room.name}
                          </h3>
                          <span className="text-[11px] text-stone-500">
                            {room.bedType} · Up to {room.maxGuests} Guests · {room.sizeSqFt} sq ft
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          {room.availableCount || 5} Available
                        </span>
                      </div>

                      <p className="text-xs text-[#575650] line-clamp-2 leading-relaxed">
                        {room.description || 'Spacious suite with luxury furnishings and modern hospitality amenities.'}
                      </p>

                      {/* Amenities Pills */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(room.amenities || []).slice(0, 3).map((a, i) => (
                          <span
                            key={i}
                            className="text-[10px] bg-[#FAF8F5] text-stone-600 px-2.5 py-0.5 rounded-full border border-[#E8E2D8]"
                          >
                            {a}
                          </span>
                        ))}
                        {(room.amenities || []).length > 3 && (
                          <span className="text-[10px] text-stone-400">
                            +{(room.amenities || []).length - 3} more
                          </span>
                        )}
                      </div>

                      {/* Seasonal Rates Breakdown */}
                      {activeSeasonalRates.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] space-y-1">
                          <strong className="text-amber-900 block font-semibold">Special Seasonal Rates:</strong>
                          {activeSeasonalRates.map((s) => (
                            <div key={s.id} className="flex items-center justify-between text-amber-800">
                              <span>{s.label} ({s.startDate} to {s.endDate}):</span>
                              <span className="font-bold">{currentHotel?.currencySymbol || '₦'}{s.pricePerNight.toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Blocked Dates Breakdown */}
                      {activeBlockedDates.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] space-y-1">
                          <strong className="text-rose-900 block font-semibold">Maintenance / Blocked Dates:</strong>
                          {activeBlockedDates.map((b) => (
                            <div key={b.id} className="flex items-center justify-between text-rose-800">
                              <span>{b.startDate} to {b.endDate}:</span>
                              <span className="font-medium italic">{b.reason}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Room Actions Toolbar */}
                  <div className="p-4 border-t border-[#F0EAE1] bg-[#FAF8F5] flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleOpenEditModal(room)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold border border-[#D5CCC0] flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Edit2 className="w-3 h-3 text-[#AF8F64]" />
                      <span>Edit & Price</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setSeasonalModalRoom(room)}
                        title="Set Seasonal Pricing"
                        className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Calendar className="w-3 h-3 inline mr-1" />
                        Seasonal
                      </button>

                      <button
                        onClick={() => setBlockModalRoom(room)}
                        title="Block Suite Dates for Maintenance"
                        className="px-2.5 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-900 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Wrench className="w-3 h-3 inline mr-1" />
                        Block
                      </button>

                      {roomTypes.length > 1 && (
                        <button
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete ${room.name}?`)) {
                              deleteRoomType(currentHotel.id, room.id);
                            }
                          }}
                          title="Delete Suite Type"
                          className="p-1.5 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: PHYSICAL KEYS & HOUSEKEEPING GRID
          ========================================================================= */}
      {activeTab === 'physical' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-[#E8E2D8] shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-500 font-semibold">Filter by Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3 py-1.5 text-xs font-semibold text-[#141413] focus:outline-hidden"
              >
                <option value="all">All Rooms ({tenantRooms.length})</option>
                <option value="available">Available Clean</option>
                <option value="occupied">Occupied</option>
                <option value="reserved">Reserved</option>
                <option value="cleaning">Cleaning</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
            <span className="text-xs text-stone-400">
              Click status pills below to immediately toggle physical key states.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPhysicalRooms.map((room) => {
              const style = STATUS_STYLES[room.status] || STATUS_STYLES.available;
              const Icon = style.icon;

              return (
                <div
                  key={room.id}
                  className="bg-white border border-[#E8E2D8] rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-4 hover:border-stone-400 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-editorial text-xl font-bold text-[#141413]">
                          {room.roomNumber}
                        </span>
                        <span className="text-[10px] text-stone-400 font-semibold bg-stone-100 px-2 py-0.5 rounded-full">
                          Floor {room.floor}
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border ${style.bg}`}
                      >
                        <Icon className="w-3 h-3" />
                        {style.label}
                      </span>
                    </div>

                    <div className="text-xs text-[#575650] mt-2">
                      <div className="font-semibold text-[#141413]">{room.roomTypeName}</div>
                      {room.currentGuestName && (
                        <div className="mt-1 text-blue-700 font-medium">
                          Current Guest: {room.currentGuestName} ({room.currentReservationId})
                        </div>
                      )}
                      {room.notes && (
                        <div className="mt-1 text-stone-500 italic bg-amber-50/50 p-2 rounded-lg border border-amber-100 text-[11px]">
                          {room.notes}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Status Action Switcher */}
                  <div className="pt-4 border-t border-[#F0EAE1] flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-stone-400">Set Status:</span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => updateRoomStatus(room.id, 'available')}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${room.status === 'available'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-emerald-50 hover:text-emerald-700'
                          }`}
                      >
                        Clean
                      </button>
                      <button
                        onClick={() => updateRoomStatus(room.id, 'cleaning')}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${room.status === 'cleaning'
                            ? 'bg-amber-500 text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-amber-50 hover:text-amber-700'
                          }`}
                      >
                        Cleaning
                      </button>
                      <button
                        onClick={() => updateRoomStatus(room.id, 'maintenance')}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${room.status === 'maintenance'
                            ? 'bg-rose-600 text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-rose-50 hover:text-rose-700'
                          }`}
                      >
                        Maint.
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 1: ADD OR EDIT ROOM TYPE & PRICING
          ========================================================================= */}
      {(showAddRoomModal || editingRoom) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl border border-[#E8E2D8]">
            <div className="flex items-center justify-between pb-4 border-b border-[#E8E2D8]">
              <div>
                <span className="text-[10px] uppercase tracking-widest font-bold text-[#AF8F64]">
                  PMS Inventory Configurator
                </span>
                <h3 className="font-editorial text-2xl font-bold text-[#141413]">
                  {editingRoom ? `Edit ${editingRoom.name}` : 'Add New Room Type'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowAddRoomModal(false);
                  setEditingRoom(null);
                }}
                className="p-1 rounded-full hover:bg-stone-100 text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRoom} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="font-semibold text-[#141413] block mb-1">Suite Name</label>
                  <input
                    type="text"
                    required
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="e.g. Deluxe Ocean View Suite"
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-semibold text-[#141413] block mb-1">
                    Base Nightly Rate ({currentHotel?.currencySymbol || '₦'})
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={basePrice}
                    onChange={(e) => setBasePrice(Number(e.target.value))}
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] font-bold focus:outline-hidden"
                  />
                  <p className="text-[10px] text-stone-500 mt-1">Changes sync live to HotelStay public booking pages.</p>
                </div>

                <div>
                  <label className="font-semibold text-[#141413] block mb-1">Available Room Count (Keys)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={availableCount}
                    onChange={(e) => setAvailableCount(Number(e.target.value))}
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-semibold text-[#141413] block mb-1">Bed Configuration</label>
                  <select
                    value={bedType}
                    onChange={(e) => setBedType(e.target.value)}
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] focus:outline-hidden"
                  >
                    <option value="King Bed">1 King Bed</option>
                    <option value="Queen Bed">1 Queen Bed</option>
                    <option value="2 Twin Beds">2 Twin Beds</option>
                    <option value="2 King Beds">2 King Beds</option>
                    <option value="Executive Suite Beds">Executive Master + Guest Bed</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-[#141413] block mb-1">Max Occupancy Limit (Guests)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={maxGuests}
                    onChange={(e) => setMaxGuests(Number(e.target.value))}
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-semibold text-[#141413] block mb-1">Floor Size (Square Feet)</label>
                  <input
                    type="number"
                    min={100}
                    value={sizeSqFt}
                    onChange={(e) => setSizeSqFt(Number(e.target.value))}
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-semibold text-[#141413] block mb-1">Primary Photo URL</label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] focus:outline-hidden"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-semibold text-[#141413] block mb-1">Amenities (Comma separated)</label>
                  <input
                    type="text"
                    value={amenityInput}
                    onChange={(e) => setAmenityInput(e.target.value)}
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] focus:outline-hidden"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-semibold text-[#141413] block mb-1">Suite Description</label>
                  <textarea
                    rows={3}
                    value={roomDesc}
                    onChange={(e) => setRoomDesc(e.target.value)}
                    placeholder="Describe views, furnishing details, bathroom fixtures, and amenities..."
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl p-3 text-[#141413] focus:outline-hidden leading-relaxed"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#F0EAE1]">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddRoomModal(false);
                    setEditingRoom(null);
                  }}
                  className="px-5 py-2.5 rounded-full border border-[#D5CCC0] text-stone-600 hover:text-black font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#141413] hover:bg-black text-white font-bold uppercase tracking-wider"
                >
                  {editingRoom ? 'Save & Sync Public Rate' : 'Add Suite to Inventory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: SEASONAL PRICING & SPECIAL RATES MANAGER
          ========================================================================= */}
      {seasonalModalRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-2xl border border-[#E8E2D8]">
            <div className="flex items-center justify-between pb-4 border-b border-[#E8E2D8]">
              <div>
                <span className="text-[10px] uppercase tracking-widest font-bold text-amber-600">
                  Yield & Seasonal Pricing
                </span>
                <h3 className="font-editorial text-2xl font-bold text-[#141413]">
                  {seasonalModalRoom.name}
                </h3>
              </div>
              <button
                onClick={() => setSeasonalModalRoom(null)}
                className="p-1 rounded-full hover:bg-stone-100 text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSeasonalRate} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-[#141413] block mb-1">Rate Label / Season</label>
                <input
                  type="text"
                  required
                  value={seasonLabel}
                  onChange={(e) => setSeasonLabel(e.target.value)}
                  placeholder="e.g. Christmas / New Year Peak"
                  className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#141413] block mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={seasonStart}
                    onChange={(e) => setSeasonStart(e.target.value)}
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3 py-2 text-[#141413] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#141413] block mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={seasonEnd}
                    onChange={(e) => setSeasonEnd(e.target.value)}
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3 py-2 text-[#141413] focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#141413] block mb-1">
                  Seasonal Nightly Rate ({currentHotel?.currencySymbol || '₦'})
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={seasonPrice}
                  onChange={(e) => setSeasonPrice(Number(e.target.value))}
                  className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] font-bold focus:outline-hidden"
                />
                <p className="text-[10px] text-stone-500 mt-1">
                  This rate automatically replaces the base price during the selected period.
                </p>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#F0EAE1]">
                <button
                  type="button"
                  onClick={() => setSeasonalModalRoom(null)}
                  className="px-4 py-2 rounded-full border border-[#D5CCC0] text-stone-600 hover:text-black font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-bold uppercase tracking-wider"
                >
                  Apply Seasonal Rate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: ROOM MAINTENANCE & DATE BLOCKING TOOL
          ========================================================================= */}
      {blockModalRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-2xl border border-[#E8E2D8]">
            <div className="flex items-center justify-between pb-4 border-b border-[#E8E2D8]">
              <div>
                <span className="text-[10px] uppercase tracking-widest font-bold text-rose-600">
                  Availability Restriction
                </span>
                <h3 className="font-editorial text-2xl font-bold text-[#141413]">
                  Block {blockModalRoom.name}
                </h3>
              </div>
              <button
                onClick={() => setBlockModalRoom(null)}
                className="p-1 rounded-full hover:bg-stone-100 text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBlockDate} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                Blocking this suite ensures users on HotelStay cannot make public reservations for these dates.
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#141413] block mb-1">Block From Date</label>
                  <input
                    type="date"
                    required
                    value={blockStart}
                    onChange={(e) => setBlockStart(e.target.value)}
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3 py-2 text-[#141413] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#141413] block mb-1">Block To Date</label>
                  <input
                    type="date"
                    required
                    value={blockEnd}
                    onChange={(e) => setBlockEnd(e.target.value)}
                    className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3 py-2 text-[#141413] focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#141413] block mb-1">Reason for Blocking</label>
                <input
                  type="text"
                  required
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="e.g. Scheduled Maintenance, Private VIP Hold, Renovation"
                  className="w-full bg-[#FAF8F5] border border-[#D5CCC0] rounded-xl px-3.5 py-2.5 text-[#141413] focus:outline-hidden"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#F0EAE1]">
                <button
                  type="button"
                  onClick={() => setBlockModalRoom(null)}
                  className="px-4 py-2 rounded-full border border-[#D5CCC0] text-stone-600 hover:text-black font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold uppercase tracking-wider"
                >
                  Confirm Block Dates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
