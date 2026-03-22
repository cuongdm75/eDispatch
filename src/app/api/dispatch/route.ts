import { runScheduler } from '@/lib/engine/scheduler';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { locationId, date } = body;

  if (!locationId) {
    return NextResponse.json({ error: 'locationId is required' }, { status: 400 });
  }

  const result = await runScheduler(locationId, date ? new Date(date) : new Date());

  return NextResponse.json({ data: result });
}
