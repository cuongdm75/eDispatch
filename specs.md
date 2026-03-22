# eDispatch — Aviation Fuel Refueling Operations Management

> Hệ thống quản lý điều phối tra nạp nhiên liệu hàng không — tự động lập lịch, phân công nhân sự/xe, theo dõi chuyến bay real-time, và tích hợp hệ thống doanh nghiệp.

## Tech Stack

- **Frontend + Backend**: Next.js 14 (App Router) + TypeScript
- **ORM**: Prisma
- **Database**: SQLite (dev) → PostgreSQL (production)
- **UI**: Tailwind CSS, Lucide Icons, date-fns
- **Language**: Vietnamese UI, English code/comments

---

## Personas

| Persona | Vai trò | Sử dụng |
|---------|---------|---------|
| **Dispatcher** | Điều phối viên tại phòng điều hành | Dashboard, assign lịch, xử lý sự cố |
| **Fueling Agent** | Nhân viên tra nạp tại sân đỗ | Mobile app, e-ticket, check-in, chữ ký pilot |
| **Supervisor** | Giám sát ca trực | Overview, approve overrides, audit |
| **Manager** | Quản lý vận hành | Reports, analytics, audit trail |
| **Pilot** | Phi công nhận fuel | Digital signature xác nhận |

---

## Phase 1: MVP — Core Dispatch

### 1. Auto-Scheduling Engine

**Mô tả**: Tự động sinh lịch tra nạp từ lịch bay.

- Load flight schedules cho ngày/location (Fixed, Seasonal, Charter, VIP)
- Sinh `FuelingOrder` cho mỗi chuyến bay
- Priority: VIP > Charter > Fixed > Seasonal
- Auto-re-schedule khi flight bị delay/cancel/bay change

### 2. Smart Staff Assignment

**Mô tả**: Phân công nhân sự theo năng lực.

- Level 2 flights → Level 2 staff only
- Level 1 flights → Level 1 first, fallback Level 2 nếu thiếu
- Balance workload đều giữa nhân sự
- Verify certification qua HRMS (MCP) trước khi assign

### 3. Vehicle Dispatching

**Mô tả**: Phân xe bồn/xe hydrant với pre-check.

- Daily inspection PASSED (từ CMMS)
- Periodic inspection current (từ CMMS)
- Sufficient fuel on board (từ QQMS)
- Quality certificates valid (từ QQMS)
- **Misfueling prevention**: Verify đúng loại fuel vs aircraft fuel type
- Match vehicle type: Hydrant bay → Hydrant Dispenser, Remote bay → Tanker

### 4. Flight Data Integration

**Mô tả**: Theo dõi chuyến bay real-time từ nhiều nguồn.

| Source | Priority | Data |
|--------|----------|------|
| Airport FIS | 1 (cao nhất) | Bay assignment, official times |
| FlightAware | 2 | Flight plan, fuel requirements |
| FlightRadar24 | 3 | Real-time position, ETA |

**Events tự động xử lý**:
- `FLIGHT_DELAYED` → push fueling order time
- `FLIGHT_LANDED` → confirm order, dispatch vehicle
- `FLIGHT_CANCELLED` → cancel order, release staff + vehicle
- `BAY_CHANGED` → re-route vehicle to new bay

### 5. MCP Integration Framework

**Mô tả**: Kết nối hệ thống doanh nghiệp qua MCP protocol (mock → real).

| System | Hướng | Chức năng |
|--------|-------|-----------|
| **HRMS** | Query | Staff qualifications, certifications, training status |
| **HRMS** | Push | Work hours cho payroll |
| **CMMS** | Query | Inspection status (daily + periodic), vehicle readiness |
| **QQMS** | Query | Fuel level, quality certificates |
| **eInvoice** | Push | **Gửi thông tin assignment + lịch nạp** |
| **eInvoice** | Receive | **Nhận kết quả đã nạp xong** (volume, time, confirmation) |

> **Lưu ý eInvoice**: Hệ thống hóa đơn điện tử VN là riêng biệt. eDispatch chỉ đẩy lịch và nhận kết quả — KHÔNG xử lý hóa đơn.

### 6. GPS Vehicle Tracking ★ NEW

**Mô tả**: Theo dõi vị trí xe bồn real-time trên bản đồ sân bay.

- Hiển thị vị trí tất cả xe trên airport layout map
- Auto-suggest xe gần nhất khi dispatch
- Thêm `lat`, `lng`, `lastPing`, `heading` vào Vehicle model
- Geofencing: alert khi xe ra khỏi khu vực cho phép

### 7. Electronic Fueling Ticket (e-Ticket) ★ NEW

**Mô tả**: Phiếu tra nạp điện tử thay giấy.

Fields:
- `volumeL15` — lượng fuel (L15)
- `temperature`, `density`
- `meterStart`, `meterEnd`
- `startTime`, `endTime`
- `pilotSignature` — Base64 chữ ký pilot
- `agentId` — nhân viên tra nạp
- `photos` — ảnh evidence (optional)

Flow: `FuelingOrder` → START → nhập số liệu → pilot ký → COMPLETE → auto-generate WorkLog

### 8. Audit Trail ★ NEW

**Mô tả**: Log toàn bộ thay đổi cho truy vết và compliance.

- Mọi status transition (PENDING → ASSIGNED → ...)
- Mọi manual override / reassignment
- Mọi thay đổi schedule (auto hoặc manual)
- Fields: `entityType`, `entityId`, `action`, `previousValue`, `newValue`, `userId`, `timestamp`, `reason`

### 9. Digital Signature ★ NEW

