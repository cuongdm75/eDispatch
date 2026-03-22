import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const locationId = searchParams.get('locationId');
  const type = searchParams.get('type');
  const date = searchParams.get('date');

  const where: Record<string, unknown> = { active: true };
  if (locationId) where.locationId = locationId;
  if (type) where.flightType = type;
  if (date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    where.OR = [
      { scheduledArrival: { gte: start, lte: end } },
      { scheduledDeparture: { gte: start, lte: end } },
    ];
  }

  const flights = await prisma.flightSchedule.findMany({
    where,
    include: { location: true, fuelingOrders: true, flightTracking: { orderBy: { updatedAt: 'desc' }, take: 1 } },
    orderBy: { scheduledArrival: 'asc' },
  });

  return NextResponse.json({ data: flights, total: flights.length });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const flight = await prisma.flightSchedule.create({ data: body });
  return NextResponse.json({ data: flight }, { status: 201 });
}
