import type { FlightInfo } from './flightradar24';
import type { FlightPlan } from './flightaware';

type TrackingMode = 'mock' | 'live' | 'opensky' | 'mixed';

function getMode(): TrackingMode {
  const mode = process.env.FLIGHT_TRACKING_MODE || 'mock';
  if (['mock', 'live', 'opensky', 'mixed'].includes(mode)) {
    return mode as TrackingMode;
  }
  return 'mock';
}

export interface FlightTrackingResult {
  source: string;
  mode: string;
  data: FlightInfo | FlightInfo[] | FlightPlan | null;
  error?: string;
}

export interface HealthStatus {
  source: string;
  status: 'ok' | 'error' | 'disabled';
  mode: string;
  message?: string;
}

export async function queryFlightFromAllSources(flightNumber: string): Promise<FlightTrackingResult[]> {
  const mode = getMode();
  const results: FlightTrackingResult[] = [];

  // OpenSky — always available (free)
  if (mode !== 'mock') {
    try {
      const { opensky } = await import('./opensky');
      const data = await opensky.getAircraftState(flightNumber);
      results.push({ source: 'OpenSky Network', mode: 'live', data });
    } catch (err) {
      results.push({ source: 'OpenSky Network', mode: 'live', data: null, error: (err as Error).message });
    }
  }

  // FlightAware
  if (mode === 'live' || mode === 'mixed') {
    try {
      const { flightawareReal } = await import('./flightaware');
      const data = await flightawareReal.trackFlight(flightNumber);
      results.push({
        source: 'FlightAware',
        mode: process.env.FLIGHTAWARE_API_KEY ? 'live' : 'no-key',
        data: data.position || { flightNumber, status: data.status },
      });
    } catch (err) {
      results.push({ source: 'FlightAware', mode: 'error', data: null, error: (err as Error).message });
    }
  }

  // FlightRadar24
  if (mode === 'live') {
    try {
      const { flightradar24Real } = await import('./flightradar24');
      const data = await flightradar24Real.getFlightStatus(flightNumber);
      results.push({
        source: 'FlightRadar24',
        mode: process.env.FLIGHTRADAR24_TOKEN ? 'live' : 'no-key',
        data,
      });
    } catch (err) {
      results.push({ source: 'FlightRadar24', mode: 'error', data: null, error: (err as Error).message });
    }
  }

  // If mock mode, use mocks
  if (mode === 'mock') {
    const { flightradar24Mock } = await import('./flightradar24');
    const { flightawareMock } = await import('./flightaware');

    const [fr24Data, faData] = await Promise.all([
      flightradar24Mock.getFlightStatus(flightNumber),
      flightawareMock.trackFlight(flightNumber),
    ]);

    results.push(
      { source: 'FlightRadar24', mode: 'mock', data: fr24Data },
      { source: 'FlightAware', mode: 'mock', data: { flightNumber, status: faData.status } }
    );
  }

  return results;
}

export async function queryAirportFromAllSources(
  icaoCode: string,
  type: 'arrival' | 'departure' = 'arrival'
): Promise<FlightTrackingResult[]> {
  const mode = getMode();
  const results: FlightTrackingResult[] = [];

  // OpenSky — real-time bounding box (live aircraft near airport)
  if (mode !== 'mock') {
    try {
      const { opensky } = await import('./opensky');
      const data = await opensky.getLiveFlightsNearAirport(icaoCode);
      results.push({ source: 'OpenSky Network', mode: 'live', data });
    } catch (err) {
      results.push({ source: 'OpenSky Network', mode: 'live', data: null, error: (err as Error).message });
    }
  }

  // FlightAware
  if (mode === 'live' || mode === 'mixed') {
    try {
      const { flightawareReal } = await import('./flightaware');
      const faType = type === 'arrival' ? 'arrivals' : 'departures';
      const data = await flightawareReal.getAirportFlights(icaoCode, faType as 'arrivals' | 'departures');
      results.push({
        source: 'FlightAware',
        mode: process.env.FLIGHTAWARE_API_KEY ? 'live' : 'no-key',
        data,
      });
    } catch (err) {
      results.push({ source: 'FlightAware', mode: 'error', data: null, error: (err as Error).message });
    }
  }

  // FlightRadar24
  if (mode === 'live') {
    try {
      const { flightradar24Real } = await import('./flightradar24');
      const data = await flightradar24Real.getFlightsByAirport(icaoCode, 6);
      results.push({
        source: 'FlightRadar24',
        mode: process.env.FLIGHTRADAR24_TOKEN ? 'live' : 'no-key',
        data,
      });
    } catch (err) {
      results.push({ source: 'FlightRadar24', mode: 'error', data: null, error: (err as Error).message });
    }
  }

  // Mock
  if (mode === 'mock') {
    const { flightradar24Mock } = await import('./flightradar24');
    const data = await flightradar24Mock.getFlightsByAirport(icaoCode, 6);
    results.push({ source: 'FlightRadar24', mode: 'mock', data });
    results.push({ source: 'FlightAware', mode: 'mock', data: [] });
  }

  return results;
}

export async function getTrackingHealthStatus(): Promise<HealthStatus[]> {
  const mode = getMode();
  const statuses: HealthStatus[] = [];

  // OpenSky
  if (mode !== 'mock') {
    try {
      const { opensky } = await import('./opensky');
      const health = await opensky.healthCheck();
      statuses.push({ source: 'OpenSky Network', mode: 'live', ...health });
    } catch {
      statuses.push({ source: 'OpenSky Network', status: 'error', mode: 'live', message: 'Import failed' });
    }
  } else {
    statuses.push({ source: 'OpenSky Network', status: 'disabled', mode: 'mock', message: 'Mock mode' });
  }

  // FlightAware
  if (mode === 'live' || mode === 'mixed') {
    if (process.env.FLIGHTAWARE_API_KEY) {
      try {
        const { flightawareReal } = await import('./flightaware');
        const health = await flightawareReal.healthCheck();
        statuses.push({ source: 'FlightAware', mode: 'live', ...health });
      } catch {
        statuses.push({ source: 'FlightAware', status: 'error', mode: 'live', message: 'Import failed' });
      }
    } else {
      statuses.push({ source: 'FlightAware', status: 'error', mode: 'no-key', message: 'FLIGHTAWARE_API_KEY not set' });
    }
  } else {
    statuses.push({ source: 'FlightAware', status: 'ok', mode: 'mock' });
  }

  // FlightRadar24
  if (mode === 'live') {
    if (process.env.FLIGHTRADAR24_TOKEN) {
      try {
        const { flightradar24Real } = await import('./flightradar24');
        const health = await flightradar24Real.healthCheck();
        statuses.push({ source: 'FlightRadar24', mode: 'live', ...health });
      } catch {
        statuses.push({ source: 'FlightRadar24', status: 'error', mode: 'live', message: 'Import failed' });
      }
    } else {
      statuses.push({ source: 'FlightRadar24', status: 'error', mode: 'no-key', message: 'FLIGHTRADAR24_TOKEN not set' });
    }
  } else {
    statuses.push({ source: 'FlightRadar24', status: 'ok', mode: 'mock' });
  }

  // Airport FIS (always mock for now)
  statuses.push({ source: 'Airport FIS', status: 'ok', mode: 'mock' });

  return statuses;
}
