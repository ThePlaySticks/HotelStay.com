import { NextResponse } from 'next/server';
import { registerHotelInMemory } from '@/lib/bookingStore';

/**
 * POST /api/pms/sync
 * Synchronizes client PMS hotel updates with the server-side booking engine in real time.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { hotel } = body;
    if (hotel && hotel.slug) {
      registerHotelInMemory(hotel);
      return NextResponse.json({ success: true, message: 'Hotel synchronized with booking engine.' });
    }
    return NextResponse.json({ error: 'Valid hotel object is required.' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Sync failed.' }, { status: 500 });
  }
}
