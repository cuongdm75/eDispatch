import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const locationId = searchParams.get('locationId');
  const level = searchParams.get('level');

  const where: Record<string, unknown> = { active: true };
  if (locationId) where.locationId = locationId;
  if (level) where.level = level;

  const staff = await prisma.staff.findMany({
    where,
    include: {
      location: true,
      assignments: { where: { completedAt: null }, include: { order: true } },
      workLogs: { orderBy: { date: 'desc' }, take: 5 },
    },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json({ data: staff, total: staff.length });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const staff = await prisma.staff.create({ data: body });
  return NextResponse.json({ data: staff }, { status: 201 });
}
