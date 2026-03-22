import type { FlightInfo } from './flightradar24';

export interface FlightPlan {
  flightNumber: string;
  fuelRequired: number;
  route: string;
}

interface AeroAPIFlight {
  ident: string;
  fa_flight_id: string;
  status: string;
  scheduled_out: string | null;
  estimated_out: string | null;
  actual_out: string | null;
  scheduled_in: string | null;
  estimated_in: string | null;
  actual_in: string | null;
  route: string | null;
  route_distance: number | null;
}

interface AeroAPIPosition {
  fa_flight_id: string;
  latitude: number;
  longitude: number;
  altitude: number;
  groundspeed: number;
  heading: number;
  timestamp: string;
}

interface AeroAPIAirportDelay {
  airport: string;
  num_delays: number;
  avg_delay_mins: number;
}

const AERO_API_BASE = 'https://aeroapi.flightaware.com/aeroapi';

function getApiKey(): string | null {
  return process.env.FLIGHTAWARE_API_KEY || null;
}

// ── Mock implementation ──────────────────────────────
class MockFlightAware {
  name = 'FlightAware';

  async trackFlight(flightId: string) {
    return { flightId, status: 'EN_ROUTE', eta: new Date(Date.now() + 90 * 60 * 1000) };
  }

  async getFlightPlan(flightNumber: string): Promise<FlightPlan> {
    return { flightNumber, fuelRequired: 12000, route: 'DIRECT' };
  }

  async getAirportDelays(icaoCode: string) {
    return { icaoCode, hasDelays: false, avgDelayMinutes: 0 };
  }
}

// ── Real AeroAPI v4 implementation ───────────────────
class RealFlightAware {
  name = 'FlightAware';

  private async request<T>(path: string): Promise<T | null> {
    const apiKey = getApiKey();
    if (!apiKey) return null;

    try {
      const res = await fetch(`${AERO_API_BASE}${path}`, {
        headers: { 'x-apikey': apiKey, Accept: 'application/json' },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        console.error(`[FlightAware] ${res.status} ${res.statusText} for ${path}`);
        return null;
      }
      return (await res.json()) as T;
    } catch (err) {
      console.error(`[FlightAware] Request failed:`, (err as Error).message);
      return null;
    }
  }

  async healthCheck(): Promise<{ status: 'ok' | 'error'; message?: string }> {
    const apiKey = getApiKey();
    if (!apiKey) return { status: 'error', message: 'No API key configured' };
    try {
      const res = await fetch(`${AERO_API_BASE}/airports/KJFK`, {
        headers: { 'x-apikey': apiKey },
        signal: AbortSignal.timeout(10000),
      });
      return res.ok ? { status: 'ok' } : { status: 'error', message: `HTTP ${res.status}` };
    } catch (err) {
      return { status: 'error', message: (err as Error).message };
    }
  }

  async trackFlight(
    flightId: string
  ): Promise<{ flightId: string; status: string; eta: Date | null; position?: FlightInfo }> {
    // Search by ident (e.g. "VN123")
    const data = await this.request<{ flights: AeroAPIFlight[] }>(
      `/flights/${encodeURIComponent(flightId)}`
    );
    if (!data?.flights?.length) {
      return { flightId, status: 'UNKNOWN', eta: null };
    }

    const flight = data.flights[0];
    const eta = flight.estimated_in || flight.scheduled_in;

    // Try to get position
    const posData = await this.request<{ positions: AeroAPIPosition[] }>(
      `/flights/${flight.fa_flight_id}/position`
    );
    const pos = posData?.positions?.[0];

    return {
      flightId,
      status: flight.status || 'UNKNOWN',
      eta: eta ? new Date(eta) : null,
      position: pos
        ? {
            flightNumber: flightId,
            status: flight.status || 'EN_ROUTE',
            lat: pos.latitude,
            lng: pos.longitude,
            altitude: pos.altitude,
          }
        : undefined,
    };
  }

  async getFlightPlan(flightNumber: string): Promise<FlightPlan> {
    const data = await this.request<{ flights: AeroAPIFlight[] }>(
      `/flights/${encodeURIComponent(flightNumber)}`
    );
    if (!data?.flights?.length) {
      return { flightNumber, fuelRequired: 0, route: 'UNKNOWN' };
    }

    const flight = data.flights[0];
    return {
      flightNumber,
      fuelRequired: 0, // AeroAPI doesn't provide fuel data directly
      route: flight.route || 'DIRECT',
    };
  }

  async getAirportDelays(icaoCode: string) {
    const data = await this.request<{ delays: AeroAPIAirportDelay[] }>(
      `/airports/${icaoCode}/delays`
    );
    if (!data?.delays?.length) {
      return { icaoCode, hasDelays: false, avgDelayMinutes: 0 };
    }

    const total = data.delays.reduce((sum, d) => sum + d.avg_delay_mins, 0);
    return {
      icaoCode,
      hasDelays: data.delays.length > 0,
      avgDelayMinutes: Math.round(total / data.delays.length),
    };
  }

  async getAirportFlights(
    icaoCode: string,
    type: 'arrivals' | 'departures' = 'arrivals'
  ): Promise<FlightInfo[]> {
    const data = await this.request<{ arrivals?: AeroAPIFlight[]; departures?: AeroAPIFlight[] }>(
      `/airports/${icaoCode}/flights/${type}`
    );
    const flights = type === 'arrivals' ? data?.arrivals : data?.departures;
    if (!flights) return [];

    return flights.map((f) => ({
      flightNumber: f.ident,
      status: f.status || 'SCHEDULED',
      eta: f.estimated_in ? new Date(f.estimated_in) : undefined,
      etd: f.estimated_out ? new Date(f.estimated_out) : undefined,
    }));
  }
}

// ── Export: auto-select based on env ─────────────────
const mockInstance = new MockFlightAware();
const realInstance = new RealFlightAware();

export const flightaware = getApiKey() ? realInstance : mockInstance;
export const flightawareReal = realInstance;
export const flightawareMock = mockInstance;
