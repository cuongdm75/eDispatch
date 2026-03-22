---
name: dispatch-operations
description: Aviation fuel dispatch domain knowledge. Scheduling algorithms, staff/vehicle assignment, MCP connector patterns, flight tracking integration, dispatch state machines. Use when building scheduling engine, dispatch logic, MCP connectors, or flight tracking features.
---

# Dispatch Operations — Aviation Fuel Refueling

> **Purpose:** Domain-specific knowledge for building the eDispatch system. Covers scheduling, assignment, state machines, integration patterns, and aviation fuel operations.

## 🏗️ Domain Model

### Core Entities & Relationships

```
FlightSchedule (Fixed/Seasonal/Charter/VIP)
    ↓ generates
FuelingOrder (PENDING → ASSIGNED → IN_PROGRESS → COMPLETED)
    ↓ dispatched via
DispatchAssignment
    ├── Staff (Level 1 / Level 2)
    └── Vehicle (Tanker / Hydrant Dispenser)
         ├── VehicleInspection (from CMMS)
         ├── FuelInventory (from QQMS)
         └── FuelQuality (from QQMS)
```

### Flight Types & Priority

| Type | Priority | Staff Level | Notes |
|------|----------|-------------|-------|
| VIP | 1 (highest) | Level 2 required | Premium service, strict timing |
| Charter | 2 | Level 2 preferred | Variable schedule |
| Fixed | 3 | Level 1 or 2 | Routine daily flights |
| Seasonal | 4 | Level 1 or 2 | Periodic schedule |

---

## 🔄 Dispatch State Machine

```
PENDING ──→ ASSIGNED ──→ IN_PROGRESS ──→ COMPLETED
   │            │              │
   └──→ CANCELLED ←────────────┘
```

### Transition Rules

| From | To | Trigger | Validation |
|------|----|---------|------------|
| PENDING | ASSIGNED | Auto-scheduler or manual | Staff qualified + Vehicle operational |
| ASSIGNED | IN_PROGRESS | Operator check-in | Vehicle at bay, fuel quality OK |
| IN_PROGRESS | COMPLETED | Fueling done | Volume recorded, work hours logged |
| Any | CANCELLED | Flight cancelled / rescheduled | Release staff + vehicle |

---

## 🧠 Scheduling Algorithm

### Staff Assignment Logic

```
1. Get all qualified staff for location
2. For Level 2 flights:
   → Assign Level 2 staff ONLY
3. For Level 1 flights:
   → Try Level 1 staff first
   → Fallback: Level 2 staff (if no Level 1 available)
4. Balance workload: prefer staff with fewer assignments today
5. Check certifications via HRMS before final assignment
```

### Vehicle Assignment Logic

```
1. Get available vehicles at location
2. Pre-checks (ALL must pass):
   a. Daily inspection PASSED (CMMS)
   b. Periodic inspection current (CMMS)
   c. Sufficient fuel on board (QQMS)
   d. Quality certificates valid (QQMS)
3. Match vehicle type to bay:
   → Hydrant bay → Hydrant Dispenser
   → Remote bay → Tanker Truck
4. Minimize empty runs: assign nearest available vehicle
```

### Optimization Rules

1. **Minimize Level 2 waste**: Never assign Level 2 staff to Level 1 tasks if Level 1 staff available
2. **Balance workload**: Distribute assignments evenly across staff/vehicles
3. **Minimize travel**: Assign closest available vehicle to parking bay
4. **Re-optimize on changes**: When flight delayed/bay changed, re-run assignment for affected orders

---

## 🔌 MCP Connector Pattern

### Interface Contract

Every MCP connector MUST implement:

```typescript
interface MCPConnector {
  name: string;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  healthCheck(): Promise<{ status: 'ok' | 'error'; message?: string }>;
}
```

### Connector Registry

| System | Connector | Direction | Key Methods |
|--------|-----------|-----------|-------------|
| **HRMS** | `hrms-connector` | Query + Push | `getQualifiedStaff()`, `validateCertifications()`, `submitWorkHours()` |
| **CMMS** | `cmms-connector` | Query | `getDailyInspection()`, `getPeriodicInspection()`, `isVehicleOperational()` |
| **QQMS** | `qqms-connector` | Query | `getVehicleFuelLevel()`, `validateFuelQuality()`, `checkFuelCertificates()` |
| **eInvoice** | `einvoice-connector` | Push + Receive | `pushAssignment()`, `receiveFuelingResult()` |

