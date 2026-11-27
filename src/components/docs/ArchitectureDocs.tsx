import React, { useState } from 'react';
import {
  Database,
  Server,
  Radio,
  FileCode,
  Shield,
  Layers,
  Copy,
  Check,
  ChevronRight,
  Cpu,
  Code
} from 'lucide-react';

export const ArchitectureDocs: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'security' | 'schema' | 'api' | 'websockets' | 'future'>('security');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const handleCopy = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const postgresSchemaSql = `-- =========================================================
-- Smart Parking Cambodia - PostgreSQL 16 + PostGIS Schema
-- =========================================================

-- Enable PostGIS spatial extension for geospatial queries & routing
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Parking Lots Table (with PostGIS Geometry point for location)
CREATE TABLE parking_lots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    name_kh VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL, -- 'mall', 'office', 'hospital', 'university', 'stadium'
    address TEXT NOT NULL,
    address_kh TEXT NOT NULL,
    district VARCHAR(100) NOT NULL,
    location GEOMETRY(Point, 4326) NOT NULL, -- WGS84 GPS Coordinates (lng, lat)
    total_spaces INT NOT NULL DEFAULT 0,
    available_spaces INT NOT NULL DEFAULT 0,
    hourly_rate_usd NUMERIC(6, 2) NOT NULL DEFAULT 0.50,
    hourly_rate_khr INT NOT NULL DEFAULT 2000,
    image_url TEXT,
    operating_hours VARCHAR(100) DEFAULT '08:00 AM - 10:30 PM',
    contact_phone VARCHAR(50),
    operator_id UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Spatial index for sub-millisecond proximity queries (ST_DWithin / ST_Distance)
CREATE INDEX idx_parking_lots_location ON parking_lots USING GIST(location);

-- 2. Parking Spaces Table
CREATE TABLE parking_spaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_id UUID NOT NULL REFERENCES parking_lots(id) ON DELETE CASCADE,
    space_number VARCHAR(20) NOT NULL,
    level VARCHAR(50) NOT NULL, -- e.g. 'Level B1'
    status VARCHAR(30) NOT NULL DEFAULT 'available', -- 'available', 'occupied', 'reserved', 'maintenance'
    size VARCHAR(50) DEFAULT '2.5 m x 5.0 m',
    space_type VARCHAR(30) DEFAULT 'standard', -- 'standard', 'ev', 'handicap', 'vip'
    price_per_hour NUMERIC(6, 2) NOT NULL,
    image_url TEXT,
    current_vehicle_plate VARCHAR(50),
    occupied_since TIMESTAMPTZ,
    ai_confidence NUMERIC(4, 3),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_lot_space_num ON parking_spaces(lot_id, space_number);

-- 3. CCTV Cameras & AI Detection Configurations
CREATE TABLE cctv_cameras (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_id UUID NOT NULL REFERENCES parking_lots(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    location_description TEXT,
    stream_url TEXT NOT NULL, -- RTSP or WebRTC secure feed
    fps INT DEFAULT 25,
    resolution VARCHAR(30) DEFAULT '1920x1080',
    status VARCHAR(30) DEFAULT 'online',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Predefined Polygon Zones (Computer Vision Ground Truth)
CREATE TABLE ai_space_zones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    camera_id UUID NOT NULL REFERENCES cctv_cameras(id) ON DELETE CASCADE,
    space_id UUID NOT NULL REFERENCES parking_spaces(id) ON DELETE CASCADE,
    polygon_points JSONB NOT NULL, -- Array of 4 normalized vertices [{x: 0.12, y: 0.45}, ...]
    status VARCHAR(30) DEFAULT 'available',
    confidence NUMERIC(4, 3) DEFAULT 0.98,
    detected_vehicle_type VARCHAR(50),
    plate_detected VARCHAR(50),
    last_inferenced_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Bookings & Reservations
CREATE TABLE bookings (
    id VARCHAR(50) PRIMARY KEY, -- e.g. 'BK-KH-2026-8821'
    lot_id UUID NOT NULL REFERENCES parking_lots(id),
    space_id UUID NOT NULL REFERENCES parking_spaces(id),
    user_id UUID NOT NULL,
    vehicle_plate VARCHAR(50) NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    duration_hours INT NOT NULL,
    hourly_rate NUMERIC(6, 2) NOT NULL,
    service_fee NUMERIC(6, 2) DEFAULT 0.20,
    total_amount NUMERIC(6, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'USD',
    payment_method VARCHAR(30) NOT NULL, -- 'khqr', 'aba_pay', 'wing', 'card'
    payment_reference_id VARCHAR(100),
    status VARCHAR(30) DEFAULT 'active', -- 'active', 'completed', 'cancelled'
    qr_code_token TEXT NOT NULL,
    gate_check_in_time TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Gate Movements & ALPR Telemetry Logs
CREATE TABLE gate_activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_id UUID NOT NULL REFERENCES parking_lots(id),
    space_id UUID REFERENCES parking_spaces(id),
    vehicle_plate VARCHAR(50) NOT NULL,
    action VARCHAR(30) NOT NULL, -- 'Parked', 'Left', 'Reserved', 'Violation'
    fee_collected NUMERIC(6, 2),
    timestamp TIMESTAMPTZ DEFAULT NOW()
);`;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 bg-slate-900 text-slate-100 min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <FileCode className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                System Architecture & API Documentation
              </h1>
              <p className="text-xs text-slate-400">
                Enterprise specification for Smart Parking Cambodia: PostGIS schema, REST endpoints, and WebSocket events
              </p>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center flex-wrap gap-1 bg-slate-800 rounded-xl p-1 border border-slate-700">
          {[
            { id: 'security', label: 'Security & Production Audit' },
            { id: 'schema', label: 'PostgreSQL & ER' },
            { id: 'api', label: 'REST APIs' },
            { id: 'websockets', label: 'WebSockets' },
            { id: 'future', label: 'Future Roadmap' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 0: Security & Production-Readiness Audit */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-400" />
                Security & Production-Readiness Specification
              </h3>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/30">
                Audit Status: Hardened Configuration
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This specification details the defensive security architecture, server-side secret isolation, payment webhook verification, transactional concurrency controls, and boundary guarantees required for production deployment.
            </p>
          </div>

          {/* Module 1: Secret Isolation & Telegram Backend API Contract */}
          <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-400 font-mono text-xs flex items-center justify-center font-bold">1</span>
                Telegram Bot Token Server Isolation & API Contract
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Zero client-side token exposure. The client frontend never receives, stores, or handles bot tokens.
              </p>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <p className="leading-relaxed">
                <strong className="text-white">Threat Vector:</strong> Exposing <code>TELEGRAM_BOT_TOKEN</code> in client-side code, environment bundles (<code>VITE_</code> prefix), or browser <code>localStorage</code> permits any attacker to intercept the token, hijack the Telegram bot, inspect private customer messages, or broadcast malicious alerts.
              </p>
              <p className="leading-relaxed">
                <strong className="text-white">Remediation:</strong> All Telegram notifications are routed through the server-side proxy endpoint below. The bot token is maintained exclusively in server environment variables (<code>TELEGRAM_BOT_TOKEN</code>).
              </p>
            </div>

            {/* REST Contract Spec */}
            <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between text-slate-400 text-[11px] border-b border-slate-800 pb-2">
                <span className="text-emerald-400 font-bold">POST /api/notifications/telegram</span>
                <span>Content-Type: application/json</span>
              </div>
              <pre className="text-slate-300 overflow-x-auto text-[11px]">
{`// Request Payload:
{
  "chatId": "-1002245918231",
  "text": "🎟️ <b>SMART PARKING CONFIRMATION</b>\\n...",
  "parseMode": "HTML"
}

// Success Response (HTTP 200 OK):
{
  "success": true,
  "messageId": 98124,
  "dispatchedAt": "2026-10-17T07:15:00.000Z"
}

// Error Response (HTTP 400 / 429 / 500):
{
  "success": false,
  "error": "Rate limit exceeded. Telegram throttled request."
}`}
              </pre>
            </div>
          </div>

          {/* Module 2: LocalStorage vs Production Database */}
          <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 font-mono text-xs flex items-center justify-center font-bold">2</span>
                Storage Boundaries: LocalStorage (Prototype) vs PostgreSQL (Production)
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Explaining why browser storage cannot synchronize bookings across different users or devices.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-2">
                <h5 className="font-bold text-amber-400 text-xs">Current Prototype Mode (LocalStorage)</h5>
                <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
                  <li>Data is isolated to a single browser profile on one device.</li>
                  <li>Bookings made by Driver A never appear on Driver B's phone or Operator's tablet.</li>
                  <li>Clearing cookies or private browsing wipes booking and wallet balances.</li>
                  <li>No cryptographic validation of wallet balances or booking statuses.</li>
                </ul>
              </div>

              <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-2">
                <h5 className="font-bold text-emerald-400 text-xs">Production Architecture (PostgreSQL 16)</h5>
                <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
                  <li>Centralized ACID database with Row-Level Security (RLS).</li>
                  <li>Real-time WebSocket / SSE push when any parking space changes status.</li>
                  <li>Multi-tenant schema isolating operators, drivers, and administrators.</li>
                  <li>Zero reliance on client browser storage for financial or state authority.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Module 3: Concurrency, Race Conditions & Double-Booking Prevention */}
          <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-purple-500/20 text-purple-400 font-mono text-xs flex items-center justify-center font-bold">3</span>
                Double-Booking Mitigation & Database Concurrency Controls
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Preventing race conditions when multiple drivers attempt to reserve the same parking bay.
              </p>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <p className="leading-relaxed">
                <strong className="text-white">The Race Condition:</strong> If two drivers click "Book Space" on bay B1-01 simultaneously, in-memory client checks both evaluate to <code>true</code>. Without database-level isolation, two confirmed bookings will be issued for the identical space and timeframe.
              </p>
              <p className="leading-relaxed">
                <strong className="text-white">Production Database Constraint:</strong> Use PostgreSQL <code>btree_gist</code> extension with a temporal exclusion constraint that enforces mathematical non-overlap at the database engine level:
              </p>
            </div>

            <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 font-mono text-[11px] text-purple-300 overflow-x-auto">
              <pre>
{`-- Enforce strict mathematical non-overlap of active bookings on any parking space:
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE bookings
ADD CONSTRAINT no_overlapping_space_bookings
EXCLUDE USING gist (
    space_id WITH =,
    tsrange(start_time, end_time) WITH &&
)
WHERE (status IN ('active', 'upcoming'));`}
              </pre>
            </div>
          </div>

          {/* Module 4: Payment Webhook Verification Contract */}
          <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 font-mono text-xs flex items-center justify-center font-bold">4</span>
                Cryptographic Payment Webhook Verification (Bakong KHQR / ABA Pay)
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Never mark payments as genuinely paid without verified payment-provider confirmation.
              </p>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <p className="leading-relaxed">
                <strong className="text-white">Prototype State:</strong> The current prototype simulates a payment delay and generates a mock pass. In production, the client must never be trusted to declare a payment successful.
              </p>
              <p className="leading-relaxed">
                <strong className="text-white">Production Webhook Pipeline:</strong> The client creates a pending reservation (<code>payment_status = 'pending'</code>). The National Bank of Cambodia Bakong system sends an authenticated webhook with an HMAC signature. Only upon signature validation does the backend mark the booking as <code>paid</code>.
              </p>
            </div>

            <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between text-slate-400 text-[11px] border-b border-slate-800 pb-2">
                <span className="text-amber-400 font-bold">POST /api/payments/webhook</span>
                <span>Header: X-Signature-SHA256</span>
              </div>
              <pre className="text-slate-300 overflow-x-auto text-[11px]">
{`// 1. Server verifies HMAC-SHA256:
const expectedSig = crypto.createHmac('sha256', process.env.BAKONG_SECRET)
  .update(rawBody).digest('hex');
if (req.headers['x-signature-sha256'] !== expectedSig) {
  return res.status(401).json({ error: 'Invalid cryptographic signature' });
}

// 2. Atomically confirm booking:
UPDATE bookings
SET payment_status = 'paid', status = 'active', confirmed_at = NOW()
WHERE id = req.body.bookingId AND payment_status = 'pending';`}
              </pre>
            </div>
          </div>

          {/* Module 5: Routing & Traffic Transparency */}
          <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-400 font-mono text-xs flex items-center justify-center font-bold">5</span>
                Route Calculation & Traffic Integrity Guarantees
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Ensuring simulated or straight-line calculations are never falsely labeled as live Google traffic.
              </p>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <p className="leading-relaxed">
                <strong className="text-white">Contract Enforcement:</strong>
              </p>
              <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
                <li><code>isLiveTraffic</code> is set to <code>true</code> strictly when Google Maps Directions API responds with valid <code>duration_in_traffic</code> values.</li>
                <li>When the Google Maps API key is missing or calls fail, the system falls back to a straight-line estimate explicitly badged as <em>"Straight-Line Distance Estimate (Road navigation unavailable)"</em> with traffic marked as <em>"Not Available"</em>.</li>
                <li>Turn-by-turn simulation overlays in the driver interface are clearly flagged as demonstration simulation modes.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: PostgreSQL Schema & ER Diagram */}
      {activeTab === 'schema' && (
        <div className="space-y-6">
          {/* ER Diagram Card */}
          <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-400" />
                Entity Relationship Diagram (ERD)
              </h3>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                PostGIS 3.4 Spatial Enabled
              </span>
            </div>

            {/* Visual ER ASCII Diagram */}
            <div className="bg-slate-900 rounded-2xl p-4 font-mono text-xs text-slate-300 overflow-x-auto border border-slate-800 leading-relaxed">
              <pre className="text-blue-300">
{`┌─────────────────────────────────┐           1:N           ┌─────────────────────────────────┐
│          PARKING_LOTS           │ ─────────────────────── │         PARKING_SPACES          │
├─────────────────────────────────┤                         ├─────────────────────────────────┤
│ id (UUID, PK)                   │                         │ id (UUID, PK)                   │
│ name (VARCHAR)                  │                         │ lot_id (UUID, FK)               │
│ location (GEOMETRY:Point)       │                         │ space_number (VARCHAR)          │
│ total_spaces (INT)              │                         │ level (VARCHAR)                 │
│ hourly_rate_usd (NUMERIC)       │                         │ status (available/occupied)     │
│ operator_id (UUID)              │                         │ size, type, price_per_hour      │
└─────────────────────────────────┘                         └─────────────────────────────────┘
                 │                                                           │
                 │ 1:N                                                       │ 1:N
                 ▼                                                           ▼
┌─────────────────────────────────┐                         ┌─────────────────────────────────┐
│          CCTV_CAMERAS           │                         │            BOOKINGS             │
├─────────────────────────────────┤                         ├─────────────────────────────────┤
│ id (UUID, PK)                   │                         │ id (VARCHAR, PK)                │
│ lot_id (UUID, FK)               │                         │ space_id (UUID, FK)             │
│ stream_url (RTSP/WebRTC)        │                         │ vehicle_plate (ALPR formatted)  │
│ fps, resolution                 │                         │ start_time, end_time            │
└─────────────────────────────────┘                         │ total_amount, payment_method    │
                 │                                          │ qr_code_token (Digital Pass)    │
                 │ 1:N                                      └─────────────────────────────────┘
                 ▼
┌─────────────────────────────────┐
│         AI_SPACE_ZONES          │
├─────────────────────────────────┤
│ id (UUID, PK)                   │
│ camera_id (UUID, FK)            │
│ space_id (UUID, FK)             │
│ polygon_points (JSONB 4-pts)    │
│ status (available/occupied)     │
│ confidence, detected_type       │
└─────────────────────────────────┘`}
              </pre>
            </div>
          </div>

          {/* SQL Code Box */}
          <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Code className="w-4 h-4 text-emerald-400" />
                DDL Production Schema (SQL)
              </h3>
              <button
                onClick={() => handleCopy(postgresSchemaSql, 'sql')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition cursor-pointer"
              >
                {copiedSection === 'sql' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>

            <div className="bg-slate-900 rounded-2xl p-4 font-mono text-[11px] text-slate-300 overflow-x-auto max-h-96 border border-slate-800">
              <pre>{postgresSchemaSql}</pre>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REST APIs */}
      {activeTab === 'api' && (
        <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-blue-400" />
              REST API Endpoints Specification
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Base URL: <code className="text-blue-400">https://api.smartparking.gov.kh/v1</code>
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                method: 'GET',
                path: '/lots/nearby?lat=11.55&lng=104.92&radius=3000',
                desc: 'Find parking lots in Phnom Penh with real-time available space counts using PostGIS ST_DWithin query.',
                res: '{ lots: [...], total_found: 8 }'
              },
              {
                method: 'GET',
                path: '/lots/:id/spaces?level=B1',
                desc: 'Retrieve 2D bay layout and status for all spaces in a specific level (Available, Occupied, Reserved).',
                res: '{ spaces: [{ id: "A12", status: "available", size: "2.5x5.0m", price: 0.50 }] }'
              },
              {
                method: 'POST',
                path: '/bookings/reserve',
                desc: 'Hold space for driver, generate Bakong KHQR dynamic payload and digital gate pass token.',
                res: '{ booking_id: "BK-KH-2026-8821", khqr_string: "000201010212...", expires_in: 300 }'
              },
              {
                method: 'POST',
                path: '/payments/khqr/webhook',
                desc: 'NBC Bakong instant payment notification webhook. Automatically confirms booking and activates gate pass.',
                res: '{ status: "success", tx_hash: "0x89ab12...", confirmed_at: "2026-10-02T11:45:00Z" }'
              },
              {
                method: 'POST',
                path: '/ai/inference/stream-event',
                desc: 'Edge YOLOv8 camera node pushes detected car bounding box and space polygon IoU classification.',
                res: '{ status: "received", updated_spaces: ["A14"], latency_ms: 18 }'
              }
            ].map((ep, i) => (
              <div key={i} className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-2">
                <div className="flex items-center gap-3">
                  <span
                    className={`font-mono font-bold text-xs px-2.5 py-1 rounded-md ${
                      ep.method === 'GET'
                        ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                        : 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    {ep.method}
                  </span>
                  <span className="font-mono text-xs text-white font-bold">{ep.path}</span>
                </div>
                <p className="text-xs text-slate-400">{ep.desc}</p>
                <div className="bg-slate-950 p-2 rounded-lg font-mono text-[11px] text-slate-500">
                  Response: <span className="text-emerald-400">{ep.res}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: WebSockets */}
      {activeTab === 'websockets' && (
        <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400" />
              Real-time WebSocket Events (Socket.io)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Channel: <code className="text-emerald-400">wss://stream.smartparking.gov.kh/v1/live</code>
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                event: 'space:occupancy_changed',
                direction: 'Server ➔ Driver & Operator Clients',
                desc: 'Dispatched in real-time when the edge AI camera or ultrasonic sensor detects a vehicle arrival or departure.',
                payload: `{ spaceId: "aeon1-b1-a14", lotId: "lot-aeon-1", newStatus: "occupied", vehiclePlate: "2BL-8888 PP", confidence: 0.99 }`
              },
              {
                event: 'gate:alpr_recognized',
                direction: 'Edge Gate Camera ➔ Server',
                desc: 'Automatic License Plate Recognition camera scans approaching car. Matches against active reservation and commands barrier to raise.',
                payload: `{ gateId: "gate-aeon1-north", plate: "2BL-8888 PP", barrierCommand: "OPEN_ARM", bookingId: "BK-KH-2026-8821" }`
              },
              {
                event: 'payment:status_broadcast',
                direction: 'NBC Bakong ➔ Server ➔ Driver App',
                desc: 'Live push notification alerting driver of confirmed KHQR payment without polling.',
                payload: `{ bookingId: "BK-KH-2026-8821", status: "confirmed", gateQrActive: true }`
              }
            ].map((ws, i) => (
              <div key={i} className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20">
                    event: {ws.event}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">{ws.direction}</span>
                </div>
                <p className="text-xs text-slate-300">{ws.desc}</p>
                <div className="bg-slate-950 p-2.5 rounded-xl font-mono text-[11px] text-blue-300 border border-slate-800 overflow-x-auto">
                  {ws.payload}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Future Roadmap */}
      {activeTab === 'future' && (
        <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-400" />
              Future-Ready Smart Mobility Architecture
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Production modules designed for seamless expansion across Cambodian cities
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: 'Automatic License Plate Recognition (ALPR)',
                desc: 'Edge-based OCR trained on Cambodian license plate formats (e.g., 2BL-8888 Phnom Penh, Siem Reap, Battambang) for contactless barrier opening.'
              },
              {
                title: 'Smart City Data & Municipal Traffic API',
                desc: 'Open API for Phnom Penh City Hall (Sangkat & Khan authorities) to analyze curb utilization, reduce vehicle circling, and monitor emissions.'
              },
              {
                title: 'Automated Violation & Overstay Detection',
                desc: 'AI cameras automatically flag parking overstays, double parking, and unauthorized parking in EV and handicap bays.'
              },
              {
                title: 'Public Transit Integration',
                desc: 'Sync parking hubs with Phnom Penh City Bus routes and upcoming Airport Light Rail lines for seamless Park & Ride commutes.'
              }
            ].map((feat, i) => (
              <div key={i} className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-1.5">
                <h4 className="font-bold text-white text-xs flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-blue-400" />
                  {feat.title}
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
