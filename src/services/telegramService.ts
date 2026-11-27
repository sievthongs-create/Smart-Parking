/**
 * Comprehensive client service for Telegram Bot integration, status checking,
 * notification delivery, and message formatting.
 */

import { TelegramSettings } from '../types';

export interface TelegramStatusResponse {
  configured: boolean;
  connected: boolean;
  isBackendReady?: boolean;
  success?: boolean;
  mode: 'LIVE_API' | 'SANDBOX_SIMULATION' | 'ERROR' | 'OFFLINE';
  botName?: string;
  username?: string;
  botId?: number;
  status: string;
  message?: string;
  error?: string;
  bot?: {
    id: number;
    firstName: string;
    username: string;
    canJoinGroups: boolean;
    canReadAllGroupMessages: boolean;
    supportsInlineQueries: boolean;
  };
}

export interface TelegramBinding {
  userId: string;
  role: string;
  name: string;
  email: string;
  chatId: string;
  username?: string;
  preferredLang: string;
  linkedAt: string;
}

export interface LinkCodeResponse {
  success: boolean;
  code: string;
  deepLink: string;
  expiresInSeconds: number;
  botUsername?: string;
}

export interface TelegramSendResult {
  success: boolean;
  messageId?: number;
  simulated?: boolean;
  error?: string;
  mode?: string;
  chatId?: string;
}

// -------------------------------------------------------------
// CORE API CALLS
// -------------------------------------------------------------

/**
 * Verify current Telegram Bot status and connectivity
 */
export async function verifyTelegramBotStatus(): Promise<TelegramStatusResponse> {
  try {
    const res = await fetch('/api/notifications/telegram/status');
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    return {
      ...data,
      isBackendReady: true,
      success: data.success ?? (data.connected || data.configured),
    };
  } catch (err: any) {
    return {
      configured: false,
      connected: false,
      isBackendReady: false,
      success: false,
      mode: 'SANDBOX_SIMULATION',
      status: 'OFFLINE',
      message: err.message || 'Unable to connect to Telegram status endpoint',
    };
  }
}

/**
 * Configure Telegram Bot Token on server
 */
export async function configureTelegramBot(token: string): Promise<{
  success: boolean;
  connected?: boolean;
  mode?: string;
  bot?: {
    id: number;
    firstName: string;
    username: string;
  };
  error?: string;
  message?: string;
}> {
  try {
    const res = await fetch('/api/notifications/telegram/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botToken: token }),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ...data,
      success: Boolean(res.ok && data?.success),
      error: data?.error || (!res.ok ? `HTTP ${res.status}` : undefined),
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Failed to update Telegram Bot configuration',
    };
  }
}

/**
 * Send an alert or message to Telegram
 */
export async function sendTelegramMessage(
  settings: TelegramSettings,
  message: string,
  chatIdOverride?: string,
  parseMode: string = 'HTML'
): Promise<TelegramSendResult> {
  const targetChatId = (chatIdOverride || settings.chatId || '').trim();
  if (!targetChatId) {
    return {
      success: false,
      error: 'Telegram Chat ID is not configured.',
    };
  }

  try {
    const res = await fetch('/api/notifications/telegram/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        chatId: targetChatId,
        parse_mode: parseMode,
      }),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ...data,
      success: Boolean(res.ok && data?.success),
      error: data?.error || data?.message || (!res.ok ? `HTTP ${res.status}` : undefined),
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Network error sending Telegram notification',
    };
  }
}

/**
 * Simulate Telegram Bot commands for testing or console
 */
export async function simulateBotCommand(
  command: string,
  chatId: string = '-1002245918231'
): Promise<{ success: boolean; command: string; chatId: string; replyText: string; timestamp: string }> {
  try {
    const res = await fetch('/api/notifications/telegram/simulate-command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command, chatId }),
    });
    return await res.json();
  } catch (err: any) {
    return {
      success: false,
      command,
      chatId,
      replyText: `Error simulating command: ${err.message}`,
      timestamp: new Date().toISOString(),
    };
  }
}

// -------------------------------------------------------------
// TELEGRAM SERVICE OBJECT FOR MODALS & CLIENT ACTIONS
// -------------------------------------------------------------

