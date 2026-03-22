---
name: project-patterns
description: eDispatch project-specific code patterns. Next.js 14 App Router + TypeScript + Prisma + SQLite. Use when creating new API routes, pages, components, or MCP connectors to follow established conventions.
---

# Project Patterns — eDispatch

> **Purpose:** Give agents concrete, real code references to prevent hallucinated imports, wrong patterns, and inconsistent code.

## 🏗️ Architecture Overview

```
e:\eDispatch\
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── page.tsx           # Main Dashboard
│   │   ├── layout.tsx         # Root layout
│   │   ├── flights/page.tsx   # Flight schedule board
│   │   ├── dispatch/page.tsx  # Dispatch management
│   │   ├── staff/page.tsx     # Staff management
│   │   ├── vehicles/page.tsx  # Vehicle fleet
│   │   ├── requests/page.tsx  # Communication & requests
│   │   ├── systems/page.tsx   # MCP & integration status
│   │   └── api/               # API Route Handlers
│   │       ├── flights/
│   │       ├── orders/
│   │       ├── dispatch/
│   │       ├── staff/
│   │       ├── vehicles/
│   │       ├── requests/
│   │       └── seed/
│   ├── lib/
│   │   ├── prisma.ts          # Prisma client singleton
│   │   ├── mcp/               # MCP connectors
│   │   │   ├── mcp-client.ts  # Abstract interface
│   │   │   ├── hrms-connector.ts
│   │   │   ├── cmms-connector.ts
│   │   │   ├── qqms-connector.ts
│   │   │   └── einvoice-connector.ts
│   │   ├── engine/            # Auto-scheduling
│   │   │   ├── scheduler.ts
│   │   │   └── optimizer.ts
│   │   └── flight-tracking/   # External flight APIs
│   │       ├── flightradar24.ts
│   │       ├── flightaware.ts
│   │       ├── airport-fis.ts
│   │       └── tracker-service.ts
│   └── components/
│       ├── layout/            # Sidebar, Header
│       ├── dispatch/          # TimelineView, OrderCard
│       ├── flights/           # FlightTracker, ArrivalBoard, BayMap
│       └── common/            # StatusBadge, StatCard, DataTable
├── package.json
└── .agent/                    # This agent kit
```

## 📋 Pattern References

### API Route Handler (Next.js App Router)

```typescript
// src/app/api/orders/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const locationId = searchParams.get('locationId');
    const status = searchParams.get('status');

    const orders = await prisma.fuelingOrder.findMany({
      where: {
        ...(locationId && { locationId }),
        ...(status && { status: status as OrderStatus }),
      },
      include: {
        flight: true,
        assignments: { include: { staff: true, vehicle: true } },
      },
      orderBy: { scheduledTime: 'asc' },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error('Failed to fetch orders:', error);
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const order = await prisma.fuelingOrder.create({ data: body });
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error('Failed to create order:', error);
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    );
  }
}
```

### Prisma Client Singleton

```typescript
// src/lib/prisma.ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

### Page Component Pattern

```tsx
// src/app/dispatch/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { TimelineView } from '@/components/dispatch/TimelineView';
import { OrderCard } from '@/components/dispatch/OrderCard';

export default function DispatchPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      setOrders(data);
    } catch (error) {
      console.error('Failed to fetch:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="page-container">
      <header className="page-header">
        <h1>Dispatch Management</h1>
        <button onClick={handleAutoDispatch} className="btn-primary">
          Auto Dispatch
        </button>
      </header>
      <TimelineView orders={orders} />
    </div>
  );
}
```

### MCP Connector Pattern

```typescript
// src/lib/mcp/cmms-connector.ts
import { MCPConnector } from './mcp-client';

interface InspectionResult {
  vehicleId: string;
  date: string;
  status: 'PASSED' | 'FAILED' | 'PENDING';
  notes?: string;
}

class MockCMMSConnector implements MCPConnector {
  name = 'CMMS';

  async connect() { /* Mock: always succeeds */ }
  async disconnect() { /* Mock: no-op */ }

  async healthCheck() {
    return { status: 'ok' as const };
  }

  async getDailyInspection(vehicleId: string, date: string): Promise<InspectionResult> {
    // Mock data — replace with real MCP call in production
    return { vehicleId, date, status: 'PASSED' };
  }

  async isVehicleOperational(vehicleId: string): Promise<boolean> {
    const daily = await this.getDailyInspection(vehicleId, new Date().toISOString().split('T')[0]);
    return daily.status === 'PASSED';
  }
}

export const cmmsConnector = new MockCMMSConnector();
```

## 🔴 Critical Rules

### API Routes (Next.js App Router)
1. **ALWAYS** use `NextRequest` / `NextResponse` — NOT `req, res` (that's Pages Router)
2. **ALWAYS** wrap handlers in try/catch with proper error responses
3. **ALWAYS** import prisma from `@/lib/prisma` — NOT create new PrismaClient()
4. **ALWAYS** use `include` for related data — avoid N+1 queries
5. **NEVER** expose raw Prisma errors to client

### Frontend Pages
1. **ALWAYS** start with `'use client';` for interactive pages
2. **ALWAYS** use `fetch('/api/...')` for API calls (same origin)
3. **ALWAYS** handle loading and error states
4. **ALWAYS** use CSS modules or global design system — consistent theming

### MCP Connectors
1. **ALWAYS** implement the `MCPConnector` interface
2. **ALWAYS** provide mock data for development
3. **ALWAYS** include `healthCheck()` method
4. **ALWAYS** make connectors swappable (mock ↔ production)

### Database (Prisma)
1. **ALWAYS** use the singleton prisma instance
2. **ALWAYS** use `include` for eager loading related models
3. **ALWAYS** use transactions for multi-model updates
4. **NEVER** use raw SQL unless absolutely necessary

## 🧩 Common Imports Cheatsheet

```typescript
// Prisma
import { prisma } from '@/lib/prisma';
import { OrderStatus, FlightType, VehicleType } from '@prisma/client';

// Next.js API
import { NextRequest, NextResponse } from 'next/server';

// React
import { useState, useEffect, useCallback } from 'react';

// MCP Connectors
import { hrmsConnector } from '@/lib/mcp/hrms-connector';
import { cmmsConnector } from '@/lib/mcp/cmms-connector';
import { qqmsConnector } from '@/lib/mcp/qqms-connector';
import { einvoiceConnector } from '@/lib/mcp/einvoice-connector';

// Engine
import { scheduler } from '@/lib/engine/scheduler';
import { optimizer } from '@/lib/engine/optimizer';

// Flight Tracking
import { trackerService } from '@/lib/flight-tracking/tracker-service';
```
