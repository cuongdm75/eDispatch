import { MCPConnector, MCPTool, MCPResource } from './mcp-client';
import { flightEvents, type FlightEvent } from './flight-events';
import { opensky, AIRPORT_COORDS, type FlightInfoExtended } from '../flight-tracking/opensky';
import { getTrackingHealthStatus } from '../flight-tracking/connector-factory';

// ── MCP Tool Definitions ─────────────────────────────
const TOOLS: MCPTool[] = [
  {
    name: 'get_live_flights',
    description: 'Lấy danh sách máy bay đang bay gần sân bay (real-time, bounding box ~100km). Dùng OpenSky ADS-B data.',
    inputSchema: {
      type: 'object',
      properties: {
        airport: { type: 'string', description: 'ICAO code sân bay (VD: VVTS, KJFK, EGLL)' },
        radius: { type: 'string', description: 'Bán kính (degrees), mặc định 1.0 (~100km)' },
      },
      required: ['airport'],
    },
  },
  {
    name: 'track_flight',
    description: 'Theo dõi vị trí 1 chuyến bay cụ thể qua callsign. Tra cứu toàn bộ state vectors.',
    inputSchema: {
      type: 'object',
      properties: {
        callsign: { type: 'string', description: 'Callsign hoặc flight number (VD: VN363, HVN363)' },
      },
      required: ['callsign'],
    },
  },
  {
    name: 'get_flight_history',
    description: 'Lịch sử arrivals/departures tại sân bay. Lưu ý: OpenSky chỉ có dữ liệu hôm qua trở về trước.',
    inputSchema: {
      type: 'object',
      properties: {
        airport: { type: 'string', description: 'ICAO code sân bay' },
        type: { type: 'string', description: 'Loại: arrival hoặc departure', enum: ['arrival', 'departure'] },
        hours: { type: 'string', description: 'Số giờ tra cứu (mặc định 24, tối đa 48)' },
      },
      required: ['airport'],
    },
  },
  {
    name: 'get_flight_track',
    description: 'Lấy trajectory (đường bay) của aircraft qua ICAO24 transponder address. Dùng cho tracking chi tiết.',
    inputSchema: {
      type: 'object',
      properties: {
        icao24: { type: 'string', description: 'ICAO24 hex address (VD: 3c4b26)' },
        time: { type: 'string', description: 'Unix timestamp (0 = live track)' },
      },
      required: ['icao24'],
    },
  },
  {
    name: 'get_health',
    description: 'Kiểm tra trạng thái kết nối tất cả flight tracking APIs + credits còn lại.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_airport_info',
    description: 'Thông tin sân bay đã cấu hình (tọa độ, tên). Dùng để check coverage.',
    inputSchema: {
      type: 'object',
      properties: {
        airport: { type: 'string', description: 'ICAO code hoặc "all" để liệt kê tất cả' },
      },
    },
  },
  {
    name: 'emit_flight_event',
    description: 'Phát sự kiện flight (delay, landed, cancelled, bay_changed) để dispatch engine xử lý.',
    inputSchema: {
      type: 'object',
      properties: {
        event_type: {
          type: 'string',
          description: 'Loại sự kiện',
          enum: ['FLIGHT_DELAYED', 'FLIGHT_LANDED', 'FLIGHT_CANCELLED', 'BAY_CHANGED', 'FLIGHT_APPROACHING', 'FLIGHT_DEPARTED'],
        },
        flight_id: { type: 'string', description: 'Flight number hoặc callsign' },
        new_eta: { type: 'string', description: 'ISO datetime cho ETA mới (nếu delay)' },
        new_bay: { type: 'string', description: 'Bay mới (nếu bay_changed)' },
      },
      required: ['event_type', 'flight_id'],
    },
  },
  {
    name: 'get_recent_events',
    description: 'Xem các flight events gần đây (audit log).',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'string', description: 'Số events tối đa (mặc định 20)' },
        flight_id: { type: 'string', description: 'Lọc theo flight ID (optional)' },
      },
    },
  },
];

// ── MCP Resource Definitions ─────────────────────────
const RESOURCES: MCPResource[] = [
  { uri: 'flights://live/{airport}', name: 'Live Flights', description: 'Aircraft positions near airport', mimeType: 'application/json' },
  { uri: 'flights://track/{callsign}', name: 'Flight Track', description: 'Single flight position', mimeType: 'application/json' },
  { uri: 'flights://history/{airport}', name: 'Flight History', description: 'Historical arrivals/departures', mimeType: 'application/json' },
  { uri: 'flights://health', name: 'API Health', description: 'All source statuses', mimeType: 'application/json' },
  { uri: 'flights://events', name: 'Recent Events', description: 'Flight event log', mimeType: 'application/json' },
  { uri: 'flights://airports', name: 'Airport Registry', description: 'Configured airports with coordinates', mimeType: 'application/json' },
];

