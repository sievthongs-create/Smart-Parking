# Smart Parking Cambodia (ស្មាតផាកឃីង ខេមបូឌា)
> **Tagline:** "Find Parking Easier · Save Time · Smarter Cities"

An intelligent, real-time smart parking locator, reservation system, operator management dashboard, and AI CCTV computer vision detection platform designed for Cambodian cities, starting with Phnom Penh.

---

## 🚀 Key Features

### 1. 📱 Driver Web App / PWA (Mobile-First)
- **Live Interactive Map:** Leaflet map centered on Phnom Penh with real-time status pins (🟢 Available, 🔴 Full) and driver GPS location.
- **Search & Filter:** Find parking by landmark (e.g., AEON Mall 1 & 2, Vattanac Capital, Exchange Square, Calmette Hospital, Olympic Stadium, RUPP) and categories (Shopping, Office, Hospital, University, Stadium).
- **Space Explorer & 2D Bay Layout:** Visual representation of spaces (A12, A13, A14...) across levels (Level B1, B2, Ground), with size dimensions (2.5m x 5.0m), hourly tariffs, EV chargers, and space photo preview.
- **Instant Space Reservation:** Choose parking duration (1h, 2h, 3h, custom), enter Cambodian vehicle license plate (e.g. `2BL-8888 Phnom Penh`), and lock in your space.
- **Cashless Digital Payments:**
  - **Bakong KHQR (NBC):** Realistically simulated universal QR code generator with countdown timer.
  - **ABA PAY:** 1-tap checkout via ABA Mobile.
  - **Wing Bank & Cards:** Wing Money and Visa/Mastercard support.
- **Turn-by-Turn Navigation:** Real-time simulated driving guidance with distance countdown (meters), ETA, route line, and gate arrival detection.
- **Active Booking & Digital Gate Pass:** Real-time countdown timer with automated entry gate QR pass and ALPR recognition pass.
- **Full i18n Localization:** Instant toggle between English and Khmer (ភាសាខ្មែរ).
- **Currency Support:** Dual currency support in US Dollars ($ USD) and Cambodian Riel (៛ KHR).

### 2. 🏢 Operator Dashboard (Desktop)
- **Facility Stat Cards:** Total Capacity (320), Available (128), Occupied (192), Today's Revenue ($842.50 / 3,450,000 KHR).
- **Interactive Visualizations:**
  - Donut chart with live occupancy percentage breakdown.
  - Hourly occupancy bar chart (06:00 to 22:00) with peak hour highlights.
- **Real-Time Activity Log:** Live gate entries and exits with timestamp, plate number, action (Parked, Left, Reserved), and fees.
- **Facility CRUD Management:** Add, edit, or adjust tariffs, levels, and capacities for any facility.
- **Export Reports:** One-click CSV download and print-ready PDF summaries.
- **Operator Subscription Tiering:** Monthly per-location plans ($50 Starter, $120 Pro, $200 Enterprise).

### 3. 🤖 AI CCTV Camera Detection (Computer Vision Core)
- **Edge YOLOv8 Simulation:** Ingests simulated RTSP CCTV streams and classifies vehicle presence inside predefined spaces.
- **Polygon Zone Editor:** Interactive Canvas tool enabling operators/admins to click 4 corners directly on camera feeds to define space zones.
- **Real-Time State Push:** Changes to camera zones (e.g., vehicle arrives or departs) instantly trigger WebSocket events, updating the driver map and dashboard stats with zero latency.
- **Interactive Vehicle Triggers:** Test simulated vehicle arrival and departure with live visual overlays (Green AVAILABLE vs. Red OCCUPIED with vehicle type and ALPR plate tags).

### 4. 🏛️ Smart City & Architecture Documentation
- **PostgreSQL 16 + PostGIS Schema:** Production DDL SQL with spatial `GEOMETRY(Point, 4326)` columns and spatial GIST indexing for sub-millisecond proximity queries.
- **REST API Catalog:** Complete endpoint documentation for lots, reservations, and webhooks.
- **WebSocket Protocol:** Event payloads for real-time occupancy and automated barrier relays.
- **Future-Ready Modules:** ALPR integration stubs, municipal traffic API, and Phnom Penh City Bus / Airport Light Rail transit sync.

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS, Leaflet, Canvas Confetti, Lucide Icons.
- **Full-Stack / Backend:** Express / Node.js API with simulated WebSocket event bus and persistent browser storage.
- **Database Architecture:** PostgreSQL with PostGIS extensions.
- **AI / Computer Vision:** Edge YOLOv8 polygon point-in-polygon & IoU inference architecture.
- **Design System:** Mobile-first responsive layout with optional smartphone device frame mode.

---

## 🏃 Running the Application

```bash
# 1. Install dependencies
npm install

# 2. Run development server (runs on port 3000)
npm run dev

# 3. Build for production
npm run build
```

---

## 🚀 Deploy to Netlify

1. Push this repository to GitHub and connect it in **Netlify** (`Build command: npm run build`, `Publish directory: dist`).
2. `netlify.toml` already configures the SPA redirect (`/* -> /index.html`, status `200`) so `/parking` and all routes work on page refresh.
3. In Netlify, go to **Site configuration > Environment variables** and add:
   - Key: `VITE_GOOGLE_MAPS_API_KEY`
   - Value: your Google Maps JavaScript API key (with **Maps JavaScript API** and **Places API** enabled, and HTTP referrer restricted to your Netlify domain).
4. Go to **Deploys > Trigger deploy > Clear cache and deploy site** so Vite bundles `VITE_GOOGLE_MAPS_API_KEY` into the `dist` build.
   - If `VITE_GOOGLE_MAPS_API_KEY` is not set, the app displays a friendly notice and automatically falls back to OpenStreetMap tiles without any watermarks.

---

## 📍 Phnom Penh Seed Locations
- **AEON Mall Phnom Penh (AEON 1)** - Chamkarmon
- **AEON Mall Sen Sok City (AEON 2)** - Sen Sok
- **Vattanac Capital Tower** - Daun Penh
- **Exchange Square Phnom Penh** - Daun Penh
- **Calmette Hospital Smart Parking** - Srah Chak
- **National Olympic Stadium East Lot** - 7 Makara
- **Royal University of Phnom Penh (RUPP)** - Russian Federation Blvd
- **Canadia Bank Financial Tower** - Daun Penh
