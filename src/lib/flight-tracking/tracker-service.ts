import { prisma } from '@/lib/prisma';

export type FlightEvent =
  | { type: 'FLIGHT_DELAYED'; flightId: string; newETA: Date }
  | { type: 'FLIGHT_LANDED'; flightId: string; actualTime: Date }
  | { type: 'FLIGHT_CANCELLED'; flightId: string }
  | { type: 'BAY_CHANGED'; flightId: string; newBay: string; bayType?: string };

type EventHandler = (event: FlightEvent) => Promise<void>;

class TrackerService {
  private handlers: EventHandler[] = [];

  onEvent(handler: EventHandler) {
    this.handlers.push(handler);
  }

  async emitEvent(event: FlightEvent) {
    for (const handler of this.handlers) {
      await handler(event);
    }
  }

  async handleFlightDelayed(flightId: string, newETA: Date) {
    // Update tracking record
    await prisma.flightTracking.updateMany({
      where: { flightId },
      data: { status: 'DELAYED', eta: newETA, updatedAt: new Date() },
    });

    // Reschedule affected fueling orders
    const orders = await prisma.fuelingOrder.findMany({
      where: { flightId, status: { in: ['PENDING', 'ASSIGNED'] } },
    });

    for (const order of orders) {
      await prisma.fuelingOrder.update({
        where: { id: order.id },
        data: { scheduledTime: newETA },
      });

      await prisma.auditLog.create({
        data: {
          entityType: 'FuelingOrder',
          entityId: order.id,
          action: 'UPDATE',
          prevValue: JSON.stringify({ scheduledTime: order.scheduledTime }),
          newValue: JSON.stringify({ scheduledTime: newETA }),
          reason: 'Flight delayed — auto-rescheduled',
        },
      });
    }

    await this.emitEvent({ type: 'FLIGHT_DELAYED', flightId, newETA });
  }

  async handleFlightCancelled(flightId: string) {
    await prisma.flightTracking.updateMany({
      where: { flightId },
      data: { status: 'CANCELLED', updatedAt: new Date() },
    });

    const orders = await prisma.fuelingOrder.findMany({
      where: { flightId, status: { in: ['PENDING', 'ASSIGNED'] } },
    });

    for (const order of orders) {
      await prisma.fuelingOrder.update({
        where: { id: order.id },
        data: { status: 'CANCELLED', cancelReason: 'Flight cancelled' },
      });

      await prisma.auditLog.create({
        data: {
          entityType: 'FuelingOrder',
          entityId: order.id,
          action: 'STATUS_CHANGE',
          prevValue: JSON.stringify({ status: order.status }),
          newValue: JSON.stringify({ status: 'CANCELLED' }),
          reason: 'Flight cancelled',
        },
      });
    }

    await this.emitEvent({ type: 'FLIGHT_CANCELLED', flightId });
  }

  async handleBayChanged(flightId: string, newBay: string, bayType?: string) {
    await prisma.flightTracking.updateMany({
      where: { flightId },
      data: { bay: newBay, updatedAt: new Date() },
    });

    await this.emitEvent({ type: 'BAY_CHANGED', flightId, newBay, bayType });
  }
}

export const trackerService = new TrackerService();