const TELEGRAM_BINDING_STORAGE_KEY = 'parkease_telegram_binding';

export class TelegramService {
  private userId = 'usr-drv-01';

  async getStatus(): Promise<TelegramStatusResponse> {
    return verifyTelegramBotStatus();
  }

  async getBinding(): Promise<{ linked: boolean; binding: TelegramBinding | null }> {
    try {
      const res = await fetch(`/api/telegram/binding?userId=${this.userId}`);
      if (res.ok) return await res.json();
    } catch {}

    const saved = localStorage.getItem(TELEGRAM_BINDING_STORAGE_KEY);
    if (saved) {
      try {
        return { linked: true, binding: JSON.parse(saved) };
      } catch {}
    }
    return { linked: false, binding: null };
  }

  async generateLinkCode(): Promise<LinkCodeResponse> {
    try {
      const res = await fetch('/api/telegram/generate-link-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: this.userId, name: 'Smart Parking Driver', email: 'driver@smartparking.kh' }),
      });
      if (res.ok) return await res.json();
    } catch {}

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    return {
      success: true,
      code,
      deepLink: `https://t.me/ParkEaseKHbot?start=link_${code}`,
      expiresInSeconds: 600,
      botUsername: 'ParkEaseKHbot',
    };
  }

  async verifyCode(code: string, chatId: string, username?: string): Promise<{ success: boolean; message: string; binding?: any }> {
    try {
      const res = await fetch('/api/telegram/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, chatId, username }),
      });
      const data = await res.json();
      if (data.success && data.binding) {
        localStorage.setItem(TELEGRAM_BINDING_STORAGE_KEY, JSON.stringify(data.binding));
      }
      return data;
    } catch {
      return { success: false, message: 'Network error verifying linking code.' };
    }
  }

  async directBind(chatId: string, username?: string): Promise<{ success: boolean; message: string; binding?: TelegramBinding }> {
    try {
      const res = await fetch('/api/telegram/direct-bind', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: this.userId,
          chatId,
          username,
          name: 'Smart Parking Driver',
          email: 'driver@smartparking.kh',
        }),
      });
      const data = await res.json();
      if (data.success && data.binding) {
        localStorage.setItem(TELEGRAM_BINDING_STORAGE_KEY, JSON.stringify(data.binding));
      }
      return data;
    } catch {
      const localBinding: TelegramBinding = {
        userId: this.userId,
        role: 'driver',
        name: 'Smart Parking Driver',
        email: 'driver@smartparking.kh',
        chatId,
        username,
        preferredLang: 'bilingual',
        linkedAt: new Date().toISOString(),
      };
      localStorage.setItem(TELEGRAM_BINDING_STORAGE_KEY, JSON.stringify(localBinding));
      return { success: true, message: 'Saved Telegram chat locally.', binding: localBinding };
    }
  }

  async unlink(): Promise<{ success: boolean }> {
    localStorage.removeItem(TELEGRAM_BINDING_STORAGE_KEY);
    try {
      const res = await fetch(`/api/telegram/binding?userId=${this.userId}`, { method: 'DELETE' });
      return await res.json();
    } catch {
      return { success: true };
    }
  }

  async sendTestNotification(chatId?: string): Promise<{ success: boolean; simulated?: boolean; messageId?: number; error?: string }> {
    try {
      const res = await fetch('/api/telegram/send-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: this.userId, chatId }),
      });
      const data = await res.json().catch(() => ({}));
      return {
        ...data,
        success: Boolean(res.ok && data?.success),
        error: data?.error || data?.message || (!res.ok ? `HTTP ${res.status}` : undefined),
      };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  async simulateCommand(command: string, chatId?: string): Promise<{ replyText: string }> {
    const res = await simulateBotCommand(command, chatId || '-1002245918231');
    return { replyText: res.replyText };
  }
}

export const telegramService = new TelegramService();

// -------------------------------------------------------------
// HTML MESSAGE FORMATTERS
// -------------------------------------------------------------