// ── Tool Executor ────────────────────────────────────
async function executeTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case 'get_live_flights': {
      const airport = (args.airport as string)?.toUpperCase();
      if (!airport) return { error: 'airport is required' };
      const radius = args.radius ? parseFloat(args.radius as string) : undefined;
      const flights = await opensky.getLiveFlightsNearAirport(airport, radius);
      return {
        airport,
        airportName: AIRPORT_COORDS[airport]?.name || 'Unknown',
        count: flights.length,
        flights,
        timestamp: new Date().toISOString(),
      };
    }

    case 'track_flight': {
      const callsign = (args.callsign as string)?.toUpperCase().trim();
      if (!callsign) return { error: 'callsign is required' };
      const result = await opensky.getAircraftState(callsign);
      return result || { flightNumber: callsign, status: 'NOT_FOUND', message: 'Aircraft not in OpenSky coverage' };
    }

    case 'get_flight_history': {
      const airport = (args.airport as string)?.toUpperCase();
      if (!airport) return { error: 'airport is required' };
      const type = (args.type as 'arrival' | 'departure') || 'arrival';
      const hours = args.hours ? parseInt(args.hours as string) : 24;
      const flights = await opensky.getFlightsByAirport(airport, type, Math.min(hours, 48));
      return { airport, type, hoursBack: hours, count: flights.length, flights };
    }

    case 'get_flight_track': {
      const icao24 = (args.icao24 as string)?.toLowerCase();
      if (!icao24) return { error: 'icao24 is required' };
      const time = args.time ? parseInt(args.time as string) : 0;
      const track = await opensky.getTrack(icao24, time);
      return track || { error: 'Track not available', icao24 };
    }

    case 'get_health': {
      const statuses = await getTrackingHealthStatus();
      return { sources: statuses, timestamp: new Date().toISOString() };
    }

    case 'get_airport_info': {
      const code = (args.airport as string)?.toUpperCase();
      if (code === 'ALL' || !code) {
        return {
          airports: Object.entries(AIRPORT_COORDS).map(([icao, info]) => ({
            icao, ...info,
          })),
        };
      }
      const airport = AIRPORT_COORDS[code];
      return airport ? { icao: code, ...airport } : { error: `Unknown airport: ${code}` };
    }

    case 'emit_flight_event': {
      const eventType = args.event_type as string;
      const flightId = args.flight_id as string;
      if (!eventType || !flightId) return { error: 'event_type and flight_id required' };

      const event: FlightEvent = buildFlightEvent(eventType, flightId, args);
      await flightEvents.emit(event);
      return { emitted: true, event, timestamp: new Date().toISOString() };
    }

    case 'get_recent_events': {
      const limit = args.limit ? parseInt(args.limit as string) : 20;
      const flightId = args.flight_id as string;
      const events = flightId
        ? flightEvents.getEventsByFlight(flightId)
        : flightEvents.getRecentEvents(limit);
      return { count: events.length, events };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

function buildFlightEvent(type: string, flightId: string, args: Record<string, unknown>): FlightEvent {
  const source = 'mcp-manual';
  switch (type) {
    case 'FLIGHT_DELAYED':
      return { type: 'FLIGHT_DELAYED', flightId, newETA: new Date(args.new_eta as string || Date.now()), source };
    case 'FLIGHT_LANDED':
      return { type: 'FLIGHT_LANDED', flightId, actualTime: new Date(), source };
    case 'FLIGHT_CANCELLED':
      return { type: 'FLIGHT_CANCELLED', flightId, source };
    case 'BAY_CHANGED':
      return { type: 'BAY_CHANGED', flightId, newBay: (args.new_bay as string) || 'UNKNOWN', source };
    case 'FLIGHT_APPROACHING':
      return { type: 'FLIGHT_APPROACHING', flightId, eta: new Date(args.new_eta as string || Date.now()), distanceKm: 0, altitude: 0, source };
    case 'FLIGHT_DEPARTED':
      return { type: 'FLIGHT_DEPARTED', flightId, actualTime: new Date(), source };
    default:
      return { type: 'FLIGHT_CANCELLED', flightId, source };
  }
}

// ── MCP Connector Class ──────────────────────────────
class FlightTrackingMCPConnector implements MCPConnector {
  name = 'Flight Tracking';
  tools = TOOLS;
  resources = RESOURCES;

  async connect(): Promise<void> {
    // Connection is lazy — APIs are called on demand
  }

  async disconnect(): Promise<void> {
    // Cleanup if needed
  }

  async healthCheck(): Promise<{ status: 'ok' | 'error'; message?: string; lastChecked: Date }> {
    try {
      const health = await opensky.healthCheck();
      return {
        status: health.status,
        message: health.message ? `OpenSky: ${health.message}` : undefined,
        lastChecked: new Date(),
      };
    } catch {
      return { status: 'error', message: 'Health check failed', lastChecked: new Date() };
    }
  }

  async executeTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    return executeTool(name, args);
  }
}

export const flightTrackingMCP = new FlightTrackingMCPConnector();
