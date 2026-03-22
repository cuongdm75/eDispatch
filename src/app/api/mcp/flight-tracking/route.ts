import { NextRequest, NextResponse } from 'next/server';
import { flightTrackingMCP } from '@/lib/mcp/flight-tracking-connector';

// GET — List available tools + resources + health
export async function GET() {
  const health = await flightTrackingMCP.healthCheck();

  return NextResponse.json({
    connector: flightTrackingMCP.name,
    status: health.status,
    message: health.message,
    tools: flightTrackingMCP.tools?.map((t) => ({
      name: t.name,
      description: t.description,
      parameters: t.inputSchema.properties,
      required: t.inputSchema.required || [],
    })),
    resources: flightTrackingMCP.resources,
    usage: {
      execute: 'POST /api/mcp/flight-tracking { tool, args }',
      example: {
        tool: 'get_live_flights',
        args: { airport: 'KJFK' },
      },
    },
  });
}

// POST — Execute a tool
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tool, args = {} } = body as { tool: string; args?: Record<string, unknown> };

    if (!tool) {
      return NextResponse.json({ error: 'Missing "tool" in request body' }, { status: 400 });
    }

    const validTools = flightTrackingMCP.tools?.map((t) => t.name) || [];
    if (!validTools.includes(tool)) {
      return NextResponse.json(
        { error: `Unknown tool: ${tool}`, available: validTools },
        { status: 400 }
      );
    }

    const result = await flightTrackingMCP.executeTool(tool, args);

    return NextResponse.json({
      tool,
      args,
      result,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'Tool execution failed', message: (err as Error).message },
      { status: 500 }
    );
  }
}
