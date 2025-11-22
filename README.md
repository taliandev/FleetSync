# 🚛 SLog - Hệ Thống Quản Lý Logistics Thông Minh

> Giải pháp quản lý vận tải toàn diện với theo dõi GPS real-time, quản lý hàng hóa, và hệ thống cảnh báo khẩn cấp

## 📋 Mục Lục

- [Tổng Quan](#tổng-quan)
- [Kiến Trúc Hệ Thống](#kiến-trúc-hệ-thống)
- [Công Nghệ Sử Dụng](#công-nghệ-sử-dụng)
- [Tính Năng Chính](#tính-năng-chính)
- [Cài Đặt](#cài-đặt)
- [Hướng Dẫn Sử Dụng](#hướng-dẫn-sử-dụng)
- [Cấu Trúc Dự Án](#cấu-trúc-dự-án)
- [API Documentation](#api-documentation)

---

## 🎯 Tổng Quan

**SLog** là hệ thống quản lý logistics hiện đại, được thiết kế để tối ưu hóa quy trình vận chuyển hàng hóa với các tính năng:

- 📍 **Theo dõi GPS real-time** - Giám sát vị trí xe và tài xế 24/7
- 📦 **Quản lý hàng hóa** - Inventory, warehouse, và cargo management
- 🚨 **Cảnh báo khẩn cấp** - SOS tự động phát hiện va chạm
- � **Chat rneal-time** - Giao tiếp giữa tài xế và quản lý
- ⛽ **Theo dõi nhiên liệu** - Quản lý chi phí và tiêu thụ nhiên liệu
- 📊 **Báo cáo & Thống kê** - Dashboard và analytics chi tiết

### Đối Tượng Sử Dụng

- **Quản lý/Admin**: Web dashboard để điều phối và giám sát
- **Tài xế**: Mobile app (iOS/Android) để thực hiện chuyến đi
- **Kho bãi**: Quản lý inventory và xuất/nhập hàng

---

## 🏗️ Kiến Trúc Hệ Thống

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Applications                      │
├──────────────────────┬──────────────────────────────────────┤
│   Web Dashboard      │      Mobile App (Driver)             │
│   (Next.js 15)       │      (React Native + Expo)           │
│   - Manager UI       │      - GPS Tracking                  │
│   - Admin Panel      │      - Trip Management               │
│   - Live Tracking    │      - SOS Emergency                 │
│   - Reports          │      - Chat                          │
└──────────┬───────────┴──────────────┬───────────────────────┘
           │                          │
           │      REST API (JSON)     │
           │                          │
┌──────────┴──────────────────────────┴───────────────────────┐
│                    Backend Server                            │
│                    (Go + Gin)                                │
├──────────────────────────────────────────────────────────────┤
│  • Authentication (JWT)                                      │
│  • Trip Management                                           │
│  • GPS Tracking Service                                      │
│  • Incident Monitoring                                       │
│  • Chat System                                               │
│  • Fuel Tracking                                             │
│  • Inventory Management                                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
┌──────────────────────┴──────────────────────────────────────┐
│                  PostgreSQL Database                         │
│  • Users & Roles                                             │
│  • Trips & Routes                                            │
│  • GPS Locations                                             │
│  • Inventory & Warehouses                                    │
│  • Chat Messages                                             │
│  • SOS Alerts                                                │
└──────────────────────────────────────────────────────────────┘
```

---

## 💻 Công Nghệ Sử Dụng

### Backend
- **Go 1.21+** - High-performance backend
- **Gin Framework** - HTTP web framework
- **PostgreSQL 15** - Relational database
- **JWT** - Authentication & authorization
- **CORS** - Cross-origin resource sharing

### Frontend (Web Dashboard)
- **Next.js 15** - React framework với App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first CSS
- **React Leaflet** - Interactive maps
- **Recharts** - Data visualization
- **Zustand** - State management

### Mobile App
- **React Native** - Cross-platform mobile
- **Expo SDK 54** - Development platform
- **TypeScript** - Type safety
- **Expo Router** - File-based routing
- **React Native Maps** - Native maps
- **Expo Location** - GPS tracking
- **Expo Sensors** - Accelerometer (crash detection)
- **Zustand** - State management

### Database
- **PostgreSQL 15** - Main database
- **Triggers & Functions** - Business logic
- **JSONB** - Flexible data storage
- **PostGIS** (optional) - Geospatial queries

---

## ✨ Tính Năng Chính

### 1. 🚗 Quản Lý Chuyến Đi

#### Tạo & Phân Công Chuyến Đi
- Tạo chuyến đi với thông tin chi tiết (điểm đi, điểm đến, hàng hóa)
- Phân công tài xế và phương tiện
- Workflow: Pending → Assigned → Accepted → In Progress → Completed

#### Theo Dõi Real-time
- GPS tracking mỗi 5 giây
- Hiển thị vị trí trên bản đồ
- Tính toán khoảng cách và thời gian
- Mock GPS cho testing (Hà Nội - Hải Phòng, Đà Nẵng - Hà Nội, etc.)

#### Quản Lý Hàng Hóa
- Chọn sản phẩm từ kho
- Tự động trừ inventory khi xuất kho
- Tự động cộng inventory khi nhập kho
- Theo dõi trạng thái hàng hóa trong chuyến đi

### 2. 🚨 Hệ Thống Cảnh Báo Khẩn Cấp (SOS)

#### Phát Hiện Va Chạm Tự Động
- Sử dụng accelerometer để phát hiện chấn động
- Ngưỡng: 2.2G (cân bằng giữa độ nhạy và false positive)
- Countdown 15 giây để hủy nếu không phải tai nạn
- Tự động gửi vị trí GPS và thông tin va chạm

#### SOS Thủ Công
- Nút SOS nổi trên mọi màn hình
- Gửi ngay lập tức hoặc giữ 2 giây
- Gọi trực tiếp 113/114/115

#### Xử Lý Cảnh Báo
- Dashboard hiển thị tất cả SOS alerts
- Phân loại: Manual, Auto Crash, Medical, Security
- Workflow: Active → Acknowledged → Resolved
- Gửi thông báo đến quản lý

### 3. 💬 Hệ Thống Chat Real-time

#### Chat Giữa Tài Xế & Quản Lý
- Chat room tự động tạo cho mỗi chuyến đi
- Giao diện Messenger-style
- Tin nhắn text, hình ảnh, vị trí
- Trạng thái đã đọc/chưa đọc
- Auto-refresh mỗi 5 giây

#### Tính Năng
- Gửi vị trí hiện tại
- Đính kèm hình ảnh
- Template tin nhắn nhanh
- Lịch sử chat đầy đủ

### 4. ⛽ Quản Lý Nhiên Liệu

#### Theo Dõi Tiêu Thụ
- Ghi nhận đổ xăng trong chuyến đi
- Tính toán chi phí nhiên liệu
- Thống kê theo tài xế, xe, tuyến đường
- Báo cáo hiệu suất nhiên liệu

#### Tính Năng
- Chụp ảnh hóa đơn
- Ghi chú chi tiết
- Tự động tính tổng chi phí
- Dashboard thống kê

### 5. 📦 Quản Lý Kho & Hàng Hóa

#### Warehouse Management
- Quản lý nhiều kho
- Vị trí GPS của kho
- Capacity tracking
- Warehouse staff management

#### Inventory Management
- Quản lý sản phẩm theo kho
- Theo dõi số lượng real-time
- Xuất/nhập hàng tự động
- Điều chỉnh inventory
- Lịch sử giao dịch

#### Product Management
- CRUD sản phẩm
- Phân loại (category)
- Đơn vị tính (kg, lít, thùng, etc.)
- Giá trị và mô tả

### 6. 🚛 Quản Lý Phương Tiện

#### Vehicle Management
- Thông tin xe (biển số, loại xe, tải trọng)
- Trạng thái: Available, In Use, Maintenance
- Lịch sử bảo trì
- Theo dõi nhiên liệu theo xe

#### Driver Management
- Hồ sơ tài xế
- Giấy phép lái xe
- Thống kê hiệu suất
- Lịch sử chuyến đi

### 7. 📊 Báo Cáo & Thống Kê

#### Dashboard
- Tổng quan chuyến đi (hôm nay, tuần, tháng)
- Biểu đồ doanh thu
- Top tài xế
- Cảnh báo và sự cố

#### Driver Statistics
- Tổng số chuyến đi
- Tổng quãng đường
- Tổng thời gian lái xe
- Tỷ lệ hoàn thành
- Chi phí nhiên liệu

#### Reports
- Báo cáo chuyến đi
- Báo cáo nhiên liệu
- Báo cáo inventory
- Báo cáo sự cố

### 8. 🔐 Authentication & Authorization

#### Roles
- **Admin**: Full access
- **Manager**: Quản lý chuyến đi, tài xế, xe
- **Driver**: Chỉ xem và thực hiện chuyến đi của mình
- **Warehouse Staff**: Quản lý kho và inventory

#### Security
- JWT token authentication
- Password hashing (bcrypt)
- Role-based access control (RBAC)
- Session management

---

## 🚀 Cài Đặt

### Yêu Cầu Hệ Thống

- **Go** 1.21+
- **Node.js** 18+
- **PostgreSQL** 15+
- **Expo CLI** (cho mobile)

### 1. Clone Repository

```bash
git clone <repository-url>
cd slog
```

### 2. Setup Backend

```bash
cd backend

# Install dependencies
go mod download

# Setup database
createdb slog_db

# Run migrations
psql -U postgres -d slog_db -f database/init.sql

# Run migrations in order
psql -U postgres -d slog_db -f database/migrations/001_initial_schema.sql
psql -U postgres -d slog_db -f database/migrations/008_trip_cargo_and_inventory.sql
# ... (run all migrations)

# Start server
go run main.go
# Server runs on http://localhost:8080
```

### 3. Setup Frontend (Web Dashboard)

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
# Open http://localhost:3000
```

### 4. Setup Mobile App

```bash
cd mobile

# Install dependencies
npm install

# Install additional packages
npx expo install expo-sensors

# Start Expo
npx expo start

# Scan QR code with Expo Go app
```

### 5. Environment Variables

#### Backend (.env)
```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=slog_db
JWT_SECRET=your_jwt_secret
PORT=8080
```

#### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

#### Mobile (mobile/lib/api.ts)
```typescript
export const API_BASE_URL = 'http://localhost:8080/api';
```

---

## 📖 Hướng Dẫn Sử Dụng

### Đăng Nhập

#### Web Dashboard
1. Mở http://localhost:3000
2. Đăng nhập với:
   - **Admin**: admin@slog.com / admin123
   - **Manager**: manager@slog.com / manager123

#### Mobile App
1. Mở app trên điện thoại
2. Đăng nhập với:
   - **Driver**: driver@slog.com / driver123

### Tạo Chuyến Đi Mới

1. Vào **Trips** → **Create New Trip**
2. Điền thông tin:
   - Origin & Destination
   - Pickup & Delivery time
   - Chọn Driver & Vehicle
3. Thêm hàng hóa từ warehouse
4. Submit → Chuyến đi được tạo với status "Pending"

### Tài Xế Nhận Chuyến

1. Mở mobile app
2. Vào **Trips** → Xem chuyến đi được phân công
3. Nhấn **Accept** hoặc **Reject**
4. Nếu Accept → Status chuyển sang "Accepted"

### Bắt Đầu Chuyến Đi

1. Tài xế nhấn **Start Trip**
2. GPS tracking tự động bắt đầu
3. Vị trí cập nhật mỗi 5 giây
4. Quản lý xem real-time trên bản đồ

### Hoàn Thành Chuyến Đi

1. Tài xế nhấn **Complete Trip**
2. Xác nhận giao hàng
3. Inventory tự động cập nhật
4. Status chuyển sang "Completed"

### Sử Dụng SOS

#### Thủ Công
1. Nhấn nút SOS đỏ (floating button)
2. Xác nhận gửi
3. Cảnh báo gửi đến quản lý ngay lập tức

#### Tự Động (Crash Detection)
1. Vào **Dev Tools** → **SOS Test**
2. Bật **Monitoring**
3. Lắc mạnh điện thoại hoặc nhấn **Simulate Crash**
4. Countdown 15s xuất hiện
5. Nhấn "Tôi Ổn" để hủy hoặc để tự động gửi

### Sử Dụng Chat

1. Vào chi tiết chuyến đi
2. Nhấn nút **Chat** 💬
3. Gửi tin nhắn text, hình ảnh, hoặc vị trí
4. Tin nhắn đồng bộ real-time

### Quản Lý Nhiên Liệu

1. Trong chuyến đi, nhấn **Add Fuel**
2. Nhập:
   - Số lít
   - Giá tiền
   - Chụp ảnh hóa đơn
   - Ghi chú
3. Submit → Tự động tính vào chi phí chuyến đi

---

## 📁 Cấu Trúc Dự Án

```
slog/
├── backend/                    # Go backend
│   ├── cmd/                   # Entry points
│   ├── internal/
│   │   ├── handlers/         # HTTP handlers
│   │   ├── models/           # Data models
│   │   ├── middleware/       # Middleware
│   │   ├── services/         # Business logic
│   │   ├── database/         # DB connection
│   │   └── router/           # Route definitions
│   ├── database/
│   │   ├── init.sql          # Initial schema
│   │   └── migrations/       # Database migrations
│   ├── uploads/              # File uploads
│   └── main.go               # Main entry
│
├── frontend/                  # Next.js web dashboard
│   ├── app/                  # App router
│   │   ├── manager/         # Manager pages
│   │   ├── login/           # Auth pages
│   │   └── layout.tsx       # Root layout
│   ├── components/          # React components
│   ├── lib/                 # Utilities
│   └── public/              # Static assets
│
├── mobile/                   # React Native app
│   ├── app/                 # Expo router
│   │   ├── (driver)/       # Driver screens
│   │   ├── login.tsx       # Login screen
│   │   └── _layout.tsx     # Root layout
│   ├── components/         # React components
│   ├── store/              # Zustand stores
│   ├── utils/              # Utilities
│   └── lib/                # API client
│
└── docs/                    # Documentation
    ├── *.md                # Feature docs
    └── *.sql               # SQL scripts
```

---

## 🔌 API Documentation

### Base URL
```
http://localhost:8080/api
```

### Authentication

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "driver@slog.com",
  "password": "driver123"
}

Response:
{
  "token": "eyJhbGc...",
  "user": {
    "id": "uuid",
    "email": "driver@slog.com",
    "role": "driver",
    "full_name": "Nguyễn Văn A"
  }
}
```

### Trips

#### Get All Trips
```http
GET /trips
Authorization: Bearer <token>

Response:
[
  {
    "id": "uuid",
    "origin": "Hà Nội",
    "destination": "Hải Phòng",
    "status": "in_progress",
    "driver_name": "Nguyễn Văn A",
    "vehicle_plate": "30A-12345"
  }
]
```

#### Create Trip
```http
POST /trips
Authorization: Bearer <token>
Content-Type: application/json

{
  "origin": "Hà Nội",
  "destination": "Hải Phòng",
  "pickup_time": "2024-01-20T08:00:00Z",
  "delivery_time": "2024-01-20T12:00:00Z",
  "driver_id": "uuid",
  "vehicle_id": "uuid",
  "cargo": [
    {
      "product_id": "uuid",
      "quantity": 100,
      "unit": "kg"
    }
  ]
}
```

### GPS Tracking

#### Update Location
```http
POST /gps/location
Authorization: Bearer <token>
Content-Type: application/json

{
  "trip_id": "uuid",
  "latitude": 21.0285,
  "longitude": 105.8542,
  "speed": 60.5,
  "heading": 180
}
```

### SOS

#### Send SOS Alert
```http
POST /sos
Authorization: Bearer <token>
Content-Type: application/json

{
  "latitude": 21.0285,
  "longitude": 105.8542,
  "sos_type": "auto_crash",
  "impact_g_force": 3.5,
  "driver_note": "Va chạm mạnh"
}
```

### Chat

#### Get Chat Room
```http
GET /chat/rooms/trip/:trip_id
Authorization: Bearer <token>

Response:
{
  "id": "uuid",
  "trip_id": "uuid",
  "driver_name": "Nguyễn Văn A",
  "last_message_preview": "Đã đến điểm giao hàng"
}
```

#### Send Message
```http
POST /chat/rooms/:room_id/messages
Authorization: Bearer <token>
Content-Type: application/json

{
  "message_type": "text",
  "content": "Đã đến điểm giao hàng"
}
```

---

## 🧪 Testing

### Backend Testing
```bash
cd backend
go test ./...
```

### Mock GPS Testing
```bash
# Mobile app có sẵn Mock GPS trong Dev Tools
# Chọn tuyến đường: City Tour, Hà Nội-Hải Phòng, Đà Nẵng-Hà Nội
# Điều chỉnh tốc độ: 0.5x, 1x, 2x, 5x, 10x
```

### SOS Testing
```bash
# Vào Dev Tools → SOS Test
# Bật Monitoring
# Nhấn "Simulate Crash" để test
```

---

## 🐛 Troubleshooting

### Backend không khởi động
```bash
# Check PostgreSQL
psql -U postgres -l

# Check port 8080
netstat -ano | findstr :8080

# Rebuild
go build -o slog-backend.exe .
```

### Frontend không kết nối API
```bash
# Check API URL trong .env.local
NEXT_PUBLIC_API_URL=http://localhost:8080

# Restart dev server
npm run dev
```

### Mobile app không kết nối
```bash
# Check API URL trong mobile/lib/api.ts
# Dùng IP thay vì localhost nếu test trên thiết bị thật
export const API_BASE_URL = 'http://192.168.1.100:8080/api';

# Clear cache
npx expo start --clear
```

### GPS không hoạt động
```bash
# Cấp quyền location cho app
# Hoặc dùng Mock GPS trong Dev Tools
```

### Crash Detection không hoạt động
```bash
# Cài expo-sensors
cd mobile
npx expo install expo-sensors

# Restart app
npx expo start --clear
```

---

## 📚 Tài Liệu Tham Khảo

- [Go Documentation](https://golang.org/doc/)
- [Gin Framework](https://gin-gonic.com/docs/)
- [Next.js Documentation](https://nextjs.org/docs)
- [React Native Documentation](https://reactnative.dev/docs/getting-started)
- [Expo Documentation](https://docs.expo.dev/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📄 License

This project is licensed under the MIT License.

---

## 👥 Team

Developed by SLog Team

---

## 📞 Support

For support, email support@slog.com or open an issue on GitHub.

---

**Made  in Vietnam**
