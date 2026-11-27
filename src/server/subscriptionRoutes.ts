import express, { Request, Response } from 'express';
import {
  authenticateToken,
  requireRoles,
  recordAuditLog,
  AuthSession,
  operatorOwnsFacility,
} from './auth';
import {
  getSubscriptionByUserId,
  saveSubscription,
  getAllSubscriptions,
  saveSubscriptionPayment,
  getSubscriptionPaymentByRef,
  getSubscriptionPaymentsByUserId,
  getAllSubscriptionPayments,
  getSubscriptionConfig,
  updateSubscriptionConfig,
  getFacilitySubscriptionRule,
  saveFacilitySubscriptionRule,
  recordSubscriptionAuditLog,
  getSubscriptionAuditLogs,
  ServerSubscriptionRecord,
  ServerSubscriptionPaymentRecord,
  getTelegramBindingByUserId,
} from './dataStore';
import { sendTelegramApiMessage, notifySubscriptionPurchase } from './telegramBot';
import { escapeHtml } from './telegramTemplates';
import { SUBSCRIPTION_PLANS, COMPARISON_ROWS } from '../data/subscriptionPlans';
import { INITIAL_PARKING_LOTS } from '../data/seedData';

const router = express.Router();

// ==========================================
// 1. PUBLIC PLAN CATALOG & COMPARISON
// ==========================================
router.get('/plans', (req: Request, res: Response) => {
  const config = getSubscriptionConfig();
  // Merge live configured prices into the plan definitions
  const plansWithConfig = SUBSCRIPTION_PLANS.map((p) => {
    const override = config.plans[p.id as keyof typeof config.plans];
    if (override) {
      return {
        ...p,
        price: override.price,
        durationDays: override.durationDays,
        name: override.name,
      };
    }
    return p;
  });

  res.json({
    plans: plansWithConfig,
    comparison: COMPARISON_ROWS,
    comparisonMatrix: COMPARISON_ROWS,
    benefitsEnabled: config.benefitsEnabled,
  });
});

