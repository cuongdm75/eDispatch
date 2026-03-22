import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const requests = await prisma.customerRequest.findMany({
    include: { convertedOrders: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ data: requests, total: requests.length });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const req = await prisma.customerRequest.create({ data: body });
  return NextResponse.json({ data: req }, { status: 201 });
}