export function formatBookingConfirmationMessage(data: {
  id: string;
  lotName: string;
  spaceNumber: string;
  level?: string;
  vehiclePlate: string;
  startTime: string;
  endTime: string;
  durationHours?: number;
  durationDays?: number;
  durationAdditionalHours?: number;
  durationType?: string;
  durationCount?: number;
  durationDisplayEn?: string;
  totalAmount: number;
  currency?: string;
}): string {
  const start = new Date(data.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const end = new Date(data.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = new Date(data.startTime).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    `🎟️ <b>PARKEASE BOOKING CONFIRMATION</b> 🇰🇭\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `<b>Booking Pass:</b> <code>${data.id}</code>\n` +
    `<b>Facility:</b> ${data.lotName}\n` +
    `<b>Bay / Spot:</b> <b>${data.spaceNumber}</b>${data.level ? ` (${data.level})` : ''}\n` +
    `<b>Vehicle Plate:</b> <code>${data.vehiclePlate}</code>\n` +
    `<b>Date:</b> ${dateStr}\n` +
    `<b>Reserved Time:</b> ${start} – ${end}\n` +
    `<b>Duration:</b> ${data.durationDisplayEn || `${data.durationHours || 2} Hours`}\n` +
    `<b>Total Paid:</b> $${data.totalAmount.toFixed(2)} ${data.currency || 'USD'} (1-Tap KHQR)\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `<i>ANPR camera barrier recognizes your license plate automatically upon arrival. You will receive an alert 15 minutes before expiry.</i>`
  );
}

export function formatUpcomingReminderMessage(data: {
  id: string;
  lotName: string;
  spaceNumber: string;
  startTime: string;
  minutesRemaining: number;
}): string {
  const start = new Date(data.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    `⏱️ <b>UPCOMING PARKING RESERVATION</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Your booking at <b>${data.lotName}</b> begins in <b>${data.minutesRemaining} minutes</b> (at ${start}).\n` +
    `• Bay: <b>${data.spaceNumber}</b>\n` +
    `• Pass: <code>${data.id}</code>\n\n` +
    `<i>Barrier will open automatically. Safe driving!</i>`
  );
}

export function formatExpiryWarningMessage(data: {
  id: string;
  lotName: string;
  spaceNumber: string;
  endTime: string;
  minutesRemaining: number;
}): string {
  const end = new Date(data.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    `⚠️ <b>PARKING EXPIRING SOON (${data.minutesRemaining}m LEFT)</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Your parking reservation at <b>${data.lotName}</b> (Bay <b>${data.spaceNumber}</b>) expires at <b>${end}</b>.\n\n` +
    `Please return to your vehicle or extend your booking in the ParkEase app to avoid overstay penalty fees.`
  );
}

export function formatExpiredMessage(data: {
  id: string;
  lotName: string;
  spaceNumber: string;
  endTime: string;
}): string {
  const end = new Date(data.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    `🚨 <b>PARKING PERIOD EXPIRED</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Your reservation at <b>${data.lotName}</b> (Bay <b>${data.spaceNumber}</b>) expired at ${end}.\n\n` +
    `A standard 15-minute grace period is active. Please proceed to the exit barrier or extend now.`
  );
}

export function formatCancellationMessage(data: {
  id: string;
  lotName: string;
  spaceNumber: string;
  cancellationReason?: string;
  refundAmount: number;
  cancellationFee?: number;
  currency?: string;
}): string {
  return (
    `❌ <b>RESERVATION CANCELLED</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Booking pass <code>${data.id}</code> at <b>${data.lotName}</b> has been cancelled.\n` +
    `• Refund: <b>$${data.refundAmount.toFixed(2)} ${data.currency || 'USD'}</b>\n` +
    (data.cancellationFee ? `• Policy Fee: $${data.cancellationFee.toFixed(2)}\n` : '') +
    (data.cancellationReason ? `• Reason: ${data.cancellationReason}\n` : '') +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `<i>The bay has been released for other drivers. Refunds reflect in 1-3 business days.</i>`
  );
}

export function formatExtensionMessage(data: {
  id: string;
  lotName: string;
  spaceNumber: string;
  newEndTime: string;
  addedHours?: number;
  addedDays?: number;
  addedAdditionalHours?: number;
  addedDurationDisplayEn?: string;
  additionalCost: number;
  currency?: string;
}): string {
  const newEnd = new Date(data.newEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    `🔄 <b>PARKING EXTENSION CONFIRMED</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Your parking at <b>${data.lotName}</b> (Bay <b>${data.spaceNumber}</b>) has been extended!\n` +
    `• New End Time: <b>${newEnd}</b>\n` +
    `• Added: <b>${data.addedDurationDisplayEn || `+${data.addedHours || 1} Hours`}</b>\n` +
    `• Charged: <b>$${data.additionalCost.toFixed(2)} ${data.currency || 'USD'}</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `<i>Barrier exit grace period has been updated in the gate system.</i>`
  );
}

export function formatSubscriptionActivationMessage(data: {
  planName: string;
  price: number;
  durationDays: number;
  expirationDate: string;
  transactionRef: string;
  paymentMethod: string;
}): string {
  const expiry = new Date(data.expirationDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  return (
    `🎉 <b>PARKEASE PASS ACTIVATED</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Plan: <b>${data.planName}</b>\n` +
    `Duration: <b>${data.durationDays} Days</b>\n` +
    `Valid Until: <b>${expiry}</b>\n` +
    `Amount Paid: <b>$${data.price.toFixed(2)} USD</b>\n` +
    `Payment: ${data.paymentMethod} (Ref: <code>${data.transactionRef}</code>)\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `<i>Enjoy priority access, discounted rates, and unlimited barrier entry.</i>`
  );
}

export function formatSubscriptionRenewalMessage(data: {
  planName: string;
  price: number;
  durationDays: number;
  newExpirationDate: string;
  transactionRef: string;
}): string {
  const newExpiry = new Date(data.newExpirationDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  return (
    `🔄 <b>PARKEASE PASS RENEWED</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Your <b>${data.planName}</b> has been extended by +${data.durationDays} days!\n` +
    `• New Expiry: <b>${newExpiry}</b>\n` +
    `• Charged: <b>$${data.price.toFixed(2)} USD</b> (Ref: <code>${data.transactionRef}</code>)\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `<i>Thank you for parking with ParkEase!</i>`
  );
}

export function formatSubscriptionCancellationMessage(data: {
  planName: string;
  effectiveDate: string;
}): string {
  const dateStr = new Date(data.effectiveDate).toLocaleDateString();
  return (
    `🛑 <b>PARKEASE PASS CANCELLED</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Your membership pass <b>${data.planName}</b> was cancelled on ${dateStr}.\n` +
    `No further auto-renewal charges will occur. Past records remain accessible.`
  );
}

export function formatSubscriptionExpiryWarningMessage(data: {
  planName: string;
  expirationDate: string;
  daysRemaining: number;
}): string {
  const expiry = new Date(data.expirationDate).toLocaleDateString();
  return (
    `⚠️ <b>PARKEASE PASS EXPIRING IN ${data.daysRemaining} DAYS</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Your membership pass <b>${data.planName}</b> expires on <b>${expiry}</b>.\n` +
    `Renew now to maintain discounted hourly rates and reserved bay access.`
  );
}

export function formatSubscriptionExpiredMessage(data: {
  planName: string;
  expirationDate: string;
}): string {
  const expiry = new Date(data.expirationDate).toLocaleDateString();
  return (
    `⌛ <b>PARKEASE PASS EXPIRED</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Your membership pass <b>${data.planName}</b> expired on ${expiry}.\n` +
    `Standard public parking rates now apply. Renew at any time in the Pass tab.`
  );
}

export function formatSubscriptionPaymentFailedMessage(data: {
  planName: string;
  reason?: string;
}): string {
  return (
    `❌ <b>MEMBERSHIP PAYMENT FAILED</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Renewal payment for <b>${data.planName}</b> could not be completed${data.reason ? `: ${data.reason}` : '.'}\n` +
    `Please update your payment method or retry via KHQR.`
  );
}

export function formatGenericCustomAlertMessage(title: string, message: string, type: string = 'system'): string {
  const icon = type === 'cancellation' ? '❌' : type === 'expiry_warning' ? '⚠️' : '🔔';
  return (
    `${icon} <b>${title.toUpperCase()}</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `${message}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `<i>Delivered via ParkEase Smart Parking Bot</i>`
  );
}
