import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const flightId = searchParams.get('flightId');

  const where: Record<string, unknown> = {};
  if (flightId) where.flightId = flightId;

  const tracking = await prisma.flightTracking.findMany({
    where,
    include: { flight: true },
    orderBy: { updatedAt: 'desc' },
  });

  return NextResponse.json({ data: tracking });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { flightId, source, status, eta, etd, bay } = body;

  const tracking = await prisma.flightTracking.create({
    data: { flightId, source, status, eta: eta ? new Date(eta) : null, etd: etd ? new Date(etd) : null, bay },
  });

  return NextResponse.json({ data: tracking }, { status: 201 });
}
