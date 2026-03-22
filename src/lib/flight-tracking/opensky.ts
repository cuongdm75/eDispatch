import type { FlightInfo } from './flightradar24';

// ── Vietnamese airport coordinates for bounding box queries ──
const AIRPORT_COORDS: Record<string, { lat: number; lng: number; name: string }> = {
  VVTS: { lat: 10.8188, lng: 106.6519, name: 'Tân Sơn Nhất' },
  VVNB: { lat: 21.2212, lng: 105.8070, name: 'Nội Bài' },
  VVDN: { lat: 16.0439, lng: 108.1994, name: 'Đà Nẵng' },
  VVCR: { lat: 11.9982, lng: 109.2193, name: 'Cam Ranh' },
  VVPQ: { lat: 10.1698, lng: 103.9931, name: 'Phú Quốc' },
  VVCI: { lat: 20.8194, lng: 106.7250, name: 'Cát Bi (Hải Phòng)' },
  VVDL: { lat: 11.7500, lng: 108.3672, name: 'Liên Khương (Đà Lạt)' },
  // International - for testing
  KJFK: { lat: 40.6413, lng: -73.7781, name: 'JFK New York' },
  EGLL: { lat: 51.4700, lng: -0.4543, name: 'Heathrow London' },
  WSSS: { lat: 1.3502, lng: 103.9944, name: 'Changi Singapore' },
  VTBS: { lat: 13.6811, lng: 100.7472, name: 'Suvarnabhumi Bangkok' },
};

// Default bounding box radius in degrees (~100km covers approach area)
const BBOX_RADIUS = 1.0;

interface OpenSkyState {
  icao24: string;
  callsign: string | null;
  origin_country: string;
  time_position: number | null;
  last_contact: number;
  longitude: number | null;
  latitude: number | null;
  baro_altitude: number | null;
  on_ground: boolean;
  velocity: number | null;
  true_track: number | null;
  vertical_rate: number | null;
  geo_altitude: number | null;
  squawk: string | null;
  category: number;
}

interface OpenSkyFlight {
  icao24: string;
  firstSeen: number;
  estDepartureAirport: string | null;
  lastSeen: number;
  estArrivalAirport: string | null;
  callsign: string | null;
  estDepartureAirportHorizDistance: number | null;
  estDepartureAirportVertDistance: number | null;
  estArrivalAirportHorizDistance: number | null;
  estArrivalAirportVertDistance: number | null;
  departureAirportCandidatesCount: number;
  arrivalAirportCandidatesCount: number;
}

interface OpenSkyTrack {
  icao24: string;
  startTime: number;
  endTime: number;
  callsign: string | null;
  path: Array<[number, number | null, number | null, number | null, number | null, boolean]>;
}

export interface FlightInfoExtended extends FlightInfo {
  icao24?: string;
  origin_country?: string;
  velocity?: number;
  heading?: number;
  vertical_rate?: number;
  on_ground?: boolean;
  squawk?: string;
  category?: string;
  source?: string;
  departure?: string;
  arrival?: string;
}

const BASE_URL = 'https://opensky-network.org/api';
const TOKEN_URL = 'https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token';
const TOKEN_REFRESH_MARGIN = 60; // seconds before expiry to refresh

const AIRCRAFT_CATEGORIES: Record<number, string> = {
  0: 'Unknown', 2: 'Light', 3: 'Small', 4: 'Large',
  5: 'High Vortex', 6: 'Heavy', 7: 'High Performance', 8: 'Rotorcraft',
};

// ── OAuth2 Token Manager ─────────────────────────────
class TokenManager {
  private token: string | null = null;
  private expiresAt: number = 0;

