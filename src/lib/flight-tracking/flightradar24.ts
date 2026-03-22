export interface FlightInfo {
  flightNumber: string;
  status: string;
  eta?: Date;
  etd?: Date;
  lat?: number;
  lng?: number;
  altitude?: number;
}

interface FR24FlightPosition {
  flight: string;
  callsign: string;
  lat: number;
  lon: number;
  alt: number;
  gspeed: number;
  track: number;
  vspeed: number;
  squawk: string;
  timestamp: number;
  source: string;
  hex: string;
  type: string;
  registration: string;
  origin: string;
  destination: string;
}

interface FR24FlightSummary {
  flight: { iata: string; icao: string; number: string };
  status: { text: string; type: string };
  airport: {
    origin: { iata: string; icao: string; name: string };
    destination: { iata: string; icao: string; name: string };
  };
  time: {
    scheduled: { departure: number | null; arrival: number | null };
    estimated: { departure: number | null; arrival: number | null };
    actual: { departure: number | null; arrival: number | null };
  };
}

const FR24_API_BASE = 'https://fr24api.flightradar24.com/api';

function getToken(): string | null {
  return process.env.FLIGHTRADAR24_TOKEN || null;
}

// ── Mock implementation ──────────────────────────────
class MockFlightRadar24 {
  name = 'FlightRadar24';

  async getFlightStatus(flightNumber: string): Promise<FlightInfo> {
    return {
      flightNumber,
      status: 'EN_ROUTE',
      eta: new Date(Date.now() + 2 * 60 * 60 * 1000),
    };
  }

  async getETA(flightNumber: string): Promise<Date> {
    return new Date(Date.now() + 2 * 60 * 60 * 1000);
  }

  async getFlightsByAirport(icaoCode: string, hoursAhead: number = 6): Promise<FlightInfo[]> {
    return [];
  }
}

// ── Real FR24 API implementation ─────────────────────
class RealFlightRadar24 {
  name = 'FlightRadar24';

  private async request<T>(path: string, params?: Record<string, string>): Promise<T | null> {
    const token = getToken();
    if (!token) return null;

    try {
      const url = new URL(`${FR24_API_BASE}${path}`);
      if (params) {
        Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
      }

      const res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${token}`,
          'Accept-Version': 'v1',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        console.error(`[FR24] ${res.status} ${res.statusText} for ${path}`);
        return null;
      }
      return (await res.json()) as T;
    } catch (err) {
      console.error(`[FR24] Request failed:`, (err as Error).message);
      return null;
    }
  }

  async healthCheck(): Promise<{ status: 'ok' | 'error'; message?: string }> {
    const token = getToken();
    if (!token) return { status: 'error', message: 'No API token configured' };
    try {
      // Use live positions with small bounds as health check
      const res = await fetch(
        `${FR24_API_BASE}/live/flight-positions/light?bounds=51.0,50.0,0.0,1.0&limit=1`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Accept-Version': 'v1',
          },
          signal: AbortSignal.timeout(10000),
        }
      );
      return res.ok ? { status: 'ok' } : { status: 'error', message: `HTTP ${res.status}` };
    } catch (err) {
      return { status: 'error', message: (err as Error).message };
    }
  }

  async getFlightStatus(flightNumber: string): Promise<FlightInfo> {
    // Try both flights (IATA e.g. VN363) and callsigns (ICAO e.g. HVN363)
    let data = await this.request<{ data: FR24FlightPosition[] }>(
      '/live/flight-positions/full',
      { flights: flightNumber, limit: '5' }
    );

    // If no results with flight number, try as callsign
    if (!data?.data?.length) {
      data = await this.request<{ data: FR24FlightPosition[] }>(
        '/live/flight-positions/full',
        { callsigns: flightNumber, limit: '5' }
      );
    }

    if (!data?.data?.length) {
      return { flightNumber, status: 'NOT_FOUND' };
    }

    const pos = data.data[0];
    return {
      flightNumber: pos.callsign || pos.flight || flightNumber,
      status: pos.alt > 0 ? 'EN_ROUTE' : 'ON_GROUND',
      lat: pos.lat,
      lng: pos.lon,
      altitude: pos.alt,
    };
  }

  async getETA(flightNumber: string): Promise<Date> {
    const info = await this.getFlightStatus(flightNumber);
    return info.eta || new Date(Date.now() + 2 * 60 * 60 * 1000);
  }

  async getFlightsByAirport(icaoCode: string, hoursAhead: number = 6): Promise<FlightInfo[]> {
    // Use live positions filtered by inbound airport
    const data = await this.request<{ data: FR24FlightPosition[] }>(
      '/live/flight-positions/full',
      {
        airports: `inbound:${icaoCode}`,
        limit: '50',
      }
    );

    if (!data?.data) return [];

    return data.data.map((pos) => ({
      flightNumber: pos.callsign || pos.flight || pos.hex,
      status: pos.alt > 0 ? 'EN_ROUTE' : 'ON_GROUND',
      lat: pos.lat,
      lng: pos.lon,
      altitude: pos.alt,
    }));
  }
}

// ── Export: auto-select based on env ─────────────────
const mockInstance = new MockFlightRadar24();
const realInstance = new RealFlightRadar24();

export const flightradar24 = getToken() ? realInstance : mockInstance;
export const flightradar24Real = realInstance;
export const flightradar24Mock = mockInstance;
