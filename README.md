# eDispatch — Aviation Fuel Refueling Operations Management ✈️⛽

> Hệ thống quản lý điều phối tra nạp nhiên liệu hàng không — tự động lập lịch, phân công nhân sự/xe, theo dõi chuyến bay real-time, và tích hợp hệ thống doanh nghiệp qua Model Context Protocol (MCP).

## 🚀 Giới thiệu (Overview)

**eDispatch** là giải pháp phần mềm toàn diện dành cho hoạt động tra nạp nhiên liệu hàng không (Aviation Fuel Refueling). Hệ thống thay thế các quy trình điều phối thủ công bằng một **Auto-Scheduling Engine** thông minh, có khả năng tự động phân công nhân sự (theo chứng chỉ Level 1/Level 2) và phương tiện (Xe bồn/Hydrant Dispenser) dựa trên lịch bay và ưu tiên phục vụ (VIP, Charter, Fixed).

Điểm nổi bật của eDispatch là việc tích hợp sâu với hệ sinh thái công nghệ thông qua chuẩn **MCP (Model Context Protocol)**, cho phép kết nối dễ dàng với các phần mềm hiện hữu của doanh nghiệp (HRMS, CMMS, QQMS, eInvoice) mà không cần viết lại mã nguồn xử lý phức tạp. Ngoài ra, eDispatch có khả năng thu thập dữ liệu chuyến bay theo thời gian thực (Real-time Flight Tracking) từ OpenSky Network, FlightRadar24 và FlightAware để tự động điều chỉnh lịch nạp (Auto-reschedule) khi có thay đổi (Delay, Landed, Bay changed).

## ✨ Tính năng chính (Key Features)

- 🧠 **Auto-Scheduling Engine**: Tự động sinh lịch tra nạp, gán nhân sự phù hợp level (L1/L2) và điều phối xe bồn dựa trên tình trạng đăng kiểm và lượng xăng hiện có.
- 📡 **Multi-source Flight Tracking**: Tích hợp OpenSky Network, FlightRadar24, FlightAware để theo dõi chuyến bay real-time và update lịch nạp linh hoạt.
- 🔌 **MCP Integration Framework**: Chuẩn giao tiếp Model Context Protocol kết nối với:
  - **HRMS**: Kiểm tra chứng chỉ nhân viên, gửi giờ làm việc.
  - **CMMS**: Kiểm tra tình trạng xe, lịch bảo dưỡng.
  - **QQMS**: Kiểm tra chứng chỉ chất lượng nhiên liệu, lượng tồn chứa.
  - **eInvoice**: Gửi lịch và nhận trạng thái hoàn thành.
- 📝 **Electronic Fueling Ticket (e-Ticket)**: Phiếu tra nạp số hóa hỗ trợ chữ ký điện tử trực tiếp trên màn hình, thay thế quy trình giấy tờ.
- 📍 **GPS Vehicle Tracking**: Bản đồ theo dõi vị trí các xe tra nạp trong khu vực sân đỗ theo thời gian thực.
- 🔐 **Audit Trail**: Ghi log chi tiết mọi trạng thái chuyển đổi (PENDING → ASSIGNED → COMPLETED) và sự can thiệp thủ công phục vụ công tác thanh tra.

## 🛠️ Công nghệ sử dụng (Tech Stack)

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database ORM**: Prisma
- **Database**: SQLite (phát triển) / PostgreSQL (Sẵn sàng cho Production)
- **UI Styling**: Tailwind CSS (v4), Radix UI/Shadcn UI
- **Khác**: MCP SDK, Zod, date-fns, Lucide React

## 📦 Cấu trúc thư mục (Directory Structure)

```text
eDispatch/
├── .agent/            # Chứa các AI Agents, workflows, skills (Agentic Framework)
├── prisma/            # Database schema & migrations
├── src/
│   ├── app/           # Next.js 14 App Router (Pages & API Routes)
│   ├── components/    # Reusable UI components
│   └── lib/           # Core logic, connectors
│       ├── flight-tracking/ # Multi-source flight connectors
│       └── mcp/             # Enterprise System Connectors (CMMS, HRMS...)
└── specs.md           # Đặc tả yêu cầu sản phẩm chi tiết
```

## 🏁 Bắt đầu (Getting Started)

Dự án yêu cầu **Node.js 18.17+** hoặc mới hơn.

1. **Clone repository**:
   ```bash
   git clone <your-repo-url>
   cd eDispatch
   ```

2. **Cài đặt dependencies**:
   ```bash
   npm install
   ```

3. **Cấu hình biến môi trường**:
   Sao chép `.env.example` thành `.env` và điền các tham số cấu hình:
   ```env
   # Database (SQLite)
   DATABASE_URL="file:./dev.db"

   # Flight Tracking API Keys
   FLIGHT_TRACKING_MODE="mixed" # mock | opensky | live | mixed
   OPENSKY_CLIENT_ID="..."      # Nếu dùng OpenSky OAuth2
   FLIGHTAWARE_API_KEY="..."    # Nếu có key AeroAPI v4
   FLIGHTRADAR24_TOKEN="..."    # Token FR24 (Live mode)
   ```

4. **Khởi tạo Database**:
   ```bash
   npx prisma migrate dev --name init
   npx prisma db seed
   ```

5. **Chạy server (Development)**:
   ```bash
   npm run dev
   ```
   Mở `http://localhost:3000` trên trình duyệt để sử dụng hệ thống.

## 🤝 Roadmap & Hướng phát triển

- **Phase 1 (MVP)**: Hoàn thiện Auto-scheduler, MCP Connectors cơ bản, e-Ticket, Flight Tracking. (Đã hoàn thành)
- **Phase 2**: Mobile PWA cho nhân sự sân đỗ, Route Optimization, tích hợp hệ thống tank farm monitoring.
- **Phase 3**: Trí tuệ nhân tạo dự đoán nhu cầu nhiên liệu (Predictive Analytics), tích hợp với hệ thống SAP/ERP.