**Mô tả**: Pilot ký điện tử xác nhận nhận fuel.

- Signature pad component (canvas → Base64)
- Gắn vào e-Ticket khi fueling hoàn tất
- Lưu trữ vĩnh viễn làm bằng chứng pháp lý
- Hỗ trợ touch (tablet) và mouse (desktop)

### 10. Dashboard & UI

**Main Dashboard**:
- Dispatch board (timeline/Gantt view)
- Live flight tracker panel
- Vehicle map (GPS tracking)
- Today's statistics + alerts
- Quick actions

**Các trang**:
| Page | Chức năng |
|------|-----------|
| `/` | Main Dashboard |
| `/flights` | Flight Schedule Board + parking bay map |
| `/dispatch` | Dispatch list, drag-drop reassign, auto-dispatch |
| `/staff` | Staff roster, qualifications, availability |
| `/vehicles` | Fleet overview, inspection, fuel levels, GPS map |
| `/requests` | Multi-channel requests (Zalo/Phone/Email) → convert to order |
| `/systems` | MCP status, flight tracking status, config |
| `/audit` | Audit trail viewer, filters, export |

---

## Phase 2: Enhancement

### 11. Mobile Ramp App (PWA)

- Progressive Web App cho nhân viên sân đỗ
- Check-in/out dispatch assignment
- Nhập e-Ticket, capture pilot signature
- Report issues với ảnh + GPS
- Offline-capable

### 12. Fuel Price Management

- Database giá fuel theo nhà cung cấp, location
- Contract fuel vs spot price comparison
- Tankering calculation: mang fuel từ sân bay giá rẻ hơn?

### 13. Route Optimization

- Tối ưu thứ tự phục vụ bay cho mỗi xe
- Minimize quãng đường trống giữa các assignment
- Xét constraint: bay time window, fuel on board

### 14. Tank Farm Monitoring

- Dashboard mực bồn chứa chính (real-time từ QQMS)
- Auto-alert khi dưới min level
- Forecast nhu cầu fuel dựa trên lịch bay ngày mai

### 15. Digital Safety Checklist

- Checklist an toàn trước/sau tra nạp
- Ảnh evidence, GPS stamp, timestamp
- Block fueling nếu checklist chưa complete

---

## Phase 3: Intelligence

### 16. Predictive Analytics

- ML predict fuel demand theo lịch bay + historical
- Anomaly detection cho fuel consumption
- Staff shortage forecast

### 17. SAP/ERP Integration

- Export dữ liệu tài chính sang SAP
- Sync master data (customer, product)

---

## Database Schema Summary

### Core Models

| Model | Purpose |
|-------|---------|
| `Location` | Airport/depot locations |
| `FlightSchedule` | Flight entries (Fixed/Seasonal/Charter/VIP) |
| `FuelingOrder` | Individual fueling order → flight |
| `Staff` | Personnel + qualifications (L1/L2) |
| `Vehicle` | Refueling vehicles + GPS position |
| `DispatchAssignment` | Links order ↔ staff + vehicle |
| `FuelingTicket` | ★ Electronic fueling record |
| `CustomerRequest` | Incoming requests (Zalo/Phone/Email) |
| `VehicleInspection` | Daily/periodic inspection records |
| `FuelInventory` | Fuel quantity/quality per vehicle/tank |
| `WorkLog` | Post-fueling work hours for payroll |
| `FlightTracking` | Real-time flight data from external |
| `ParkingBay` | Airport bay/stand assignments |
| `AuditLog` | ★ Change tracking for compliance |

### Key Enums

- `FlightType`: FIXED, SEASONAL, CHARTER, VIP
- `FuelingLevel`: LEVEL_1, LEVEL_2
- `VehicleType`: TANKER_TRUCK, HYDRANT_DISPENSER
- `OrderStatus`: PENDING, ASSIGNED, IN_PROGRESS, COMPLETED, CANCELLED
- `ChannelType`: ZALO, PHONE, EMAIL, SYSTEM
- `InspectionStatus`: PASSED, FAILED, PENDING
- `FlightDataSource`: FLIGHTRADAR24, FLIGHTAWARE, AIRPORT_FIS, MANUAL
- `FlightStatus`: SCHEDULED, EN_ROUTE, DELAYED, LANDED, DEPARTED, CANCELLED

---

## Dispatch State Machine

```
PENDING ──→ ASSIGNED ──→ IN_PROGRESS ──→ COMPLETED
   │            │              │
   └──→ CANCELLED ←────────────┘
```

| From | To | Trigger | Validation |
|------|----|---------|------------|
| PENDING | ASSIGNED | Auto-scheduler / manual | Staff qualified + Vehicle operational |
| ASSIGNED | IN_PROGRESS | Agent check-in (e-Ticket started) | Vehicle at bay, fuel quality OK |
| IN_PROGRESS | COMPLETED | e-Ticket submitted + pilot signed | Volume recorded, work hours logged |
| Any | CANCELLED | Flight cancelled / rescheduled | Release staff + vehicle, audit log |

---

## Phân biệt với đối thủ

| eDispatch | Đối thủ (Varec, JetOne, FuelerLinx) |
|-----------|-------------------------------------|
| ✅ Multi-source flight tracking merge (FR24 + FlightAware + FIS) | Thường chỉ 1 source |
| ✅ MCP protocol integration (modern, extensible) | Proprietary integration |
| ✅ Staff Level 1/2 matching algorithm | Manual assignment |
| ✅ Open architecture (Next.js, self-hosted) | Closed, expensive license |
| ✅ Vietnamese operation context (Zalo, eInvoice VN) | Western market focus |