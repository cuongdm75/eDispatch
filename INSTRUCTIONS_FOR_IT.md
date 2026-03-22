# Hướng dẫn Kỹ thuật Kế thừa Sản phẩm (IT Instructions)

Tài liệu này cung cấp các hướng dẫn quan trọng dành cho đội ngũ IT (Quản trị hệ thống, Backend Developer, DevOps) tiếp nhận dự án **eDispatch**.

## 1. Môi trường triển khai (Deployment Environment)

Hệ thống được thiết kế theo kiến trúc Full-stack Next.js, có thể được triển khai dễ dàng thông qua các phương án:

1. **Docker / Containerization Context (Khuyến nghị cho On-Premise)** 🐳
   - Đóng gói ứng dụng dưới dạng Docker container và chạy qua Docker Compose hoặc Kubernetes (K8s) cho độ ổn định cao.
   - Ứng dụng là Stateless (Ngoại trừ file Database nếu dùng SQLite).
   - Nếu triển khai cluster k8s, **bắt buộc** phải chuyển đổi từ `SQLite` sang `PostgreSQL` để đảm bảo tính đồng bộ dữ liệu giữa các node.

2. **Serverless (Vercel / AWS Amplify)** ☁️
   - Phù hợp nều công ty vận hành trên mây. Database cần host trên nền tảng độc lập như AWS RDS, Supabase, Neon.

### Yêu cầu Máy chủ tối thiểu (On-Prem / VM)
- **OS**: Ubuntu 22.04 LTS / Debian 11 / Windows Server 2022
- **CPU**: 2vCPU
- **RAM**: 4GB
- **Disk**: 50GB SSD
- **Node.js**: v18.17.0+
- Đoạn mã khởi chạy (Process manager PM2):
  ```bash
  npm run build
  npx pm2 start npm --name "eDispatch" -- run start
  ```

## 2. Quản lý Cơ sở Dữ liệu (Prisma & Database)

Hiện tại, eDispatch đang sử dụng **SQLite** (`dev.db`) nhằm tạo sự tiện lợi tối đa trong khâu phát triển ban đầu (MVP).
Khi chuyển giao lên Staging/Production cho doanh nghiệp, quy trình chuyển đổi sang **PostgreSQL** là cần thiết.

**Cách chuyển đổi sang PostgreSQL:**
1. Mở file `prisma/schema.prisma`
2. Đổi provider từ `sqlite` sang `postgresql`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
3. Cập nhật `DATABASE_URL` trong file `.env`: `DATABASE_URL="postgresql://user:password@localhost:5432/edispatch_db"`
4. Chạy tạo file migration mới: `npx prisma migrate dev --name init_postgres`
5. Xem xét các hàm API hoặc Database Index đặc thù (nếu có, thường Prisma đã normalize).

## 3. Kiến trúc MCP Connectors (Tích hợp Hệ thống Nội bộ)

Toàn bộ việc kết nối giữa eDispatch (hệ thống điều phối) và các phần mềm ERP nội bộ khác (HRMS, CMMS, QQMS, eInvoice) đều đi qua chuẩn **MCP (Model Context Protocol)**. File code tập trung tại `src/lib/mcp/`.

**Khái niệm Cốt lõi của Interface `MCPConnector`:**
- File: `src/lib/mcp/mcp-client.ts`
- Các phần mềm ERP trong eDispatch hiện đang sử dụng **Mock Data** (`MockHRMSConnector`, `MockCMMSConnector`...) để test Logic lúc phát triển.
- **Nhiệm vụ của IT**: Thay thế các Mock Endpoint bằng API Call thực tế từ Rest API / SOAP / gRPC của công ty.

**Ví dụ chuyển đổi CMMS Connector sang Production:**
- Mở `src/lib/mcp/cmms-connector.ts`.
- Sửa đổi hàm `getDailyInspection(vehicleId)` thay vì `return { status: 'PASSED' }` thành:
  ```typescript
  async getDailyInspection(vehicleId: string) {
      const response = await fetch(`https://internal-cmms.company.com/api/v1/vehicles/${vehicleId}/daily-status`, {
          headers: { Authorization: `Bearer ${process.env.CMMS_API_KEY}` }
      });
      return await response.json();
  }
  ```

## 4. Quản lý các Data Nguồn theo dõi chuyến bay (Flight Tracking API)

Hệ thống có logic ưu tiên nhiều nguồn dữ liệu bay (FR24, OpenSky, FlightAware) đặt tại `src/lib/flight-tracking/`.

1. **Quản lý Token**: Các token (`FLIGHTRADAR24_TOKEN`, `OPENSKY_CLIENT_SECRET`) thường có thời hạn hoặc hạn mức API giới hạn (Rate Limits). IT Administrator cần chú ý cảnh báo trên log để nạp thêm credits nếu dùng gói trả phí, hoặc quản trị refresh token cho OpenSky.
2. **Cập nhật Bounding Box (Khu vực theo dõi)**: Trong code `opensky.ts`, một hằng số `AIRPORT_COORDS` chứa tọa độ VN (VVTS, VVNB...). Nếu mở rộng chi nhánh, IT cần nhập thêm tọa độ Lat/Lng vào Object này để Fetch dữ liệu chính xác.
3. **Flight Tracking Mode**: Sử dụng biến `FLIGHT_TRACKING_MODE` trong `.env`. Set là `mock` nếu không có mạng / DEV tiết kiệm call API; set là `live` nếu ra production trực tiếp.

## 5. Xử lý Lỗi & Giám sát (Error Handling & Monitoring)

- Audit Logging: Mọi hành động của Dispatcher hoặc thay đổi logic trạng thái đều được log qua hệ thống AuditLog (`src/lib/...`). Database sẽ tự đầy lên theo thời gian, có thể xem xét làm cronjob purge data cũ nếu không cần tra cứu lịch sử quá 1 năm.
- API Logs: API thiết kế ở Next App Router Route Handlers (`src/app/api/...`), IT nên theo dõi Error Rates trên console hoặc cài thêm Sentry / Datadog.

## 6. Bảo mật (Security Context)

- Phía Frontend hiện chưa gắn chặt Module Authentication (Nên dùng `NextAuth.js` đè lên).
- e-Ticket đang sử dụng tính năng lưu Base64 Signature Image. Trong thực tế, các ảnh signature nên lưu trữ bucket ngoài trường hợp DB quá tải (ví dụ sử dụng AWS S3 / Minio).
