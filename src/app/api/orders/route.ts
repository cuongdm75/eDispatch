import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const locationId = searchParams.get('locationId');
  const status = searchParams.get('status');

  const where: Record<string, unknown> = {};
  if (locationId) where.locationId = locationId;
  if (status) where.status = status;

  const orders = await prisma.fuelingOrder.findMany({
    where,
    include: {
      flight: true,
      location: true,
      assignments: { include: { staff: true, vehicle: true, ticket: true } },
    },
    orderBy: [{ priority: 'asc' }, { scheduledTime: 'asc' }],
  });

  return NextResponse.json({ data: orders, total: orders.length });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const order = await prisma.fuelingOrder.create({ data: body });

  await createAuditLog({
    entityType: 'FuelingOrder',
    entityId: order.id,
    action: 'CREATE',
    newValue: order,
    reason: 'Manual creation',
  });

  return NextResponse.json({ data: order }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { id, ...updates } = body;

  const prev = await prisma.fuelingOrder.findUnique({ where: { id } });
  if (!prev) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  const order = await prisma.fuelingOrder.update({ where: { id }, data: updates });

  await createAuditLog({
    entityType: 'FuelingOrder',
    entityId: id,
    action: updates.status ? 'STATUS_CHANGE' : 'UPDATE',
    prevValue: prev,
    newValue: order,
    reason: body.reason || 'Manual update',
  });

  return NextResponse.json({ data: order });
}