### eInvoice — Vietnam-Specific Flow

> **IMPORTANT**: eInvoice là hệ thống hóa đơn điện tử riêng biệt tại VN. eDispatch KHÔNG xử lý hóa đơn.

```
eDispatch ──push──→ eInvoice System
  (assignment schedule info)     ↓
                            [Fueling done]
                                 ↓
eDispatch ←──receive── eInvoice System
  (result: volume, time, confirmation)
```

- `pushAssignment(orderId, flightInfo, schedule)` → Gửi thông tin lịch nạp
- `receiveFuelingResult(orderId)` → Nhận kết quả đã nạp xong

### Mock → Production Pattern

```typescript
const connector = process.env.MCP_MODE === 'production'
  ? new RealHRMSConnector(config)
  : new MockHRMSConnector();
```

---

## ✈️ Flight Tracking Integration

### Data Sources (Priority Order)

| Priority | Source | Best For |
|----------|--------|----------|
| 1 (highest) | Airport FIS | Bay assignments, official times |
| 2 | FlightAware | Flight plans, fuel requirements |
| 3 | FlightRadar24 | Real-time position, ETA |

### Event System

```typescript
type FlightEvent =
  | { type: 'FLIGHT_DELAYED'; flightId: string; newETA: Date }
  | { type: 'FLIGHT_LANDED'; flightId: string; actualTime: Date }
  | { type: 'FLIGHT_CANCELLED'; flightId: string }
  | { type: 'BAY_CHANGED'; flightId: string; newBay: string }
```

### Auto-Reschedule Rules

| Event | Action |
|-------|--------|
| `FLIGHT_DELAYED` | Push fueling order time forward, re-optimize vehicle routing |
| `FLIGHT_LANDED` | Confirm fueling order, dispatch assigned vehicle |
| `FLIGHT_CANCELLED` | Cancel fueling order, release staff + vehicle |
| `BAY_CHANGED` | Re-route vehicle to new bay, re-optimize if closer vehicle available |

---

## 📋 Electronic Fueling Ticket (e-Ticket)

Digital replacement for paper fueling tickets:

```typescript
interface FuelingTicket {
  id: string;
  orderId: string;
  agentId: string;
  volumeL15: number;       // Volume at 15°C
  temperature: number;
  density: number;
  meterStart: number;
  meterEnd: number;
  startTime: Date;
  endTime: Date;
  pilotSignature: string;  // Base64 canvas image
  photos?: string[];       // Evidence photos
  status: 'DRAFT' | 'COMPLETED';
}
```

Flow: Start fueling → Enter meter readings → Enter volume → Pilot signs → Submit → Auto-generate WorkLog

---

## 📝 Audit Trail Pattern

Log ALL state changes for compliance:

```typescript
interface AuditLog {
  entityType: 'FuelingOrder' | 'DispatchAssignment' | 'Vehicle' | 'Staff';
  entityId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'STATUS_CHANGE' | 'REASSIGN';
  previousValue: string | null;  // JSON
  newValue: string | null;       // JSON
  userId: string;
  timestamp: Date;
  reason?: string;               // Required for manual overrides
}
```

---

## ⛽ Misfueling Prevention

Before confirming dispatch:
1. Check `Aircraft.fuelType` matches `Vehicle.fuelType`
2. If mismatch → **BLOCK** assignment, show red alert
3. Log attempt in audit trail
4. Only Supervisor can override (with mandatory reason)

---

## 📊 Key Metrics

Track these in the dispatch dashboard:

| Metric | Formula |
|--------|---------|
| **Completion Rate** | completed_orders / total_orders × 100 |
| **On-Time Rate** | orders_started_within_window / completed_orders × 100 |
| **Staff Utilization** | assigned_hours / available_hours × 100 |
| **Vehicle Utilization** | active_time / total_available_time × 100 |
| **Level 2 Efficiency** | level2_on_level2_tasks / total_level2_assignments × 100 |

---

## 🔴 Critical Rules

1. **NEVER dispatch without pre-checks**: Vehicle must pass CMMS inspection + QQMS fuel/quality check
2. **NEVER assign unqualified staff**: Level 2 flights require Level 2 certified staff
3. **ALWAYS log work hours**: Every completed fueling order must generate a WorkLog entry
4. **ALWAYS react to flight events**: Delayed/cancelled flights must auto-update dispatch
5. **ALWAYS track fuel quantity**: Record volume dispensed for invoicing and inventory
