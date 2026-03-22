import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const locationId = searchParams.get('locationId');

  const where: Record<string, unknown> = { active: true };
  if (locationId) where.locationId = locationId;

  const vehicles = await prisma.vehicle.findMany({
    where,
    include: {
      location: true,
      inspections: { orderBy: { date: 'desc' }, take: 1 },
      fuelInventory: true,
      assignments: { where: { completedAt: null } },
    },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json({ data: vehicles, total: vehicles.length });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const vehicle = await prisma.vehicle.create({ data: body });
  return NextResponse.json({ data: vehicle }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { id, ...updates } = body;
  const vehicle = await prisma.vehicle.update({ where: { id }, data: updates });
  return NextResponse.json({ data: vehicle });
}
