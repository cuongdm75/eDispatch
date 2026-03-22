# 🤝 Hướng dẫn Bàn giao Dự án (Handoff Guide)

Chào đội ngũ phát triển eDispatch (Backend, Frontend, QA & BA), 🚀
Tài liệu này đánh dấu điểm chuyển giao Phase 1 (MVP) của hệ thống điều phối tra nạp nhiên liệu hàng không **eDispatch**.

## 1. Tóm tắt Tình trạng Sản phẩm (Product Status)

**Đã hoàn thành (Phase 1 MVP):**
- ✅ Cấu trúc dự án Next.js 14 App Router (Full-stack).
- ✅ Mô hình Database (Prisma) tích hợp bảng `FuelingOrder`, `DispatchAssignment`, `FlightTracking`...
- ✅ Auto-scheduling & Gán nhân sự L1/L2 tự động (Logic cơ bản tại module Dispatch).
- ✅ Hệ thống theo dõi chuyến bay đa nguồn (FlightRadar24, OpenSky, FlightAware) qua chuẩn MCP. 
- ✅ MCP Connectors (Mock APIs nhưng đúng Standard Interface) cho HRMS, CMMS, QQMS, eInvoice.
- ✅ Cổng Event Bus `flight-events.ts` giúp hệ thống Auto-reschedule.

**Chưa hoàn thành & Chuyển giao (Next Sprint Tasks):**
- ⏳ Hoàn thiện giao diện UI/UX thực tế (Các màn hình kéo thả phân xe / Timeline Gantt chart).
- ⏳ Module e-Ticket: Chữ ký số điện tử của phi công (Chưa áp dụng Digital Signature Provider thật, mới là canvas base64).
- ⏳ Module PWA dành cho nhân viên sân đỗ.
- ⏳ Security & Authentication (NextAuth.js, JWT RBAC: Role-based access control).
- ⏳ Thay Mock API của HRMS/CMMS bằng URL dịch vụ thật của doanh nghiệp.

## 2. Các Quy ước Lập trình Quan trọng (Coding Conventions)

1. **Agentic & AI-First Framework**: Dự án sử dụng hệ thống AI Agent hỗ trợ code. Lưu ý đọc thư mục `.agent/skills/` để hiểu quy tắc viết code (như `clean-code`, `dispatch-operations`). Đừng viết logic trùng lặp!
2. **MCP (Model Context Protocol)**: Bất kỳ ứng dụng nào giao tiếp với bên ngoài (ERP, Flight APIs) đều PHẢI wrap vào 1 class implement interface `MCPConnector` (xem `src/lib/mcp/mcp-client.ts`). Code phải hỗ trợ lấy Tools, Resources và expose qua `src/app/api/mcp/...`.
3. **Database Rules**: Dùng Prisma. Không viết Raw SQL trừ khi cực kỳ cần tối ưu báo cáo. Migration folder thuộc quyền sở hữu của Prisma (`prisma/migrations`).
4. **Flight Event Pub/Sub**: Các sự thay đổi về chuyến bay (Delay/Cancel) phải được `emit` qua system tại `src/lib/mcp/flight-events.ts`. Tránh gọi chéo logic vòng vèo.

## 3. Quy trình Triển khai Local (Local Dev Setup) cho Lập trình viên mới

```bash
# Clone
git clone <your-repo> eDispatch
cd eDispatch

# Install
npm install

# Setup Env
cp .env.example .env
# Database dev mặc định là SQLite (dev.db)

# Prisma Init
npx prisma generate
npx prisma db push

# Start Dev Server
npm run dev
```

## 4. Tài liệu tham khảo kẹp kèm (Reference Artifacts)
- **`specs.md`**: Yêu cầu nghiệp vụ chi tiết nhất (PRD).
- **`README.md`**: Guide tổng quan.
- **`INSTRUCTIONS_FOR_IT.md`**: Hướng dẫn config & deploy cho DevOps.
- Vùng `/.agent/knowledge/`: Nếu có hệ thống AI knowledge nào được lưu, xem các artifact trong đó.

## 5. Lộ trình phát triển đề xuất (Suggested Roadmap for Next Week)
1. **Frontend Team**: Hoàn thiện màn hình Dashboard (Live flight + Timeline điều phối xe).
2. **Backend Team**: Đấu nối API của cty vào MCP Connectors, chuyển DB sang Postgres.
3. **BA/QA Team**: Test luồng tạo order giả lập (delay, cancel máy bay) xem Dispatch tự động đảo lịch đúng cấu hình L1/L2 không.

---
_Chúc team dự án mạnh khỏe và code không bug!_ ☕
