/**
 * Smart Parking Cambodia - Persistent Data Store Engine
 * 
 * Provides disk-backed atomic persistence for:
 * - Driver & Operator Telegram bindings
 * - Operator facility chat routes
 * - Deduplication ledgers (alerts, reminders, webhook updates)
 * - Persistent booking sessions & subscription records across server restarts
 * - Admin & operator facility discount configurations
 */

import fs from 'fs';
import path from 'path';
import { INITIAL_PARKING_LOTS, INITIAL_PARKING_SPACES } from '../data/seedData';
import type { ParkingLot, ParkingSpace } from '../types';

export interface TelegramBindingRecord {
  userId: string;
  role: 'driver' | 'operator' | 'admin' | 'developer';
  name: string;
  email: string;
  chatId: string;
  telegramUserId?: string;
  username?: string;
  preferredLang: 'en' | 'kh' | 'bilingual';
  linkedAt: string;
  lastActiveAt?: string;
}

export interface OperatorChatConfig {
  operatorId: string;
  lotId?: string;
  facilityName: string;
  chatId: string;
  notifyOnOverstay: boolean;
  notifyOnNewBookings: boolean;
  configuredAt: string;
  configuredBy?: string;
}

export interface ServerSubscriptionRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  userPhone?: string;
  planType: 'free' | 'weekly' | 'monthly' | 'yearly';
  planName: string;
  price: number;
  currency: 'USD' | 'KHR';
  durationDays: number;
  startDate: string;
  expirationDate: string;
  status: 'active' | 'expired' | 'pending' | 'cancelled';
  paymentStatus: 'paid' | 'pending' | 'failed';
  autoRenew: boolean;
  paymentMethod?: string;
  paymentReference?: string;
  features: string[];
  cancelledAt?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServerSubscriptionPaymentRecord {
  id: string;
  subscriptionId: string;
  userId: string;
  userEmail: string;
  userName: string;
  planType: 'weekly' | 'monthly' | 'yearly';
  amount: number;
  currency: 'USD' | 'KHR';
  paymentMethod: 'bakong_khqr' | 'aba_pay' | 'credit_card' | 'wallet';
  paymentReference: string;
  transactionReference: string;
  paymentStatus: 'successful' | 'pending' | 'failed' | 'refunded';
  qrString?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface FacilitySubscriptionRules {
  lotId: string;
  lotName: string;
  operatorId: string;
  supportsEarlyAccess: boolean; // Priority booking early access
  earlyAccessMinutes: number;   // e.g. 15 minutes before general booking
  discountEnabled: boolean;     // Exclusive parking discount
  discountPercent: number;      // 5-10% configurable (e.g. 8%)
  maxDiscountUsd?: number;
  promotionStartDate?: string;
  promotionEndDate?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ServerSubscriptionConfig {
  plans: {
    free: { price: number; durationDays: number; name: string };
    weekly: { price: number; durationDays: number; name: string; discountPercent: number; favoriteLimit: number };
    monthly: { price: number; durationDays: number; name: string; discountPercent: number; favoriteLimit: number };
    yearly: { price: number; durationDays: number; name: string; discountPercent: number; favoriteLimit: number };
  };
  benefitsEnabled: {
    priorityBooking: boolean;
    parkingDiscounts: boolean;
    smartReminders: boolean;
    customReminders: boolean;
    parkingAssistant: boolean;
    favoriteLocations: boolean;
    spendingAnalytics: boolean;
    repeatBooking: boolean;
    exclusiveOffers: boolean;
  };
  facilityRules: Record<string, FacilitySubscriptionRules>;
}

export interface SubscriptionAuditRecord {
  id: string;
  timestamp: string;
  actorId: string;
  actorRole: string;
  action: string;
  targetUserId?: string;
  details: Record<string, any>;
}

export interface PersistentTelegramBotConfig {
  token?: string;
  username: string;
  botName: string;
  botId?: number;
  lastVerifiedAt?: string;
  isCustomToken?: boolean;
}

export interface PersistentStoreData {
  version: string;
  lastSavedAt: string;
  telegramBindings: TelegramBindingRecord[];
  operatorChatConfigs: OperatorChatConfig[];
  processedWebhookUpdateIds: number[];
  dispatchedAlertKeys: string[];
  telegramBotConfig?: PersistentTelegramBotConfig;
  subscriptions?: ServerSubscriptionRecord[];
  subscriptionPayments?: ServerSubscriptionPaymentRecord[];
  subscriptionConfig?: ServerSubscriptionConfig;
  subscriptionAuditLogs?: SubscriptionAuditRecord[];
  users?: PersistentUserData[];
  drivers?: PersistentDriverData[];
  vehicles?: PersistentVehicleData[];
  parkingSessions?: any[];
  parkingLots?: ParkingLot[];
  parkingSpaces?: ParkingSpace[];
}

export interface PersistentUserData {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: 'developer' | 'admin' | 'operator' | 'driver';
  operatorId?: string;
  status: 'active' | 'suspended';
  isDevelopmentSeed?: boolean;
  aliases?: string[];
  alternatePasswordHashes?: string[];
}

export interface PersistentDriverData {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehiclePlate: string;
  totalBookings: number;
  totalSpentUsd: number;
  status: 'active' | 'suspended';
  registeredAt: string;
}

export interface PersistentVehicleData {
  id: string;
  driverId: string;
  plate: string;
  makeModel: string;
  color?: string;
  isDefault: boolean;
  registeredAt: string;
}

export function getDataDirectory(): string {
  if (process.env.DATA_DIR) {
    return path.resolve(process.env.DATA_DIR);
  }
  // In Netlify serverless functions or AWS Lambda, process.cwd() is read-only (/var/task)
  if (process.env.NETLIFY === 'true' || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT) {
    return path.resolve('/tmp', 'smart_parking_data');
  }
  return path.resolve(process.cwd(), 'data');
}

export function getStoreFilePath(): string {
  return path.join(getDataDirectory(), 'smart_parking_store.json');
}

// In-memory operational indices
const bindingsByUserId = new Map<string, TelegramBindingRecord>();
const bindingsByChatId = new Map<string, TelegramBindingRecord>();
const operatorConfigsByOpId = new Map<string, OperatorChatConfig>();
const operatorConfigsByLotId = new Map<string, OperatorChatConfig>();
const processedUpdatesSet = new Set<number>();
const dispatchedAlertsSet = new Set<string>();

// Persistent User & Driver Indices
const persistentUsersById = new Map<string, PersistentUserData>();
const persistentDriversById = new Map<string, PersistentDriverData>();
const persistentVehiclesById = new Map<string, PersistentVehicleData>();
const persistentParkingSessionsById = new Map<string, any>();
const persistentLotsById = new Map<string, ParkingLot>();
const persistentSpacesById = new Map<string, ParkingSpace>();

// Subscription in-memory indices
const subscriptionsById = new Map<string, ServerSubscriptionRecord>();
const subscriptionsByUserId = new Map<string, ServerSubscriptionRecord>();
const subscriptionPaymentsById = new Map<string, ServerSubscriptionPaymentRecord>();
const subscriptionAuditLogs: SubscriptionAuditRecord[] = [];

// Authoritative Persistent Telegram Bot Configuration
export const DEFAULT_OFFICIAL_TELEGRAM_BOT_CONFIG: PersistentTelegramBotConfig = {
  token: '9038708862:AAEWc1Xt7uB3UCN6ug11jEk3AQLPaausPZY',
  username: 'ParkEaseKHbot',
  botName: 'ParkEase KH',
  botId: 9038708862,
};

let currentTelegramBotConfig: PersistentTelegramBotConfig = {
  ...DEFAULT_OFFICIAL_TELEGRAM_BOT_CONFIG,
};

// Default Subscription Configuration
export const DEFAULT_SUBSCRIPTION_CONFIG: ServerSubscriptionConfig = {
  plans: {
    free: { price: 0, durationDays: 0, name: 'Free Driver' },
    weekly: { price: 2.99, durationDays: 7, name: 'Weekly Premium', discountPercent: 5, favoriteLimit: 5 },
    monthly: { price: 7.99, durationDays: 30, name: 'Monthly Premium', discountPercent: 8, favoriteLimit: 999 },
    yearly: { price: 59.99, durationDays: 365, name: 'Yearly Premium', discountPercent: 10, favoriteLimit: 999 },
  },
  benefitsEnabled: {
    priorityBooking: true,
    parkingDiscounts: true,
    smartReminders: true,
    customReminders: true,
    parkingAssistant: true,
    favoriteLocations: true,
    spendingAnalytics: true,
    repeatBooking: true,
    exclusiveOffers: true,
  },
  facilityRules: {
    'lot-city-center': {
      lotId: 'lot-city-center',
      lotName: 'City Center Garage',
      operatorId: 'op-city-center',
      supportsEarlyAccess: true,
      earlyAccessMinutes: 15,
      discountEnabled: true,
      discountPercent: 8,
      maxDiscountUsd: 5.0,
    },
    'lot-aeon-1': {
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh (AEON 1)',
      operatorId: 'op-aeon',
      supportsEarlyAccess: true,
      earlyAccessMinutes: 15,
      discountEnabled: true,
      discountPercent: 8,
      maxDiscountUsd: 10.0,
    },
    'lot-vattanac': {
      lotId: 'lot-vattanac',
      lotName: 'Vattanac Capital Tower',
      operatorId: 'op-vattanac',
      supportsEarlyAccess: true,
      earlyAccessMinutes: 15,
      discountEnabled: true,
      discountPercent: 10,
      maxDiscountUsd: 15.0,
    },
    'lot-metro-mall': {
      lotId: 'lot-metro-mall',
      lotName: 'Metro Mall Parking',
      operatorId: 'op-metro-mall',
      supportsEarlyAccess: true,
      earlyAccessMinutes: 15,
      discountEnabled: true,
      discountPercent: 5,
      maxDiscountUsd: 4.0,
    },
    'lot-riverfront': {
      lotId: 'lot-riverfront',
      lotName: 'Riverfront Parking',
      operatorId: 'op-riverfront',
      supportsEarlyAccess: false,
      earlyAccessMinutes: 0,
      discountEnabled: false,
      discountPercent: 0,
    },
    'lot-calmette': {
      lotId: 'lot-calmette',
      lotName: 'Calmette Hospital Smart Parking',
      operatorId: 'op-calmette',
      supportsEarlyAccess: false,
      earlyAccessMinutes: 0,
      discountEnabled: false,
      discountPercent: 0,
    },
  },
};

let currentSubscriptionConfig: ServerSubscriptionConfig = { ...DEFAULT_SUBSCRIPTION_CONFIG };

let isInitialized = false;
let saveDebounceTimer: NodeJS.Timeout | null = null;

/**
 * Initializes persistent data from disk or seeds default structure.
 */
export function initPersistentStore() {
  if (isInitialized) return;

  try {
    const dataDir = getDataDirectory();
    const storeFile = getStoreFilePath();

    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // Determine seed source: target store file, or fall back to repository bundled seed
    let fileToRead = storeFile;
    if (!fs.existsSync(fileToRead)) {
      const repoBundled = path.resolve(process.cwd(), 'data', 'smart_parking_store.json');
      if (fs.existsSync(repoBundled) && repoBundled !== fileToRead) {
        fileToRead = repoBundled;
      }
    }

    if (fs.existsSync(fileToRead)) {
      const raw = fs.readFileSync(fileToRead, 'utf-8');
      const data: PersistentStoreData = JSON.parse(raw);

      if (Array.isArray(data.telegramBindings)) {
        for (const b of data.telegramBindings) {
          bindingsByUserId.set(b.userId, b);
          bindingsByChatId.set(b.chatId, b);
        }
      }

      if (Array.isArray(data.operatorChatConfigs)) {
        for (const c of data.operatorChatConfigs) {
          operatorConfigsByOpId.set(c.operatorId, c);
          if (c.lotId) operatorConfigsByLotId.set(c.lotId, c);
        }
      }

      if (Array.isArray(data.processedWebhookUpdateIds)) {
        for (const id of data.processedWebhookUpdateIds) {
          processedUpdatesSet.add(id);
        }
      }

      if (Array.isArray(data.dispatchedAlertKeys)) {
        for (const k of data.dispatchedAlertKeys) {
          dispatchedAlertsSet.add(k);
        }
      }

      // Load Users
      if (Array.isArray(data.users)) {
        for (const u of data.users) {
          persistentUsersById.set(u.id, u);
        }
      }

      // Load Drivers
      if (Array.isArray(data.drivers)) {
        for (const d of data.drivers) {
          persistentDriversById.set(d.id, d);
        }
      }

      // Load Vehicles
      if (Array.isArray(data.vehicles)) {
        for (const v of data.vehicles) {
          persistentVehiclesById.set(v.id, v);
        }
      }

      // Load Persistent Parking Sessions
      if (Array.isArray(data.parkingSessions)) {
        for (const s of data.parkingSessions) {
          if (s && s.id) {
            persistentParkingSessionsById.set(s.id, s);
          }
        }
      }

      // Load Persistent Parking Lots & Spaces (or seed defaults if absent)
      if (Array.isArray(data.parkingLots) && data.parkingLots.length > 0) {
        for (const lot of data.parkingLots) {
          if (lot && lot.id) persistentLotsById.set(lot.id, lot);
        }
        // Ensure newly added seed lots (like FREE public parking zones) are merged in
        for (const seedLot of INITIAL_PARKING_LOTS) {
          if (!persistentLotsById.has(seedLot.id)) {
            persistentLotsById.set(seedLot.id, { ...seedLot });
          }
        }
      } else {
        for (const seedLot of INITIAL_PARKING_LOTS) {
          persistentLotsById.set(seedLot.id, { ...seedLot });
        }
      }

      if (Array.isArray(data.parkingSpaces) && data.parkingSpaces.length > 0) {
        for (const sp of data.parkingSpaces) {
          if (sp && sp.id) persistentSpacesById.set(sp.id, sp);
        }
        for (const seedSp of INITIAL_PARKING_SPACES) {
          if (!persistentSpacesById.has(seedSp.id)) {
            persistentSpacesById.set(seedSp.id, { ...seedSp });
          }
        }
      } else {
        for (const seedSp of INITIAL_PARKING_SPACES) {
          persistentSpacesById.set(seedSp.id, { ...seedSp });
        }
      }

      // Load Subscriptions
      if (Array.isArray(data.subscriptions)) {
        const now = new Date();
        for (const sub of data.subscriptions) {
          // Auto-check expiry on boot
          if (sub.status === 'active' && sub.expirationDate && new Date(sub.expirationDate) < now) {
            sub.status = 'expired';
            sub.updatedAt = now.toISOString();
          }
          subscriptionsById.set(sub.id, sub);
          subscriptionsByUserId.set(sub.userId, sub);
        }
      }

      // Load Subscription Payments
      if (Array.isArray(data.subscriptionPayments)) {
        for (const p of data.subscriptionPayments) {
          subscriptionPaymentsById.set(p.id, p);
        }
      }

      // Load Subscription Config
      if (data.subscriptionConfig) {
        currentSubscriptionConfig = {
          plans: { ...DEFAULT_SUBSCRIPTION_CONFIG.plans, ...(data.subscriptionConfig.plans || {}) },
          benefitsEnabled: { ...DEFAULT_SUBSCRIPTION_CONFIG.benefitsEnabled, ...(data.subscriptionConfig.benefitsEnabled || {}) },
          facilityRules: { ...DEFAULT_SUBSCRIPTION_CONFIG.facilityRules, ...(data.subscriptionConfig.facilityRules || {}) },
        };
      }

      // Load Audit logs
      if (Array.isArray(data.subscriptionAuditLogs)) {
        subscriptionAuditLogs.push(...data.subscriptionAuditLogs);
      }

      // Load Telegram Bot Configuration
      if (data.telegramBotConfig) {
        currentTelegramBotConfig = {
          ...DEFAULT_OFFICIAL_TELEGRAM_BOT_CONFIG,
          ...data.telegramBotConfig,
          username: (data.telegramBotConfig.username || DEFAULT_OFFICIAL_TELEGRAM_BOT_CONFIG.username).replace(/^@/, ''),
          botName: data.telegramBotConfig.botName || DEFAULT_OFFICIAL_TELEGRAM_BOT_CONFIG.botName,
        };
      }

      // Apply environment variable overrides if provided
      if (process.env.TELEGRAM_BOT_TOKEN) {
        currentTelegramBotConfig.token = process.env.TELEGRAM_BOT_TOKEN.trim();
      }
      if (process.env.TELEGRAM_BOT_USERNAME) {
        currentTelegramBotConfig.username = process.env.TELEGRAM_BOT_USERNAME.trim().replace(/^@/, '');
      }
      if (process.env.TELEGRAM_BOT_NAME) {
        currentTelegramBotConfig.botName = process.env.TELEGRAM_BOT_NAME.trim();
      }

      console.log(`[DataStore] Loaded persistent state: ${persistentUsersById.size} users, ${bindingsByUserId.size} Telegram bindings, ${subscriptionsById.size} subscriptions. Active Bot: @${currentTelegramBotConfig.username}`);
    } else {
      // Seed default operator configuration for AEON Mall and Olympic Stadium
      const defaultOpAeon: OperatorChatConfig = {
        operatorId: 'op-aeon',
        lotId: 'lot-aeon-1',
        facilityName: 'AEON Mall Phnom Penh (Basement 1)',
        chatId: process.env.OPERATOR_TELEGRAM_CHAT_ID || '',
        notifyOnOverstay: true,
        notifyOnNewBookings: true,
        configuredAt: new Date().toISOString(),
        configuredBy: 'SYSTEM_BOOTSTRAP',
      };
      operatorConfigsByOpId.set(defaultOpAeon.operatorId, defaultOpAeon);
      operatorConfigsByLotId.set(defaultOpAeon.lotId!, defaultOpAeon);

      // Seed sample active monthly subscriber for demonstration (Sokha Chan)
      const now = new Date();
      const demoSub: ServerSubscriptionRecord = {
        id: 'sub-usr-driver-sokha',
        userId: 'usr-driver-sokha',
        userEmail: 'sokha.chan@gmail.com',
        userName: 'Sokha Chan',
        userPhone: '+855 12 888 999',
        planType: 'monthly',
        planName: 'Monthly Premium',
        price: 7.99,
        currency: 'USD',
        durationDays: 30,
        startDate: new Date(now.getTime() - 5 * 86400000).toISOString(),
        expirationDate: new Date(now.getTime() + 25 * 86400000).toISOString(),
        status: 'active',
        paymentStatus: 'paid',
        autoRenew: true,
        paymentMethod: 'bakong_khqr',
        paymentReference: 'KHQR-SP-88219001',
        features: [
          'All Free Driver features included.',
          '15-minute Early Access Priority Booking at participating facilities.',
          '8% Exclusive Parking Discount on eligible participating garages.',
          'Unlimited saved favorite parking locations.',
          'One-tap instant repeat for previous bookings.',
          'Premium Parking Assistant recommendations.',
          'Full custom reminder intervals & Telegram alerts.',
        ],
        createdAt: new Date(now.getTime() - 5 * 86400000).toISOString(),
        updatedAt: now.toISOString(),
      };
      subscriptionsById.set(demoSub.id, demoSub);
      subscriptionsByUserId.set(demoSub.userId, demoSub);

      const demoPayment: ServerSubscriptionPaymentRecord = {
        id: 'pay-seed-001',
        subscriptionId: demoSub.id,
        userId: demoSub.userId,
        userEmail: demoSub.userEmail,
        userName: demoSub.userName,
        planType: 'monthly',
        amount: 7.99,
        currency: 'USD',
        paymentMethod: 'bakong_khqr',
        paymentReference: 'KHQR-SP-88219001',
        transactionReference: 'KHQR-SP-88219001',
        paymentStatus: 'successful',
        verifiedAt: new Date(now.getTime() - 5 * 86400000).toISOString(),
        createdAt: new Date(now.getTime() - 5 * 86400000).toISOString(),
      };
      subscriptionPaymentsById.set(demoPayment.id, demoPayment);

      flushStoreToDiskSync();
      console.log('[DataStore] Initialized fresh persistent data store at', storeFile);
    }
  } catch (err) {
    console.error('[DataStore] Warning: Error initializing persistent store:', err);
  }

  isInitialized = true;
}

/**
 * Flushes state synchronously to disk (e.g. during shutdown or bootstrap).
 */
export function flushStoreToDiskSync() {
  try {
    const dataDir = getDataDirectory();
    const storeFile = getStoreFilePath();

    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    const payload: PersistentStoreData = {
      version: '1.2.0',
      lastSavedAt: new Date().toISOString(),
      telegramBindings: Array.from(bindingsByUserId.values()),
      operatorChatConfigs: Array.from(operatorConfigsByOpId.values()),
      processedWebhookUpdateIds: Array.from(processedUpdatesSet).slice(-2000),
      dispatchedAlertKeys: Array.from(dispatchedAlertsSet).slice(-5000),
      telegramBotConfig: currentTelegramBotConfig,
      subscriptions: Array.from(subscriptionsById.values()),
      subscriptionPayments: Array.from(subscriptionPaymentsById.values()),
      subscriptionConfig: currentSubscriptionConfig,
      subscriptionAuditLogs: subscriptionAuditLogs.slice(-1000),
      users: Array.from(persistentUsersById.values()),
      drivers: Array.from(persistentDriversById.values()),
      vehicles: Array.from(persistentVehiclesById.values()),
      parkingSessions: Array.from(persistentParkingSessionsById.values()),
      parkingLots: Array.from(persistentLotsById.values()),
      parkingSpaces: Array.from(persistentSpacesById.values()),
    };

    const tmpFile = `${storeFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), 'utf-8');
    fs.renameSync(tmpFile, storeFile);
  } catch (err) {
    console.error('[DataStore] Error flushing persistent data:', err);
  }
}

/**
 * Debounced background write to avoid blocking API request cycles.
 */
export function scheduleStoreFlush() {
  if (saveDebounceTimer) return;
  saveDebounceTimer = setTimeout(() => {
    saveDebounceTimer = null;
    flushStoreToDiskSync();
  }, 1000);
  if (saveDebounceTimer && typeof saveDebounceTimer.unref === 'function') {
    saveDebounceTimer.unref();
  }
}

// ==========================================
// PERSISTENT USERS & DRIVERS HELPERS
// ==========================================

export function savePersistentUser(user: PersistentUserData): void {
  persistentUsersById.set(user.id, user);
  scheduleStoreFlush();
}

export function getAllPersistentUsers(): PersistentUserData[] {
  return Array.from(persistentUsersById.values());
}

export function getPersistentUserByEmail(email: string): PersistentUserData | undefined {
  if (!email || typeof email !== 'string') return undefined;
  const clean = email.trim().toLowerCase();
  for (const u of persistentUsersById.values()) {
    if (u.email.trim().toLowerCase() === clean) return u;
    if (u.aliases && u.aliases.some((a) => a.trim().toLowerCase() === clean)) return u;
  }
  return undefined;
}

export function savePersistentDriver(driver: PersistentDriverData): void {
  persistentDriversById.set(driver.id, driver);
  scheduleStoreFlush();
}

export function getAllPersistentDrivers(): PersistentDriverData[] {
  return Array.from(persistentDriversById.values());
}

export function savePersistentVehicle(vehicle: PersistentVehicleData): void {
  persistentVehiclesById.set(vehicle.id, vehicle);
  scheduleStoreFlush();
}

export function getAllPersistentVehicles(): PersistentVehicleData[] {
  return Array.from(persistentVehiclesById.values());
}

// ==========================================
// PERSISTENT PARKING SESSIONS (RECOVERY ACROSS RESTARTS)
// ==========================================

export function savePersistentParkingSession(session: any): void {
  if (!session || !session.id) return;
  persistentParkingSessionsById.set(session.id, { ...session });
  scheduleStoreFlush();
}

export function getAllPersistentParkingSessions(): any[] {
  return Array.from(persistentParkingSessionsById.values());
}

export function removePersistentParkingSession(sessionId: string): void {
  persistentParkingSessionsById.delete(sessionId);
  scheduleStoreFlush();
}

// ==========================================
// TELEGRAM ACCOUNT BINDINGS
// ==========================================

export function saveTelegramBinding(binding: TelegramBindingRecord) {
  const existing = bindingsByUserId.get(binding.userId);
  if (existing && existing.chatId !== binding.chatId) {
    bindingsByChatId.delete(existing.chatId);
  }
  bindingsByUserId.set(binding.userId, binding);
  bindingsByChatId.set(binding.chatId, binding);
  scheduleStoreFlush();
}

export function getTelegramBindingByUserId(userId: string): TelegramBindingRecord | undefined {
  return bindingsByUserId.get(userId);
}

export function getTelegramBindingByUser(userIdOrEmail: string): TelegramBindingRecord | undefined {
  if (!userIdOrEmail) return undefined;
  const clean = userIdOrEmail.trim().toLowerCase();
  const byId = bindingsByUserId.get(userIdOrEmail.trim());
  if (byId) return byId;
  for (const b of bindingsByUserId.values()) {
    if (b.email && b.email.trim().toLowerCase() === clean) {
      return b;
    }
  }
  return undefined;
}

export function getTelegramBindingByChatId(chatId: string): TelegramBindingRecord | undefined {
  return bindingsByChatId.get(chatId.trim());
}

export function removeTelegramBinding(userId: string): boolean {
  const existing = bindingsByUserId.get(userId);
  if (!existing) return false;
  bindingsByUserId.delete(userId);
  bindingsByChatId.delete(existing.chatId);
  scheduleStoreFlush();
  return true;
}

export function getAllTelegramBindings(): TelegramBindingRecord[] {
  return Array.from(bindingsByUserId.values());
}

export function getPersistentTelegramBotConfig(): PersistentTelegramBotConfig {
  return { ...currentTelegramBotConfig };
}

export function savePersistentTelegramBotConfig(
  updates: Partial<PersistentTelegramBotConfig>
): PersistentTelegramBotConfig {
  currentTelegramBotConfig = {
    ...currentTelegramBotConfig,
    ...updates,
    username: updates.username ? updates.username.trim().replace(/^@/, '') : currentTelegramBotConfig.username,
    botName: updates.botName ? updates.botName.trim() : currentTelegramBotConfig.botName,
    lastVerifiedAt: new Date().toISOString(),
  };
  scheduleStoreFlush();
  return { ...currentTelegramBotConfig };
}

// ==========================================
// OPERATOR FACILITY CHAT CONFIGS
// ==========================================

export function saveOperatorChatConfig(config: OperatorChatConfig) {
  operatorConfigsByOpId.set(config.operatorId, config);
  if (config.lotId) {
    operatorConfigsByLotId.set(config.lotId, config);
  }
  scheduleStoreFlush();
}

export function getOperatorChatConfig(operatorId: string, lotId?: string): OperatorChatConfig | undefined {
  if (lotId && operatorConfigsByLotId.has(lotId)) {
    return operatorConfigsByLotId.get(lotId);
  }
  return operatorConfigsByOpId.get(operatorId);
}

export function getAllOperatorChatConfigs(): OperatorChatConfig[] {
  return Array.from(operatorConfigsByOpId.values());
}

// ==========================================
// SUBSCRIPTION REPOSITORY & ACCESS CONTROL
// ==========================================

/**
 * Retrieves user's subscription record with automatic expiration enforcement.
 * If expirationDate < now, status is automatically transitioned to 'expired'.
 */
export function getSubscriptionByUserId(userId: string): ServerSubscriptionRecord | undefined {
  if (!userId) return undefined;
  const sub = subscriptionsByUserId.get(userId);
  if (!sub) return undefined;

  // Real-time expiry check
  if (sub.status === 'active' && sub.expirationDate && new Date(sub.expirationDate) < new Date()) {
    sub.status = 'expired';
    sub.updatedAt = new Date().toISOString();
    scheduleStoreFlush();
  }

  return sub;
}

/**
 * Authoritatively verifies whether a user has an active, unexpired Premium subscription.
 * Returns true ONLY for weekly, monthly, or yearly plans with active status and future expiration.
 * Returns false for Free users, unverified plans, expired plans, or cancelled subscriptions.
 */
export function isUserActivePremiumSubscriber(userId: string, currentTimestamp?: number): boolean {
  if (!userId) return false;
  const sub = subscriptionsByUserId.get(userId);
  if (!sub) return false;

  // Free users or non-premium plans are not Premium subscribers
  if (!['weekly', 'monthly', 'yearly'].includes(sub.planType)) {
    return false;
  }

  // Must be active status
  if (sub.status !== 'active') {
    return false;
  }

  // Must have a valid future expiration date
  if (!sub.expirationDate) {
    return false;
  }

  const expTime = new Date(sub.expirationDate).getTime();
  const now = typeof currentTimestamp === 'number' ? currentTimestamp : Date.now();

  if (isNaN(expTime) || expTime <= now) {
    // If expired, update status in store
    sub.status = 'expired';
    sub.updatedAt = new Date(now).toISOString();
    scheduleStoreFlush();
    return false;
  }

  return true;
}

export function getSubscriptionById(id: string): ServerSubscriptionRecord | undefined {
  const sub = subscriptionsById.get(id);
  if (!sub) return undefined;

  if (sub.status === 'active' && sub.expirationDate && new Date(sub.expirationDate) < new Date()) {
    sub.status = 'expired';
    sub.updatedAt = new Date().toISOString();
    scheduleStoreFlush();
  }

  return sub;
}

export function saveSubscription(sub: ServerSubscriptionRecord): ServerSubscriptionRecord {
  sub.updatedAt = new Date().toISOString();
  subscriptionsById.set(sub.id, sub);
  subscriptionsByUserId.set(sub.userId, sub);
  scheduleStoreFlush();
  return sub;
}

export function getAllSubscriptions(): ServerSubscriptionRecord[] {
  const now = new Date();
  const list = Array.from(subscriptionsById.values());
  for (const s of list) {
    if (s.status === 'active' && s.expirationDate && new Date(s.expirationDate) < now) {
      s.status = 'expired';
      s.updatedAt = now.toISOString();
    }
  }
  return list;
}

export function saveSubscriptionPayment(payment: ServerSubscriptionPaymentRecord): ServerSubscriptionPaymentRecord {
  subscriptionPaymentsById.set(payment.id, payment);
  scheduleStoreFlush();
  return payment;
}
export const recordSubscriptionPayment = saveSubscriptionPayment;

export function getSubscriptionPaymentById(id: string): ServerSubscriptionPaymentRecord | undefined {
  return subscriptionPaymentsById.get(id);
}

export function getSubscriptionPaymentByRef(ref: string): ServerSubscriptionPaymentRecord | undefined {
  for (const p of subscriptionPaymentsById.values()) {
    if (p.paymentReference === ref || p.transactionReference === ref) {
      return p;
    }
  }
  return undefined;
}

export function getSubscriptionPaymentsByUserId(userId: string): ServerSubscriptionPaymentRecord[] {
  return Array.from(subscriptionPaymentsById.values())
    .filter((p) => p.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getAllSubscriptionPayments(): ServerSubscriptionPaymentRecord[] {
  return Array.from(subscriptionPaymentsById.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

// ==========================================
// CONFIGURATION & OPERATOR FACILITY RULES
// ==========================================

export function getSubscriptionConfig(): ServerSubscriptionConfig {
  return currentSubscriptionConfig;
}

export function updateSubscriptionConfig(partial: Partial<ServerSubscriptionConfig>): ServerSubscriptionConfig {
  if (partial.plans) {
    currentSubscriptionConfig.plans = { ...currentSubscriptionConfig.plans, ...partial.plans };
  }
  if (partial.benefitsEnabled) {
    currentSubscriptionConfig.benefitsEnabled = { ...currentSubscriptionConfig.benefitsEnabled, ...partial.benefitsEnabled };
  }
  if (partial.facilityRules) {
    currentSubscriptionConfig.facilityRules = { ...currentSubscriptionConfig.facilityRules, ...partial.facilityRules };
  }
  scheduleStoreFlush();
  return currentSubscriptionConfig;
}

export function getFacilitySubscriptionRule(lotId: string): FacilitySubscriptionRules | undefined {
  return currentSubscriptionConfig.facilityRules[lotId];
}

export function saveFacilitySubscriptionRule(rule: FacilitySubscriptionRules): FacilitySubscriptionRules {
  rule.updatedAt = new Date().toISOString();
  currentSubscriptionConfig.facilityRules[rule.lotId] = rule;
  scheduleStoreFlush();
  return rule;
}

export function recordSubscriptionAuditLog(log: Omit<SubscriptionAuditRecord, 'id' | 'timestamp'>) {
  const entry: SubscriptionAuditRecord = {
    id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    ...log,
  };
  subscriptionAuditLogs.push(entry);
  if (subscriptionAuditLogs.length > 2000) {
    subscriptionAuditLogs.splice(0, subscriptionAuditLogs.length - 2000);
  }
  scheduleStoreFlush();
  return entry;
}

export function getSubscriptionAuditLogs(): SubscriptionAuditRecord[] {
  return [...subscriptionAuditLogs].reverse();
}

// ==========================================
// DEDUPLICATION & REPLAY PREVENTION
// ==========================================

export function isUpdateProcessed(updateId: number): boolean {
  if (processedUpdatesSet.has(updateId)) {
    return true;
  }
  processedUpdatesSet.add(updateId);
  scheduleStoreFlush();
  return false;
}

export function hasAlertBeenDispatched(alertKey: string): boolean {
  return dispatchedAlertsSet.has(alertKey);
}

export function markAlertAsDispatched(alertKey: string) {
  dispatchedAlertsSet.add(alertKey);
  scheduleStoreFlush();
}

export function clearDispatchedAlertsForTesting() {
  dispatchedAlertsSet.clear();
}

// ==========================================
// PERSISTENT PARKING LOTS & SPACES INVENTORY
// ==========================================

function ensureParkingInventorySeeded() {
  if (persistentLotsById.size === 0) {
    for (const lot of INITIAL_PARKING_LOTS) {
      persistentLotsById.set(lot.id, { ...lot });
    }
  }
  if (persistentSpacesById.size === 0) {
    for (const sp of INITIAL_PARKING_SPACES) {
      persistentSpacesById.set(sp.id, { ...sp });
    }
  }
}

export function getPersistentParkingState(): {
  lots: ParkingLot[];
  spaces: ParkingSpace[];
  lastUpdated: string;
} {
  ensureParkingInventorySeeded();
  return {
    lots: Array.from(persistentLotsById.values()),
    spaces: Array.from(persistentSpacesById.values()),
    lastUpdated: new Date().toISOString(),
  };
}

export function updatePersistentSpaceStatus(
  spaceId: string,
  status: 'available' | 'occupied' | 'reserved',
  vehiclePlate?: string,
  fallbackSpace?: ParkingSpace
): { lot?: ParkingLot; space?: ParkingSpace } {
  ensureParkingInventorySeeded();
  let target = persistentSpacesById.get(spaceId);
  if (!target && fallbackSpace) {
    target = { ...fallbackSpace };
  }
  if (!target) {
    return {};
  }

  const prevStatus = target.status;
  const updatedSpace: ParkingSpace = {
    ...target,
    status,
    currentVehiclePlate: status === 'available' ? undefined : (vehiclePlate || target.currentVehiclePlate),
    occupiedSince: status === 'occupied' ? 'Just now' : undefined,
    lastVerifiedAt: new Date().toISOString(),
  };
  persistentSpacesById.set(updatedSpace.id, updatedSpace);

  let updatedLot = persistentLotsById.get(updatedSpace.lotId);
  if (updatedLot && prevStatus !== status) {
    let delta = 0;
    if (prevStatus !== 'available' && status === 'available') delta = 1;
    else if (prevStatus === 'available' && status !== 'available') delta = -1;
    updatedLot = {
      ...updatedLot,
      availableSpaces: Math.max(0, Math.min(updatedLot.totalSpaces, updatedLot.availableSpaces + delta)),
      lastUpdated: new Date().toISOString(),
    };
    persistentLotsById.set(updatedLot.id, updatedLot);
  }

  scheduleStoreFlush();
  return { lot: updatedLot, space: updatedSpace };
}

export function resetPersistentParkingDemoState(): {
  lots: ParkingLot[];
  spaces: ParkingSpace[];
  lastUpdated: string;
} {
  persistentLotsById.clear();
  persistentSpacesById.clear();
  for (const lot of INITIAL_PARKING_LOTS) {
    persistentLotsById.set(lot.id, { ...lot });
  }
  for (const sp of INITIAL_PARKING_SPACES) {
    persistentSpacesById.set(sp.id, { ...sp });
  }
  scheduleStoreFlush();
  return getPersistentParkingState();
}

// Initialize on module load
initPersistentStore();
