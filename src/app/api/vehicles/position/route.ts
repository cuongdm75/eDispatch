import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { id, lat, lng, heading } = body;

  if (!id) return NextResponse.json({ error: 'Vehicle id required' }, { status: 400 });

  const vehicle = await prisma.vehicle.update({
    where: { id },
    data: { lat, lng, heading, lastPing: new Date() },
  });

  return NextResponse.json({ data: vehicle });
}
