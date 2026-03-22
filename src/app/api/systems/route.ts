import { hrmsConnector } from '@/lib/mcp/hrms-connector';
import { cmmsConnector } from '@/lib/mcp/cmms-connector';
import { qqmsConnector } from '@/lib/mcp/qqms-connector';
import { einvoiceConnector } from '@/lib/mcp/einvoice-connector';
import { flightTrackingMCP } from '@/lib/mcp/flight-tracking-connector';
import { getTrackingHealthStatus } from '@/lib/flight-tracking/connector-factory';
import { NextResponse } from 'next/server';

export async function GET() {
  const [mcpResults, flightTracking] = await Promise.all([
    Promise.all([
      hrmsConnector.healthCheck().then((r) => ({ system: 'HRMS', ...r })),
      cmmsConnector.healthCheck().then((r) => ({ system: 'CMMS', ...r })),
      qqmsConnector.healthCheck().then((r) => ({ system: 'QQMS', ...r })),
      einvoiceConnector.healthCheck().then((r) => ({ system: 'eInvoice', ...r })),
      flightTrackingMCP.healthCheck().then((r) => ({ system: 'Flight Tracking MCP', ...r })),
    ]),
    getTrackingHealthStatus(),
  ]);

  return NextResponse.json({
    data: {
      mcp: mcpResults,
      flightTracking: flightTracking.map((s) => ({
        source: s.source,
        status: s.status,
        mode: s.mode,
        message: s.message,
      })),
    },
  });
}
