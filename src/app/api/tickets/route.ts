import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const assignmentId = searchParams.get('assignmentId');

  const where: Record<string, unknown> = {};
  if (assignmentId) where.assignmentId = assignmentId;

  const tickets = await prisma.fuelingTicket.findMany({
    where,
    include: { assignment: { include: { order: { include: { flight: true } }, staff: true, vehicle: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ data: tickets, total: tickets.length });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { assignmentId, agentId, ...ticketData } = body;

  const ticket = await prisma.fuelingTicket.create({
    data: { assignmentId, agentId, ...ticketData },
  });

  // If ticket is completed, auto-generate WorkLog
  if (ticketData.status === 'COMPLETED' && ticketData.startTime && ticketData.endTime) {
    const start = new Date(ticketData.startTime);
    const end = new Date(ticketData.endTime);
    const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);

    const assignment = await prisma.dispatchAssignment.findUnique({
      where: { id: assignmentId },
    });

    if (assignment) {
      await prisma.workLog.create({
        data: {
          staffId: assignment.staffId,
          assignmentId: assignment.id,
          hours: Math.round(hours * 100) / 100,
          description: `Fueling ticket ${ticket.id} completed`,
        },
      });

      // Update assignment and order status
      await prisma.dispatchAssignment.update({
        where: { id: assignmentId },
        data: { completedAt: new Date() },
      });

      await prisma.fuelingOrder.update({
        where: { id: assignment.orderId },
        data: { status: 'COMPLETED', actualFuelKg: ticketData.volumeL15 },
      });

      await createAuditLog({
        entityType: 'FuelingOrder',
        entityId: assignment.orderId,
        action: 'STATUS_CHANGE',
        prevValue: { status: 'IN_PROGRESS' },
        newValue: { status: 'COMPLETED', volumeL15: ticketData.volumeL15 },
        reason: 'e-Ticket completed with pilot signature',
      });
    }
  }

  return NextResponse.json({ data: ticket }, { status: 201 });
}