  async getToken(): Promise<string | null> {
    const clientId = process.env.OPENSKY_CLIENT_ID;
    const clientSecret = process.env.OPENSKY_CLIENT_SECRET;
    if (!clientId || !clientSecret) return null;

    // Check if current token is still valid
    if (this.token && Date.now() / 1000 < this.expiresAt) {
      return this.token;
    }

    try {
      const res = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: clientId,
          client_secret: clientSecret,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        console.error(`[OpenSky] Token request failed: ${res.status}`);
        return null;
      }

      const data = await res.json();
      this.token = data.access_token;
      this.expiresAt = Date.now() / 1000 + (data.expires_in || 1800) - TOKEN_REFRESH_MARGIN;
      return this.token;
    } catch (err) {
      console.error(`[OpenSky] Token error:`, (err as Error).message);
      return null;
    }
  }

  async getHeaders(): Promise<HeadersInit> {
    const token = await this.getToken();
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
    // Fallback: anonymous (400 credits/day, limited)
    return {};
  }

  isAuthenticated(): boolean {
    return !!(process.env.OPENSKY_CLIENT_ID && process.env.OPENSKY_CLIENT_SECRET);
  }
}

const tokenManager = new TokenManager();

function parseStateVector(sv: unknown[]): OpenSkyState {
  return {
    icao24: sv[0] as string,
    callsign: (sv[1] as string)?.trim() || null,
    origin_country: sv[2] as string,
    time_position: sv[3] as number | null,
    last_contact: sv[4] as number,
    longitude: sv[5] as number | null,
    latitude: sv[6] as number | null,
    baro_altitude: sv[7] as number | null,
    on_ground: sv[8] as boolean,
    velocity: sv[9] as number | null,
    true_track: sv[10] as number | null,
    vertical_rate: sv[11] as number | null,
    geo_altitude: sv[13] as number | null,
    squawk: sv[14] as string | null,
    category: (sv[17] as number) || 0,
  };
}

function stateToFlightInfo(state: OpenSkyState): FlightInfoExtended {
  return {
    flightNumber: state.callsign || state.icao24,
    status: state.on_ground ? 'ON_GROUND' : 'EN_ROUTE',
    lat: state.latitude ?? undefined,
    lng: state.longitude ?? undefined,
    altitude: state.geo_altitude ?? state.baro_altitude ?? undefined,
    icao24: state.icao24,
    origin_country: state.origin_country,
    velocity: state.velocity ? Math.round(state.velocity * 3.6) : undefined, // m/s → km/h
    heading: state.true_track ?? undefined,
    vertical_rate: state.vertical_rate ?? undefined,
    on_ground: state.on_ground,
    squawk: state.squawk ?? undefined,
    category: AIRCRAFT_CATEGORIES[state.category] || undefined,
    source: 'OpenSky',
  };
}

class OpenSkyConnector {
  name = 'OpenSky Network';

  async healthCheck(): Promise<{ status: 'ok' | 'error'; message?: string }> {
    try {
      const headers = await tokenManager.getHeaders();
      // Small bounding box = 1 credit only
      const res = await fetch(
        `${BASE_URL}/states/all?lamin=10.7&lamax=10.9&lomin=106.6&lomax=106.7`,
        { headers, signal: AbortSignal.timeout(10000) }
      );
      if (!res.ok) return { status: 'error', message: `HTTP ${res.status}` };
      const authMode = tokenManager.isAuthenticated() ? 'oauth2' : 'anonymous';
      const remaining = res.headers.get('x-rate-limit-remaining');
      return {
        status: 'ok',
        message: `${authMode}${remaining ? `, ${remaining} credits left` : ''}`,
      };
    } catch (err) {
      return { status: 'error', message: (err as Error).message };
    }
  }

  // ── Real-time: get all aircraft near an airport ──────
  async getLiveFlightsNearAirport(
    icaoCode: string,
    radiusDeg: number = BBOX_RADIUS
  ): Promise<FlightInfoExtended[]> {
    const airport = AIRPORT_COORDS[icaoCode];
    if (!airport) {
      // Unknown airport — fallback to historical endpoint
      return (await this.getFlightsByAirport(icaoCode, 'arrival', 12)) as FlightInfoExtended[];
    }

    try {
      const headers = await tokenManager.getHeaders();
      const lamin = airport.lat - radiusDeg;
      const lamax = airport.lat + radiusDeg;
      const lomin = airport.lng - radiusDeg;
      const lomax = airport.lng + radiusDeg;

      const res = await fetch(
        `${BASE_URL}/states/all?lamin=${lamin}&lamax=${lamax}&lomin=${lomin}&lomax=${lomax}&extended=1`,
        { headers, signal: AbortSignal.timeout(15000) }
      );
      if (!res.ok) return [];

      const data = await res.json();
      if (!data.states) return [];

      return data.states
        .map((sv: unknown[]) => parseStateVector(sv))
        .filter((s: OpenSkyState) => s.callsign) // Only flights with callsign
        .map((s: OpenSkyState) => stateToFlightInfo(s));
    } catch {
      return [];
    }
  }

