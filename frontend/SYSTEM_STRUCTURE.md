# SLog System Structure - Complete Logistics Management

## 🎯 System Overview

### Admin Portal (Quản trị hệ thống)
**Role:** System administrator, full access
**Focus:** User management, system configuration, overall monitoring

### Manager Portal (Điều hành vận tải)
**Role:** Operations manager, fleet coordinator
**Focus:** Real-time tracking, trip management, route optimization

### Driver App (Mobile)
**Role:** Truck driver
**Focus:** Trip execution, GPS tracking, incident reporting

---

## 📱 ADMIN PORTAL

### 1. Dashboard (Tổng quan)
**Purpose:** High-level overview of entire system
**Metrics:**
- Total vehicles, drivers, managers
- Active trips vs completed
- System health status
- Revenue/cost overview
- Alert summary

**Widgets:**
- KPI cards (vehicles, trips, users)
- Activity timeline
- Quick stats
- System alerts

### 2. Users Management
**Purpose:** Manage all user accounts
**Features:**
- List all users (Admin, Manager, Driver)
- Create/Edit/Delete users
- Role assignment
- Status management (active/inactive)
- Password reset
- Activity logs per user

**Filters:**
- By role
- By status
- Search by name/email

### 3. Fleet Management (Quản lý đội xe)
**Purpose:** Manage all vehicles
**Features:**
- Vehicle list with details
- Add/Edit/Delete vehicles
- Vehicle status (available, in-use, maintenance)
- Assign driver to vehicle
- Maintenance schedule
- Vehicle documents (registration, insurance)
- Fuel consumption history

**Data per vehicle:**
- License plate
- Type (container 20ft, 40ft, etc)
- Payload capacity
- Current driver
- Current location
- Mileage
- Last maintenance date
- Fuel efficiency

### 4. Warehouses Management
**Purpose:** Manage warehouse locations
**Features:**
- Warehouse list
- Add/Edit/Delete warehouses
- Location on map
- Contact information
- Operating hours
- Capacity information

**Data per warehouse:**
- Name & code
- Address & GPS coordinates
- Contact person & phone
- Status (active/inactive)

### 5. System Configuration
**Purpose:** System-wide settings
**Features:**
- GPS update interval
- Notification settings
- Map provider settings
- Fuel price configuration
- Route optimization parameters
- Alert thresholds
- API keys management

### 6. Reports & Analytics
**Purpose:** Comprehensive reporting
**Reports:**
- Financial reports (revenue, costs)
- Fleet utilization
- Driver performance summary
- Fuel consumption analysis
- Trip completion rates
- Incident statistics
- Custom date range reports

**Export:** PDF, Excel, CSV

### 7. Audit Logs
**Purpose:** Track all system activities
**Features:**
- User login/logout logs
- Data modification logs
- Trip creation/updates
- System changes
- Filter by user, action, date

---

## 🚛 MANAGER PORTAL

### 1. Live Tracking (Theo dõi real-time)
**Purpose:** Real-time fleet monitoring
**Features:**
- Interactive map with all vehicles
- Vehicle markers with status colors
- Real-time position updates (5-15s)
- Vehicle info popup (driver, trip, speed)
- Route visualization
- Traffic layer
- Warehouse markers
- Filter by status (moving, idle, stopped)

**Map Controls:**
- Zoom to vehicle
- Follow vehicle
- Show/hide routes
- Cluster markers
- Heatmap view

**Side Panel:**
- Active trips list
- Vehicle status summary
- Quick filters
- Search vehicle/driver

### 2. Trip Management (Quản lý chuyến)
**Purpose:** Create and manage trips
**Features:**
- Trip list (all statuses)
- Create new trip
- Assign vehicle & driver
- Set origin & destination
- Schedule start/end time
- Add notes/instructions
- Update trip status
- Cancel trip
- View trip history

**Trip Statuses:**
- Pending (chờ xử lý)
- Assigned (đã giao)
- In Progress (đang thực hiện)
- Completed (hoàn thành)
- Cancelled (đã hủy)

**Trip Details:**
- Trip code
- Vehicle & driver info
- Route map
- Scheduled vs actual times
- Distance (estimated vs actual)
- GPS tracking history
- Incidents (if any)
- Fuel consumption

### 3. Route Optimization (Tối ưu tuyến đường)
**Purpose:** AI-powered route planning
**Features:**
- Multi-stop route planning
- Optimize for:
  - Shortest distance
  - Fastest time
  - Fuel efficiency
  - Avoid tolls
  - Avoid traffic
- Compare multiple routes
- Save favorite routes
- Route templates
- Traffic prediction
- Weather consideration

**Optimization Factors:**
- Distance
- Time
- Fuel cost
- Toll fees
- Road conditions
- Vehicle type restrictions
- Driver rest requirements

**Output:**
- Recommended route
- Estimated time
- Estimated fuel
- Cost breakdown
- Alternative routes

### 4. Fuel Analytics (Phân tích nhiên liệu)
**Purpose:** Monitor and optimize fuel consumption
**Features:**
- Fuel consumption dashboard
- Per vehicle fuel efficiency
- Fuel cost tracking
- Fuel vs distance charts
- Idle time analysis
- Fuel waste detection
- Refueling history
- Fuel price trends

**Metrics:**
- Liters per 100km
- Cost per km
- Total fuel cost
- Fuel efficiency by driver
- Fuel efficiency by route
- Idle fuel consumption

**Alerts:**
- Abnormal fuel consumption
- Fuel theft detection
- Refueling needed

