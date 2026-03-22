import { NextRequest, NextResponse } from 'next/server';
import {
  queryFlightFromAllSources,
  queryAirportFromAllSources,
  getTrackingHealthStatus,
} from '@/lib/flight-tracking/connector-factory';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const flight = searchParams.get('flight');
  const airport = searchParams.get('airport');
  const type = (searchParams.get('type') as 'arrival' | 'departure') || 'arrival';

  const mode = process.env.FLIGHT_TRACKING_MODE || 'mock';
  const health = await getTrackingHealthStatus();

  if (flight) {
    const results = await queryFlightFromAllSources(flight);
    return NextResponse.json({
      query: { type: 'flight', flight },
      mode,
      health,
      results,
      timestamp: new Date().toISOString(),
    });
  }

  if (airport) {
    const results = await queryAirportFromAllSources(airport, type);
    return NextResponse.json({
      query: { type: 'airport', airport, direction: type },
      mode,
      health,
      results,
      timestamp: new Date().toISOString(),
    });
  }

  // No query — return health status only
  return NextResponse.json({
    query: null,
    mode,
    health,
    results: [],
    timestamp: new Date().toISOString(),
    usage: {
      examples: [
        '/api/flight-tracking/test?flight=VN123',
        '/api/flight-tracking/test?airport=VVTS&type=arrival',
        '/api/flight-tracking/test?airport=VVNB&type=departure',
      ],
    },
  });
}