  // ── Track a specific flight by callsign ──────────────
  async getAircraftState(callsign: string): Promise<FlightInfoExtended | null> {
    try {
      const headers = await tokenManager.getHeaders();
      // First try: query all states and filter by callsign
      // For a specific callsign, we must scan all states (4 credits)
      const res = await fetch(`${BASE_URL}/states/all`, {
        headers,
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) return null;

      const data = await res.json();
      if (!data.states) return null;

      const normalizedCallsign = callsign.replace(/\s/g, '').toUpperCase();

      for (const sv of data.states) {
        const state = parseStateVector(sv);
        const stateCallsign = state.callsign?.replace(/\s/g, '').toUpperCase();
        if (stateCallsign === normalizedCallsign || stateCallsign === `${normalizedCallsign}`) {
          return stateToFlightInfo(state);
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  // ── Historical: arrivals/departures (yesterday's data) ──
  async getFlightsByAirport(
    icaoCode: string,
    type: 'arrival' | 'departure' = 'arrival',
    hoursBack: number = 24
  ): Promise<FlightInfoExtended[]> {
    try {
      const headers = await tokenManager.getHeaders();
      const now = Math.floor(Date.now() / 1000);
      // Arrivals/departures are batch processed — only previous day available
      // Use wider window to increase chance of data
      const begin = now - hoursBack * 3600;
      const endpoint = type === 'arrival' ? 'arrival' : 'departure';

      const res = await fetch(
        `${BASE_URL}/flights/${endpoint}?airport=${icaoCode}&begin=${begin}&end=${now}`,
        { headers, signal: AbortSignal.timeout(15000) }
      );
      if (!res.ok) return [];

      const flights: OpenSkyFlight[] = await res.json();

      return flights.map((f) => ({
        flightNumber: f.callsign?.trim() || f.icao24,
        status: type === 'arrival' ? 'ARRIVED' : 'DEPARTED',
        eta: type === 'arrival' ? new Date(f.lastSeen * 1000) : undefined,
        etd: type === 'departure' ? new Date(f.firstSeen * 1000) : undefined,
        icao24: f.icao24,
        departure: f.estDepartureAirport ?? undefined,
        arrival: f.estArrivalAirport ?? undefined,
        source: 'OpenSky',
      }));
    } catch {
      return [];
    }
  }

  // ── Aircraft trajectory/track ──────────────────────
  async getTrack(
    icao24: string,
    time: number = 0
  ): Promise<{ callsign: string | null; path: Array<{ time: Date; lat: number; lng: number; alt: number; heading: number; on_ground: boolean }> } | null> {
    try {
      const headers = await tokenManager.getHeaders();
      const res = await fetch(
        `${BASE_URL}/tracks/all?icao24=${icao24.toLowerCase()}&time=${time}`,
        { headers, signal: AbortSignal.timeout(15000) }
      );
      if (!res.ok) return null;

      const track: OpenSkyTrack = await res.json();
      return {
        callsign: track.callsign,
        path: track.path.map((wp) => ({
          time: new Date((wp[0] as number) * 1000),
          lat: (wp[1] as number) || 0,
          lng: (wp[2] as number) || 0,
          alt: (wp[3] as number) || 0,
          heading: (wp[4] as number) || 0,
          on_ground: wp[5] as boolean,
        })),
      };
    } catch {
      return null;
    }
  }
}

export const opensky = new OpenSkyConnector();
export { AIRPORT_COORDS };
