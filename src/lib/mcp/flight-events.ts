// Flight tracking event system for dispatch engine integration
// Pub/sub pattern — dispatcher subscribes to events, flight tracker publishes

export type FlightEvent =
  | { type: 'FLIGHT_DELAYED'; flightId: string; newETA: Date; source: string }
  | { type: 'FLIGHT_LANDED'; flightId: string; actualTime: Date; source: string }
  | { type: 'FLIGHT_CANCELLED'; flightId: string; source: string }
  | { type: 'BAY_CHANGED'; flightId: string; newBay: string; source: string }
  | { type: 'FLIGHT_APPROACHING'; flightId: string; eta: Date; distanceKm: number; altitude: number; source: string }
  | { type: 'FLIGHT_DEPARTED'; flightId: string; actualTime: Date; source: string };

type EventHandler = (event: FlightEvent) => void | Promise<void>;

class FlightEventBus {
  private handlers: EventHandler[] = [];
  private eventLog: Array<{ event: FlightEvent; timestamp: Date }> = [];
  private maxLogSize = 100;

  subscribe(handler: EventHandler): () => void {
    this.handlers.push(handler);
    return () => {
      this.handlers = this.handlers.filter((h) => h !== handler);
    };
  }

  async emit(event: FlightEvent): Promise<void> {
    // Store in log
    this.eventLog.push({ event, timestamp: new Date() });
    if (this.eventLog.length > this.maxLogSize) {
      this.eventLog = this.eventLog.slice(-this.maxLogSize);
    }

    // Notify all handlers
    await Promise.allSettled(
      this.handlers.map((h) => Promise.resolve(h(event)))
    );
  }

  getRecentEvents(limit: number = 20): Array<{ event: FlightEvent; timestamp: Date }> {
    return this.eventLog.slice(-limit);
  }

  getEventsByFlight(flightId: string): Array<{ event: FlightEvent; timestamp: Date }> {
    return this.eventLog.filter((e) => e.event.flightId === flightId);
  }

  clearLog(): void {
    this.eventLog = [];
  }
}

export const flightEvents = new FlightEventBus();