// ==========================================
// 2. DRIVER CURRENT SUBSCRIPTION STATUS
// ==========================================
router.get('/my', authenticateToken, (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const sub = getSubscriptionByUserId(session.userId);
  const config = getSubscriptionConfig();

  const now = new Date();
  const isExpired = sub ? (sub.status === 'expired' || (sub.expirationDate && new Date(sub.expirationDate).getTime() < now.getTime())) : false;

  if (sub && isExpired && sub.status !== 'expired') {
    sub.status = 'expired';
    sub.updatedAt = now.toISOString();
    saveSubscription(sub);
  }

  const isSubscriber = Boolean(sub && sub.status === 'active' && !isExpired);
  const planType = isSubscriber ? sub!.planType : 'free';
  const planConfig = config.plans[planType as keyof typeof config.plans] || config.plans.free;
  const remainingDays = isSubscriber && sub?.expirationDate
    ? Math.max(0, Math.ceil((new Date(sub.expirationDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  res.json({
    id: sub?.id,
    planType,
    planName: isSubscriber ? sub!.planName : 'Free Driver',
    status: sub ? (isSubscriber ? 'active' : 'expired') : 'active',
    isSubscriber,
    price: isSubscriber ? sub!.price : 0,
    currency: sub?.currency || 'USD',
    durationDays: isSubscriber ? sub!.durationDays : 0,
    startDate: sub?.startDate || null,
    expirationDate: sub?.expirationDate || null,
    remainingDays,
    autoRenew: isSubscriber ? Boolean(sub?.autoRenew) : false,
    paymentMethod: sub?.paymentMethod,
    paymentReference: sub?.paymentReference,
    features: isSubscriber ? sub!.features : ((planConfig as any)?.features || []),
    subscription: sub ? {
      ...sub,
      status: isSubscriber ? 'active' : 'expired',
    } : {
      planType: 'free',
      planName: 'Free Driver',
      status: 'active',
      isSubscriber: false,
    },
    unlockedPerks: {
      priorityBooking: isSubscriber && config.benefitsEnabled.priorityBooking,
      discountsEnabled: isSubscriber && config.benefitsEnabled.parkingDiscounts,
      favoriteLocationsLimit: isSubscriber ? ((planConfig as any)?.favoriteLimit || 999) : 1,
      smartReminders: isSubscriber && config.benefitsEnabled.smartReminders,
      customReminders: isSubscriber && config.benefitsEnabled.customReminders,
      parkingAssistant: isSubscriber && config.benefitsEnabled.parkingAssistant,
      spendingAnalytics: isSubscriber && config.benefitsEnabled.spendingAnalytics,
      repeatBooking: isSubscriber && config.benefitsEnabled.repeatBooking,
      exclusiveOffers: isSubscriber && config.benefitsEnabled.exclusiveOffers,
    },
    benefits: {
      priorityBooking: isSubscriber && config.benefitsEnabled.priorityBooking,
      parkingDiscounts: isSubscriber && config.benefitsEnabled.parkingDiscounts,
      discountPercent: isSubscriber ? ((planConfig as any)?.discountPercent || 8) : 0,
      favoriteLocationsLimit: isSubscriber ? ((planConfig as any)?.favoriteLimit || 999) : 1,
      smartReminders: isSubscriber && config.benefitsEnabled.smartReminders,
      customReminders: isSubscriber && config.benefitsEnabled.customReminders,
      parkingAssistant: isSubscriber && config.benefitsEnabled.parkingAssistant,
      spendingAnalytics: isSubscriber && config.benefitsEnabled.spendingAnalytics,
      repeatBooking: isSubscriber && config.benefitsEnabled.repeatBooking,
      exclusiveOffers: isSubscriber && config.benefitsEnabled.exclusiveOffers,
    },
  });
});

// ==========================================
// 3. INITIATE SUBSCRIPTION CHECKOUT
// ==========================================
router.post('/checkout', authenticateToken, requireRoles('driver'), (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const rawPlan = req.body.planId || req.body.planType;
  const paymentMethod = req.body.paymentMethod || 'bakong_khqr';
  const autoRenew = req.body.autoRenew;

  if (!rawPlan || !['weekly', 'monthly', 'yearly'].includes(rawPlan)) {
    res.status(400).json({ error: 'Valid planId/planType (weekly, monthly, yearly) is required.' });
    return;
  }

  const planType = rawPlan;
  const validMethods = ['bakong_khqr', 'aba_pay', 'credit_card', 'wallet'];
  if (!validMethods.includes(paymentMethod)) {
    res.status(400).json({ error: `Valid paymentMethod (${validMethods.join(', ')}) is required.` });
    return;
  }

  const config = getSubscriptionConfig();
  const selectedPlan = config.plans[planType as keyof typeof config.plans];
  if (!selectedPlan) {
    res.status(404).json({ error: 'Subscription plan not found.' });
    return;
  }

  const txRef = `${paymentMethod === 'bakong_khqr' ? 'KHQR' : paymentMethod === 'aba_pay' ? 'ABA' : paymentMethod === 'wallet' ? 'WAL' : 'CRD'}-SP-${Date.now().toString().slice(-8)}`;
  const orderId = `sub-ord-${Date.now()}`;

  // Generate realistic Bakong KHQR EMV payload simulation if KHQR requested
  const khqrString = `00020101021229380016bakong@nbc.org.kh0114SP-${txRef}5204599953038405404${selectedPlan.price.toFixed(2)}5802KH5918SMART PARKING KH6010PHNOM PENH6304`;

  // Create pending payment record
  const pendingPayment: ServerSubscriptionPaymentRecord = {
    id: `pay-${Date.now()}`,
    subscriptionId: orderId,
    userId: session.userId,
    userEmail: session.email,
    userName: session.name,
    planType,
    amount: selectedPlan.price,
    currency: 'USD',
    paymentMethod,
    paymentReference: txRef,
    transactionReference: txRef,
    paymentStatus: 'pending',
    qrString: khqrString,
    createdAt: new Date().toISOString(),
  };
  saveSubscriptionPayment(pendingPayment);

  recordSubscriptionAuditLog({
    actorId: session.userId,
    actorRole: session.role,
    action: 'SUBSCRIPTION_CHECKOUT_INITIATED',
    targetUserId: session.userId,
    details: { planType, price: selectedPlan.price, paymentMethod, txRef, orderId },
  });

  const orderPayload = {
    orderId,
    planId: planType,
    planType,
    planName: selectedPlan.name,
    price: selectedPlan.price,
    amount: selectedPlan.price,
    currency: 'USD',
    durationDays: selectedPlan.durationDays,
    paymentMethod,
    paymentReference: txRef,
    transactionReference: txRef,
    qrString: khqrString,
    autoRenew: !!autoRenew,
    status: 'pending_verification',
    instructions:
      paymentMethod === 'bakong_khqr'
        ? 'Scan this KHQR with any Cambodian Mobile Banking App (Bakong, ABA, Acleda, Wing, Canadia).'
        : paymentMethod === 'aba_pay'
        ? 'Tap to confirm payment via ABA Mobile.'
        : 'Payment ready for authorization.',
  };

  res.json({
    ...orderPayload,
    order: orderPayload,
  });
});

// ==========================================
// 4. VERIFY PAYMENT & ACTIVATE SUBSCRIPTION
// ==========================================
router.post('/verify-payment', authenticateToken, requireRoles('driver'), async (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const { paymentReference, orderId, transactionRef, autoRenew } = req.body;

  let paymentRecord: ServerSubscriptionPaymentRecord | undefined;
  if (paymentReference) {
    paymentRecord = getSubscriptionPaymentByRef(paymentReference);
  }
  if (!paymentRecord && orderId) {
    paymentRecord = getAllSubscriptionPayments().find(
      (p) => p.subscriptionId === orderId || p.id === orderId
    );
  }
  if (!paymentRecord && transactionRef) {
    paymentRecord = getAllSubscriptionPayments().find(
      (p) => p.transactionReference === transactionRef || p.paymentReference === transactionRef
    );
  }

  if (!paymentRecord) {
    res.status(404).json({ error: 'Payment record not found for this reference or orderId.' });
    return;
  }

  if (transactionRef) {
    paymentRecord.transactionReference = transactionRef;
  }

  // Idempotency: Prevent duplicate activation
  if (paymentRecord.paymentStatus === 'successful') {
    const existingSub = getSubscriptionByUserId(session.userId);
    res.json({
      success: true,
      message: 'Subscription already activated.',
      subscription: existingSub,
      payment: paymentRecord,
    });
    return;
  }

  // Mark payment verified
  const now = new Date();
  paymentRecord.paymentStatus = 'successful';
  paymentRecord.verifiedAt = now.toISOString();
  saveSubscriptionPayment(paymentRecord);

  // Retrieve plan duration
  const config = getSubscriptionConfig();
  const planInfo = config.plans[paymentRecord.planType as keyof typeof config.plans];
  const durationDays = planInfo ? planInfo.durationDays : 30;
  const expiryDate = new Date(now.getTime() + durationDays * 86400000);

  const subId = `sub-${session.userId.slice(-6)}-${Date.now().toString().slice(-4)}`;
  const activatedSub: ServerSubscriptionRecord = {
    id: subId,
    userId: session.userId,
    userEmail: session.email,
    userName: session.name,
    planType: paymentRecord.planType,
    planName: planInfo?.name || `${paymentRecord.planType.toUpperCase()} Premium`,
    price: paymentRecord.amount,
    currency: 'USD',
    durationDays,
    startDate: now.toISOString(),
    expirationDate: expiryDate.toISOString(),
    status: 'active',
    paymentStatus: 'paid',
    autoRenew: autoRenew ?? true,
    paymentMethod: paymentRecord.paymentMethod,
    paymentReference: paymentRecord.paymentReference,
    features: [
      'All Free Driver features included.',
      '15-minute Early Access Priority Booking at participating facilities.',
      `${(planInfo as any)?.discountPercent || 8}% Exclusive Parking Discount on eligible participating garages.`,
      `Save up to ${(planInfo as any)?.favoriteLimit || 999} favorite parking locations.`,
      'Faster access to recently used parking locations.',
      'One-tap repeat previous booking (subject to availability).',
      'Configurable reminders (30m, 15m, 10m before expiry).',
      'Supported Telegram notifications after linking account.',
      'Premium Parking Assistant recommendations.',
      'Access to exclusive operator partner promotions.',
    ],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  saveSubscription(activatedSub);

  recordSubscriptionAuditLog({
    actorId: session.userId,
    actorRole: session.role,
    action: 'SUBSCRIPTION_ACTIVATED',
    targetUserId: session.userId,
    details: {
      subscriptionId: subId,
      planType: activatedSub.planType,
      amount: activatedSub.price,
      expirationDate: activatedSub.expirationDate,
      paymentReference,
    },
  });

  // Dispatch live Telegram bot notification if user has linked Telegram (HTML bilingual template)
  const telegramBinding = getTelegramBindingByUserId(session.userId);
  const targetChat = telegramBinding?.chatId || (req.body.telegramChatId ? String(req.body.telegramChatId).trim() : '');
  let telegramDispatched = false;
  if (targetChat) {
    telegramDispatched = await notifySubscriptionPurchase(
      {
        userId: session.userId,
        driverName: session.name,
        planName: activatedSub.planName,
        planType: activatedSub.planType,
        amountUsd: activatedSub.price,
        durationDays: activatedSub.durationDays,
        startDate: activatedSub.startDate,
        expirationDate: activatedSub.expirationDate,
        paymentMethod: activatedSub.paymentMethod || paymentRecord.paymentMethod || 'bakong_khqr',
        paymentReference: activatedSub.paymentReference || paymentRecord.paymentReference || paymentRecord.transactionReference || subId,
        autoRenew: activatedSub.autoRenew,
      },
      targetChat,
      telegramBinding?.preferredLang || 'bilingual'
    );
  }

  res.json({
    success: true,
    message: `${activatedSub.planName} successfully activated!`,
    subscription: activatedSub,
    payment: paymentRecord,
    telegramDispatched,
  });
});

// ==========================================
// 5. TOGGLE AUTO-RENEWAL
// ==========================================
router.post('/toggle-renewal', authenticateToken, requireRoles('driver'), (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const { enabled } = req.body;

  const sub = getSubscriptionByUserId(session.userId);
  if (!sub || sub.status !== 'active') {
    res.status(404).json({ error: 'No active subscription found to modify renewal.' });
    return;
  }

  sub.autoRenew = !!enabled;
  sub.updatedAt = new Date().toISOString();
  saveSubscription(sub);

  recordSubscriptionAuditLog({
    actorId: session.userId,
    actorRole: session.role,
    action: 'SUBSCRIPTION_RENEWAL_TOGGLED',
    targetUserId: session.userId,
    details: { autoRenew: sub.autoRenew },
  });

  res.json({
    success: true,
    autoRenew: sub.autoRenew,
    message: sub.autoRenew
      ? 'Automatic renewal enabled for your next billing cycle.'
      : 'Automatic renewal disabled. Your current subscription remains active until ' + new Date(sub.expirationDate).toLocaleDateString() + '.',
  });
});

// ==========================================
// 6. CANCEL SUBSCRIPTION (PRESERVES PERIOD & DATA)
// ==========================================
router.post('/cancel', authenticateToken, requireRoles('driver'), async (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const { reason } = req.body;

  const sub = getSubscriptionByUserId(session.userId);
  if (!sub || (sub.status !== 'active' && sub.status !== 'pending')) {
    res.status(404).json({ error: 'No active subscription found to cancel.' });
    return;
  }

  sub.status = 'cancelled';
  sub.autoRenew = false;
  sub.cancelledAt = new Date().toISOString();
  sub.cancellationReason = reason || 'User requested cancellation';
  sub.updatedAt = new Date().toISOString();
  saveSubscription(sub);

  recordSubscriptionAuditLog({
    actorId: session.userId,
    actorRole: session.role,
    action: 'SUBSCRIPTION_CANCELLED',
    targetUserId: session.userId,
    details: { reason: sub.cancellationReason, cancelledAt: sub.cancelledAt },
  });

  const telegramBinding = getTelegramBindingByUserId(session.userId);
  let telegramDispatched = false;
  if (telegramBinding?.chatId) {
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const cancelMsg =
      `🛑 <b>PARKEASE PASS CANCELLED</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `Your membership pass <b>${escapeHtml(sub.planName)}</b> was cancelled on ${escapeHtml(dateStr)}.\n` +
      `No further auto-renewal charges will occur. Past records remain accessible.`;
    const tgRes = await sendTelegramApiMessage(telegramBinding.chatId, cancelMsg, 'SUBSCRIPTION_CANCELLATION', {
      userId: session.userId,
    });
    telegramDispatched = tgRes.success;
  }

  res.json({
    success: true,
    message: 'Subscription cancelled. All your past parking history and bookings remain completely preserved.',
    subscription: sub,
    telegramDispatched,
  });
});

// ==========================================
// 7. DRIVER PAYMENT & SUBSCRIPTION HISTORY
// ==========================================
router.get('/history', authenticateToken, requireRoles('driver'), (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const payments = getSubscriptionPaymentsByUserId(session.userId);
  const currentSub = getSubscriptionByUserId(session.userId);

  res.json({
    currentSubscription: currentSub || null,
    payments,
    totalSpentUsd: payments
      .filter((p) => p.paymentStatus === 'successful')
      .reduce((sum, p) => sum + p.amount, 0),
  });
});

// ==========================================
// 8. SERVER-SIDE DISCOUNT CALCULATION
// ==========================================
router.post('/calculate-discount', authenticateToken, (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const { lotId, subtotal, durationType } = req.body;

  if (!lotId || typeof subtotal !== 'number' || subtotal < 0) {
    res.status(400).json({ error: 'lotId and positive subtotal are required.' });
    return;
  }

  const sub = getSubscriptionByUserId(session.userId);
  const isSubscriber = sub && sub.status === 'active';

  if (!isSubscriber) {
    res.json({
      isEligible: false,
      reason: 'Standard Driver rate. Upgrade to Premium to save 5-10% on parking.',
      originalPrice: subtotal,
      discountPercent: 0,
      discountAmount: 0,
      finalPrice: subtotal,
    });
    return;
  }

  // Check facility rule
  const config = getSubscriptionConfig();
  const facilityRule = getFacilitySubscriptionRule(lotId);
  const lot = INITIAL_PARKING_LOTS.find((l) => l.id === lotId);

  const discountEnabled = facilityRule?.discountEnabled ?? (lot as any)?.premiumDiscountEligible ?? false;
  if (!discountEnabled) {
    res.json({
      isEligible: false,
      reason: 'This facility does not participate in operator subscription discounts.',
      originalPrice: subtotal,
      discountPercent: 0,
      discountAmount: 0,
      finalPrice: subtotal,
    });
    return;
  }

  // Determine discount percent based on plan and facility
  const planConfig = config.plans[sub.planType as keyof typeof config.plans];
  const planDiscount = (planConfig as any)?.discountPercent || 8;
  const facilityDiscount = facilityRule?.discountPercent ?? (lot as any)?.premiumDiscountPercent ?? planDiscount;
  const effectiveDiscountPercent = Math.min(10, Math.max(5, facilityDiscount));

  let discountAmount = Math.round(subtotal * (effectiveDiscountPercent / 100) * 100) / 100;
  if (facilityRule?.maxDiscountUsd && discountAmount > facilityRule.maxDiscountUsd) {
    discountAmount = facilityRule.maxDiscountUsd;
  }

  const finalPrice = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  res.json({
    isEligible: true,
    planType: sub.planType,
    planName: sub.planName,
    facilityName: facilityRule?.lotName || lot?.name || 'Participating Parking Facility',
    originalPrice: subtotal,
    discountPercent: effectiveDiscountPercent,
    discountAmount,
    finalPrice,
    savingsText: `Saved $${discountAmount.toFixed(2)} with ${sub.planName}`,
  });
});

// ==========================================
// 9. CHECK PRIORITY BOOKING EARLY ACCESS
// ==========================================
router.post('/check-priority-access', authenticateToken, (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const { lotId, scheduledStartTime } = req.body;

  if (!lotId) {
    res.status(400).json({ error: 'lotId is required.' });
    return;
  }

  const sub = getSubscriptionByUserId(session.userId);
  const isSubscriber = sub && sub.status === 'active';

  const facilityRule = getFacilitySubscriptionRule(lotId);
  const lot = INITIAL_PARKING_LOTS.find((l) => l.id === lotId);
  const earlyAccessSupported = facilityRule?.supportsEarlyAccess ?? (lot as any)?.supportsEarlyAccess ?? false;
  const earlyAccessMinutes = facilityRule?.earlyAccessMinutes ?? (lot as any)?.earlyAccessMinutes ?? 15;

  if (!earlyAccessSupported) {
    res.json({
      supportsEarlyAccess: false,
      hasPriorityAccess: false,
      message: 'This facility does not offer early access priority windows.',
    });
    return;
  }

  if (!isSubscriber) {
    res.json({
      supportsEarlyAccess: true,
      hasPriorityAccess: false,
      earlyAccessMinutes,
      message: `Priority Early Access is available 15 minutes before general booking for Premium subscribers.`,
      requiresUpgrade: true,
    });
    return;
  }

  // Active subscriber with priority access
  res.json({
    supportsEarlyAccess: true,
    hasPriorityAccess: true,
    earlyAccessMinutes,
    planName: sub.planName,
    message: `Exclusive ${earlyAccessMinutes}-minute Early Access unlocked with ${sub.planName}.`,
  });
});

// ==========================================
// 10. ADMIN & DEVELOPER SUBSCRIPTION OVERVIEW
// ==========================================
router.get('/admin/overview', authenticateToken, requireRoles('admin', 'developer'), (req: Request, res: Response) => {
  const allSubs = getAllSubscriptions();
  const allPayments = getAllSubscriptionPayments();
  const config = getSubscriptionConfig();
  const auditLogs = getSubscriptionAuditLogs();

  const totalRevenue = allPayments
    .filter((p) => p.paymentStatus === 'successful')
    .reduce((sum, p) => sum + p.amount, 0);

  const activeCount = allSubs.filter((s) => s.status === 'active').length;
  const expiredCount = allSubs.filter((s) => s.status === 'expired').length;
  const cancelledCount = allSubs.filter((s) => s.status === 'cancelled').length;

  res.json({
    metrics: {
      totalSubscriptions: allSubs.length,
      activeSubscriptions: activeCount,
      expiredSubscriptions: expiredCount,
      cancelledSubscriptions: cancelledCount,
      totalRevenueUsd: totalRevenue,
      averageRevenuePerSubscriber: activeCount > 0 ? (totalRevenue / (activeCount + expiredCount)).toFixed(2) : '0.00',
    },
    subscriptions: allSubs,
    payments: allPayments,
    config,
    auditLogs: auditLogs.slice(0, 50),
  });
});

// ==========================================
// 11. ADMIN & DEVELOPER UPDATE CONFIGURATION
// ==========================================
router.post('/admin/config', authenticateToken, requireRoles('admin', 'developer'), (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const { plans, benefitsEnabled } = req.body;

  const updated = updateSubscriptionConfig({ plans, benefitsEnabled });

  recordSubscriptionAuditLog({
    actorId: session.userId,
    actorRole: session.role,
    action: 'ADMIN_SUBSCRIPTION_CONFIG_UPDATED',
    details: { plans, benefitsEnabled },
  });

  res.json({
    success: true,
    message: 'Subscription pricing and benefit configurations updated successfully.',
    config: updated,
  });
});

// ==========================================
// 12. OPERATOR FACILITY DISCOUNT CONTROLS
// ==========================================
router.get('/operator/rules', authenticateToken, requireRoles('operator', 'admin', 'developer'), (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const config = getSubscriptionConfig();
  const allRules = Object.values(config.facilityRules);

  // If operator, strictly filter by operatorId
  let scopedRules = allRules;
  if (session.role === 'operator') {
    const operatorId = session.operatorId || 'op-aeon';
    scopedRules = allRules.filter((r) => r.operatorId === operatorId);
  }

  res.json({
    rules: scopedRules,
    totalCount: scopedRules.length,
  });
});

router.post('/operator/rules/update', authenticateToken, requireRoles('operator', 'admin', 'developer'), (req: Request, res: Response) => {
  const session = (req as any).userSession as AuthSession;
  const { lotId, discountEnabled, discountPercent, supportsEarlyAccess, earlyAccessMinutes, maxDiscountUsd } = req.body;

  if (!lotId) {
    res.status(400).json({ error: 'lotId is required.' });
    return;
  }

  // Operator Tenancy Security: Validate operator ownership of the facility
  if (session.role === 'operator') {
    if (!operatorOwnsFacility(session.operatorId, lotId)) {
      recordAuditLog(req, 'CROSS_OPERATOR_DISCOUNT_TAMPER_ATTEMPT', '/api/subscriptions/operator/rules/update', 'DENIED', {
        sessionOperatorId: session.operatorId,
        targetLotId: lotId,
      });
      res.status(403).json({ error: 'Forbidden: You do not have permission to manage discounts for this facility.' });
      return;
    }
  }

  const existing = getFacilitySubscriptionRule(lotId);
  const lot = INITIAL_PARKING_LOTS.find((l) => l.id === lotId);

  const cleanPercent = typeof discountPercent === 'number' ? Math.min(10, Math.max(5, discountPercent)) : 8;

  const updatedRule = saveFacilitySubscriptionRule({
    lotId,
    lotName: existing?.lotName || lot?.name || 'Parking Facility',
    operatorId: existing?.operatorId || (lot as any)?.operatorId || session.operatorId || 'op-aeon',
    supportsEarlyAccess: supportsEarlyAccess ?? existing?.supportsEarlyAccess ?? true,
    earlyAccessMinutes: earlyAccessMinutes ?? existing?.earlyAccessMinutes ?? 15,
    discountEnabled: discountEnabled ?? existing?.discountEnabled ?? true,
    discountPercent: cleanPercent,
    maxDiscountUsd: maxDiscountUsd ?? existing?.maxDiscountUsd ?? 10.0,
    updatedAt: new Date().toISOString(),
    updatedBy: session.name,
  });

  recordSubscriptionAuditLog({
    actorId: session.userId,
    actorRole: session.role,
    action: 'OPERATOR_FACILITY_RULE_UPDATED',
    details: { lotId, discountPercent: cleanPercent, discountEnabled, supportsEarlyAccess },
  });

  res.json({
    success: true,
    message: `Subscription discount & priority settings updated for ${updatedRule.lotName}.`,
    rule: updatedRule,
  });
});

export default router;