### 5. Vehicle Status (Trạng thái xe real-time)
**Purpose:** Monitor vehicle health and status
**Features:**
- Vehicle status dashboard
- Real-time metrics per vehicle:
  - Current speed
  - Engine status
  - Fuel level
  - Battery voltage
  - Temperature
  - Odometer
  - Engine hours
- Maintenance alerts
- Vehicle diagnostics
- Service history

**Status Indicators:**
- 🟢 Normal
- 🟡 Warning
- 🔴 Critical
- ⚫ Offline

**Alerts:**
- Low fuel
- Maintenance due
- Engine warning
- Battery low
- Overheating

### 6. Driver Performance (Hiệu suất tài xế)
**Purpose:** Track and improve driver performance
**Features:**
- Driver leaderboard
- Performance metrics per driver:
  - Total trips
  - Completion rate
  - On-time delivery %
  - Average speed
  - Fuel efficiency
  - Harsh braking events
  - Speeding violations
  - Idle time
  - Safety score
- Driver comparison
- Performance trends
- Training recommendations

**Scoring System:**
- Safety score (0-100)
- Efficiency score (0-100)
- Reliability score (0-100)
- Overall rating

### 7. Incidents Management (Quản lý sự cố)
**Purpose:** Handle and track incidents
**Features:**
- Incident list (all/active/resolved)
- Incident details:
  - Type (breakdown, accident, delay, etc)
  - Location on map
  - Photos
  - Description
  - Reporter (driver)
  - Timestamp
- Update incident status
- Assign resolution team
- Add resolution notes
- Incident statistics
- Response time tracking

**Incident Types:**
- 🔧 Breakdown
- 🚗 Accident
- ⏰ Delay
- 🚦 Traffic jam
- 📦 Cargo issue
- 🔒 Security issue
- 🌧️ Weather
- ❓ Other

### 8. Reports (Báo cáo vận hành)
**Purpose:** Operational reporting
**Reports:**
- Daily operations summary
- Trip completion report
- Driver performance report
- Fuel consumption report
- Route efficiency report
- Incident report
- Cost analysis
- Custom reports

**Features:**
- Date range selection
- Filter by vehicle/driver/route
- Export to PDF/Excel
- Schedule automatic reports
- Email reports

---

## 📊 Key Metrics & KPIs

### Fleet Metrics
- Fleet utilization rate (%)
- Average trips per vehicle per day
- Vehicle downtime
- Maintenance costs per vehicle

### Trip Metrics
- On-time delivery rate (%)
- Average trip duration
- Trip completion rate
- Delay frequency

### Fuel Metrics
- Average fuel consumption (L/100km)
- Fuel cost per km
- Fuel efficiency by vehicle
- Idle fuel waste

### Driver Metrics
- Average trips per driver
- Safety score
- Fuel efficiency score
- Customer rating (if applicable)

### Financial Metrics
- Revenue per trip
- Cost per km
- Profit margin
- ROI per vehicle

---

## 🎨 UI/UX Principles

### Design System
- **Colors:** Black & White primary, accent colors for status
- **Typography:** Clean, readable fonts
- **Layout:** Sidebar navigation + main content
- **Components:** Cards, tables, charts, maps
- **Responsive:** Desktop-first, mobile-friendly

### Navigation Structure
```
Sidebar (collapsed/expanded)
├── Dashboard (home icon)
├── Live Tracking (map icon)
├── Trips (truck icon)
├── Route Optimization (route icon)
├── Fuel Analytics (fuel icon)
├── Vehicle Status (gauge icon)
├── Driver Performance (user icon)
├── Incidents (alert icon)
└── Reports (chart icon)
```

### Common UI Patterns
- **Cards:** For metrics, summaries
- **Tables:** For lists (trips, vehicles, drivers)
- **Maps:** For tracking, routes
- **Charts:** For analytics (line, bar, pie)
- **Modals:** For create/edit forms
- **Filters:** For data filtering
- **Search:** For quick access

---

## 🔔 Notification System

### Real-time Notifications
- Trip assigned to driver
- Trip started/completed
- Incident reported
- Vehicle maintenance due
- Fuel level low
- Speed limit exceeded
- Route deviation
- Delay detected

### Notification Channels
- In-app notifications
- Email (optional)
- SMS (critical only)
- Push notifications (mobile)

---

## 🔐 Security & Permissions

### Role-Based Access Control (RBAC)

**Admin:**
- Full system access
- User management
- System configuration
- All reports

**Manager:**
- View all trips
- Create/manage trips
- View all vehicles
- View all drivers
- Operational reports
- Cannot modify users
- Cannot change system config

**Driver:**
- View assigned trips only
- Update trip status
- Report incidents
- View own performance
- Mobile app only

---

## 📈 Future Enhancements

### Phase 2 Features
- AI-powered predictive maintenance
- Customer portal for tracking
- Integration with accounting systems
- Mobile app for managers
- Voice commands
- Automated dispatch
- Load optimization
- Multi-language support
- Dark mode
- Offline mode

### Advanced Analytics
- Machine learning for route prediction
- Fuel consumption forecasting
- Driver behavior analysis
- Demand forecasting
- Cost optimization AI

---

## 🛠️ Technical Stack

**Frontend:**
- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- Leaflet (maps)
- Recharts (charts)
- Socket.io (real-time)

**Backend:**
- Go (Gin framework)
- PostgreSQL + PostGIS
- Redis (caching, real-time)
- WebSocket (live tracking)

**Infrastructure:**
- Docker
- Nginx
- SSL/TLS
- CDN for assets
