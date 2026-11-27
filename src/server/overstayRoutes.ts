/**
 * Smart Parking Cambodia - Overstay Detection & Alert API Endpoints
 * Role-Based Access Control, Audit Trails, Manager Action Handlers & Vehicle Persistence.
 */

import express, { Request, Response } from 'express';
import {
  authenticateToken,
  requireRoles,
  recordAuditLog,
  operatorOwnsFacility,
  OPERATOR_FACILITIES_MAP,
  AuthSession,
  sessions,
} from './auth';
import {
  parkingSessions,
  overstayAlerts,
  parkingPolicies,
  persistentVehicles,
  telegramLinkCodes,
  notificationDeliveryLog,
  normalizePlate,
  calculateOverstayFee,
  dispatchTelegramNotification,
  recordOutstandingChargeForVehicle,
  getOrCreateVehicleRecord,
  advanceAuthoritativeTime,
  resetAuthoritativeTime,
  evaluateOverstayCycle,
  getSimulationStatus,
  triggerEdgeCaseScenario,
  getAuthoritativeTime,
} from './overstayEngine';
import {
  ParkingSessionStatus,
  AlertPriority,
  PresenceStatus,
  OverstayAlert,
  ServerParkingSession,
} from './overstayTypes';
import {
  generateOneTimeLinkingCode,
  verifyAndApplyLinkingCode,
  notifyBookingExtension,
  getVerifiedBotDetails,
  sendTelegramApiMessage,
} from './telegramBot';
import { escapeHtml } from './telegramTemplates';
import {
  getTelegramBindingByUserId,
  getTelegramBindingByUser,
  getTelegramBindingByChatId,
  saveTelegramBinding,
  removeTelegramBinding,
  saveOperatorChatConfig,
  getOperatorChatConfig,
} from './dataStore';

const router = express.Router();

// ==========================================
// 1. OVERSTAY ALERTS (MANAGERS & ADMINS)
// ==========================================

// Get All Overstay Alerts (Scoped by Role)
router.get(
  '/alerts',
  authenticateToken,
  requireRoles('developer', 'admin', 'operator', 'driver'),
  (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    const { status, priority, lotId, search, resolved } = req.query;

    let alerts = Array.from(overstayAlerts.values());

    // Role-based scoping: Operators can only see alerts for their facilities
    if (session.role === 'operator') {
      const allowedLots = OPERATOR_FACILITIES_MAP[session.operatorId || ''] || [];
      alerts = alerts.filter(
        (a) => a.operatorId === session.operatorId || allowedLots.includes(a.lotId)
      );
    } else if (session.role === 'driver') {
      // Drivers can only see alerts relating to their account or vehicles
      alerts = alerts.filter(
        (a) => a.driverId === session.userId || a.driverEmail === session.email
      );
    }

    // Filters
    if (status && status !== 'all') {
      alerts = alerts.filter((a) => a.currentStatus === status);
    }
    if (priority && priority !== 'all') {
      alerts = alerts.filter((a) => a.priority === priority);
    }
    if (lotId && lotId !== 'all') {
      alerts = alerts.filter((a) => a.lotId === lotId);
    }
    if (resolved !== undefined) {
      const isResolved = resolved === 'true';
      alerts = alerts.filter((a) => a.resolved === isResolved);
    }
    if (search && typeof search === 'string') {
      const q = search.toLowerCase().trim();
      alerts = alerts.filter(
        (a) =>
          a.vehiclePlate.toLowerCase().includes(q) ||
          a.bookingId.toLowerCase().includes(q) ||
          a.driverName.toLowerCase().includes(q) ||
          a.spaceNumber.toLowerCase().includes(q)
      );
    }

    // Sort: Critical first, then High, Medium, Warning, newest first
    const priorityWeight: Record<AlertPriority, number> = {
      critical: 4,
      high: 3,
      medium: 2,
      warning: 1,
    };
    alerts.sort((a, b) => {
      if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
      const pDiff = (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
      if (pDiff !== 0) return pDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const unresolvedCount = alerts.filter((a) => !a.resolved).length;
    const criticalCount = alerts.filter((a) => !a.resolved && a.priority === 'critical').length;
    const highCount = alerts.filter((a) => !a.resolved && a.priority === 'high').length;
    const mediumCount = alerts.filter((a) => !a.resolved && a.priority === 'medium').length;

    res.json({
      alerts,
      totalCount: alerts.length,
      unresolvedCount,
      summary: {
        critical: criticalCount,
        high: highCount,
        medium: mediumCount,
        unresolved: unresolvedCount,
      },
    });
  }
);

// Get Alerts Summary (Quick Badges)
router.get(
  '/alerts/summary',
  authenticateToken,
  (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    let alerts = Array.from(overstayAlerts.values());

    if (session.role === 'operator') {
      const allowedLots = OPERATOR_FACILITIES_MAP[session.operatorId || ''] || [];
      alerts = alerts.filter(
        (a) => a.operatorId === session.operatorId || allowedLots.includes(a.lotId)
      );
    } else if (session.role === 'driver') {
      alerts = alerts.filter((a) => a.driverId === session.userId);
    }

    const unresolved = alerts.filter((a) => !a.resolved);
    res.json({
      totalUnresolved: unresolved.length,
      criticalCount: unresolved.filter((a) => a.priority === 'critical').length,
      highCount: unresolved.filter((a) => a.priority === 'high').length,
      mediumCount: unresolved.filter((a) => a.priority === 'medium').length,
      warningCount: unresolved.filter((a) => a.priority === 'warning').length,
    });
  }
);

// Execute Parking Manager Actions on an Alert
router.post(
  '/alerts/:id/action',
  authenticateToken,
  requireRoles('developer', 'admin', 'operator'),
  async (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    const alertId = req.params.id;
    const { action, reason, notes, newAmount, additionalHours } = req.body;

    const alert = overstayAlerts.get(alertId);
    if (!alert) {
      res.status(404).json({ error: `Alert '${alertId}' not found.` });
      return;
    }

    // Operator Facility Check
    if (session.role === 'operator' && !operatorOwnsFacility(session.operatorId, alert.lotId)) {
      recordAuditLog(req, 'CROSS_OPERATOR_ALERT_ACTION_DENIED', req.path, 'DENIED', {
        operatorId: session.operatorId,
        alertId,
        lotId: alert.lotId,
      });
      res.status(403).json({ error: 'Permission denied: Alert does not belong to your assigned facilities.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const actorLabel = `${session.name} (${session.role.toUpperCase()})`;
    const targetSession = parkingSessions.get(alert.sessionId);

    switch (action) {
      // 1. Confirm Vehicle Still Present
      case 'confirm_present': {
        alert.presenceStatus = 'confirmed_present';
        alert.currentStatus = 'OVERSTAY';
        alert.priority = alert.overstayMinutes >= 25 ? 'critical' : 'high';
        alert.actionRequired = 'Vehicle verified present. Contact driver or issue charge ticket.';
        if (alert.overstayFee === 0) {
          const fee = calculateOverstayFee(alert.lotId, alert.overstayMinutes);
          alert.overstayFee = fee.totalFee;
          alert.feeStatus = 'charged';
        }
        if (targetSession) {
          targetSession.presenceStatus = 'confirmed_present';
          targetSession.status = 'OVERSTAY';
        }
        alert.history.unshift({
          timestamp: nowIso,
          action: 'PRESENCE_CONFIRMED',
          actor: actorLabel,
          details: notes || 'Attendant physically verified vehicle in bay.',
        });
        recordAuditLog(req, 'OVERSTAY_CONFIRM_PRESENT', req.path, 'SUCCESS', { alertId, plate: alert.vehiclePlate, notes });
        break;
      }

      // 2. Record Vehicle Exit
      case 'record_exit': {
        alert.presenceStatus = 'exited';
        alert.currentStatus = 'COMPLETED';
        alert.resolved = true;
        alert.resolvedAt = nowIso;
        alert.resolvedBy = session.email;
        alert.resolutionType = 'VEHICLE_EXITED';
        alert.resolutionNotes = notes || 'Vehicle departure confirmed by gate attendant.';
        if (targetSession) {
          targetSession.presenceStatus = 'exited';
          targetSession.status = 'COMPLETED';
          targetSession.actualExitTime = nowIso;
        }
        alert.history.unshift({
          timestamp: nowIso,
          action: 'EXIT_RECORDED',
          actor: actorLabel,
          details: notes || 'Vehicle departed parking facility.',
        });
        recordAuditLog(req, 'OVERSTAY_RECORD_EXIT', req.path, 'SUCCESS', { alertId, plate: alert.vehiclePlate, notes });
        break;
      }

      // 3. Notify Driver (In-App + Telegram)
      case 'notify_driver': {
        const customMsg = notes || `Please be advised your vehicle ${alert.vehiclePlate} has exceeded paid parking time at ${alert.lotName}.`;
        if (alert.telegramChatId) {
          await dispatchTelegramNotification(
            alert.telegramChatId,
            `📢 <b>PARKING MANAGER MESSAGE</b>\n` +
            `Vehicle: <code>${escapeHtml(alert.vehiclePlate)}</code>\n` +
            `Facility: ${escapeHtml(alert.lotName)} (Bay ${escapeHtml(alert.spaceNumber)})\n\n` +
            `<i>${escapeHtml(customMsg)}</i>`
          );
        }
        alert.history.unshift({
          timestamp: nowIso,
          action: 'DRIVER_NOTIFIED',
          actor: actorLabel,
          details: `Direct notification dispatched: "${customMsg}"`,
        });
        recordAuditLog(req, 'OVERSTAY_NOTIFY_DRIVER', req.path, 'SUCCESS', { alertId, plate: alert.vehiclePlate, customMsg });
        break;
      }

      // 4. Waive or Adjust Overstay Charge
      case 'waive_adjust_charge': {
        if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
          res.status(400).json({ error: 'A mandatory documented reason (minimum 5 chars) is required to waive or adjust fees.' });
          return;
        }
        const adjustedAmount = typeof newAmount === 'number' ? Math.max(0, newAmount) : 0;
        const oldFee = alert.overstayFee;
        alert.overstayFee = adjustedAmount;
        alert.feeStatus = adjustedAmount === 0 ? 'waived' : 'adjusted';
        alert.waiverReason = reason;

        if (targetSession) {
          targetSession.overstayCharge = adjustedAmount;
        }

        // Update persistent vehicle record
        const vehicle = persistentVehicles.get(normalizePlate(alert.vehiclePlate));
        if (vehicle) {
          const chg = vehicle.outstandingCharges.find((c) => c.sessionId === alert.sessionId);
          if (chg) {
            chg.totalAmountUsd = adjustedAmount;
            chg.status = adjustedAmount === 0 ? 'waived' : 'paid';
            chg.waiverReason = reason;
            chg.waivedBy = session.email;
          }
          // Recalculate
          vehicle.totalOutstandingUsd = vehicle.outstandingCharges
            .filter((c) => c.status === 'pending')
            .reduce((s, c) => s + c.totalAmountUsd, 0);
          vehicle.hasOutstandingCharges = vehicle.totalOutstandingUsd > 0;
          vehicle.bookingRestricted = vehicle.hasOutstandingCharges;
        }

        alert.history.unshift({
          timestamp: nowIso,
          action: adjustedAmount === 0 ? 'CHARGE_WAIVED' : 'CHARGE_ADJUSTED',
          actor: actorLabel,
          details: `Fee changed from $${oldFee.toFixed(2)} to $${adjustedAmount.toFixed(2)}. Reason: ${reason}`,
        });

        recordAuditLog(req, 'OVERSTAY_WAIVE_ADJUST_CHARGE', req.path, 'SUCCESS', {
          alertId,
          oldFee,
          newFee: adjustedAmount,
          reason,
        });
        break;
      }

      // 5. Allow Emergency Extension
      case 'allow_extension': {
        const hoursToAdd = typeof additionalHours === 'number' && additionalHours > 0 ? additionalHours : 1;
        if (targetSession) {
          const currentEnd = new Date(targetSession.paidEndTime).getTime();
          const newEnd = Math.max(Date.now(), currentEnd) + hoursToAdd * 3600 * 1000;
          targetSession.paidEndTime = new Date(newEnd).toISOString();
          targetSession.status = 'EXTENDED';
          targetSession.overstayMinutes = 0;
        }
        alert.resolved = true;
        alert.resolvedAt = nowIso;
        alert.resolvedBy = session.email;
        alert.resolutionType = 'EXTENSION_GRANTED';
        alert.resolutionNotes = notes || `Manager extended parking by +${hoursToAdd}h.`;
        alert.history.unshift({
          timestamp: nowIso,
          action: 'EXTENSION_GRANTED',
          actor: actorLabel,
          details: `Granted +${hoursToAdd}h parking extension. New paid expiry: ${targetSession?.paidEndTime}`,
        });
        recordAuditLog(req, 'OVERSTAY_ALLOW_EXTENSION', req.path, 'SUCCESS', { alertId, hoursToAdd });
        break;
      }

      // 6. Mark as Disputed
      case 'mark_disputed': {
        alert.presenceStatus = 'disputed';
        alert.currentStatus = 'DISPUTED';
        alert.feeStatus = 'disputed';
        if (targetSession) {
          targetSession.status = 'DISPUTED';
        }
        alert.history.unshift({
          timestamp: nowIso,
          action: 'DISPUTE_FILED',
          actor: actorLabel,
          details: notes || 'Session flagged as disputed. Penalty escalation suspended pending review.',
        });
        recordAuditLog(req, 'OVERSTAY_MARK_DISPUTED', req.path, 'SUCCESS', { alertId, notes });
        break;
      }

      // 7. Escalate to Platform Admin
      case 'escalate_admin': {
        alert.priority = 'critical';
        alert.history.unshift({
          timestamp: nowIso,
          action: 'ESCALATED_TO_ADMIN',
          actor: actorLabel,
          details: notes || 'Operator escalated unresolved overstay to platform administration.',
        });
        recordAuditLog(req, 'OVERSTAY_ESCALATE_ADMIN', req.path, 'SUCCESS', { alertId, notes });
        break;
      }

      // 8. Resolve Alert
      case 'resolve_alert': {
        alert.resolved = true;
        alert.resolvedAt = nowIso;
        alert.resolvedBy = session.email;
        alert.resolutionType = 'MANUALLY_RESOLVED';
        alert.resolutionNotes = notes || 'Manager resolved case.';
        alert.history.unshift({
          timestamp: nowIso,
          action: 'ALERT_RESOLVED',
          actor: actorLabel,
          details: notes || 'Case closed by manager.',
        });
        recordAuditLog(req, 'OVERSTAY_RESOLVE_ALERT', req.path, 'SUCCESS', { alertId, notes });
        break;
      }

      default:
        res.status(400).json({ error: `Unrecognized action: '${action}'.` });
        return;
    }

    alert.lastUpdatedAt = nowIso;
    res.json({ success: true, alert });
  }
);

// ==========================================
// 2. PARKING SESSIONS (DRIVER & OPERATOR)
// ==========================================

// Get Sessions
router.get(
  '/sessions',
  authenticateToken,
  (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    let sessionsList = Array.from(parkingSessions.values());

    if (session.role === 'operator') {
      const allowedLots = OPERATOR_FACILITIES_MAP[session.operatorId || ''] || [];
      sessionsList = sessionsList.filter(
        (s) => s.operatorId === session.operatorId || allowedLots.includes(s.lotId)
      );
    } else if (session.role === 'driver') {
      sessionsList = sessionsList.filter((s) => s.userId === session.userId);
    }

    res.json({
      sessions: sessionsList,
      totalCount: sessionsList.length,
      serverTime: new Date().toISOString(),
    });
  }
);

// Extend Parking Session (Driver & Manager)
router.post(
  '/sessions/:id/extend',
  authenticateToken,
  (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    const sessionId = req.params.id;
    const { extraHours, paymentMethod } = req.body;

    const parkingSession = parkingSessions.get(sessionId);
    if (!parkingSession) {
      res.status(404).json({ error: `Parking session '${sessionId}' not found.` });
      return;
    }

    // Driver ownership check
    if (session.role === 'driver' && parkingSession.userId !== session.userId) {
      res.status(403).json({ error: 'Permission denied: Cannot extend another driver’s booking.' });
      return;
    }

    const hours = typeof extraHours === 'number' && extraHours > 0 ? extraHours : 1;
    const policy = parkingPolicies.get(parkingSession.lotId);

    if (policy && !policy.allowExtension) {
      res.status(400).json({ error: 'Extensions are currently not permitted at this parking facility.' });
      return;
    }

    const currentEnd = new Date(parkingSession.paidEndTime).getTime();
    const newEnd = Math.max(Date.now(), currentEnd) + hours * 3600 * 1000;

    parkingSession.paidEndTime = new Date(newEnd).toISOString();
    parkingSession.durationHours += hours;
    parkingSession.status = 'ACTIVE';
    parkingSession.overstayMinutes = 0;
    parkingSession.overstayCharge = 0;
    // Reset expiry reminders
    parkingSession.reminders.m15Sent = false;
    parkingSession.reminders.m5Sent = false;
    parkingSession.reminders.expirySent = false;
    parkingSession.reminders.graceEndSent = false;

    // Resolve any linked alert
    if (parkingSession.linkedAlertId) {
      const alert = overstayAlerts.get(parkingSession.linkedAlertId);
      if (alert) {
        alert.resolved = true;
        alert.resolvedAt = new Date().toISOString();
        alert.resolvedBy = session.email;
        alert.resolutionType = 'DRIVER_EXTENDED';
        alert.resolutionNotes = `Driver extended by +${hours}h with ${paymentMethod || 'KHQR'}.`;
      }
    }

    // Proactively dispatch Telegram extension confirmation
    const driverChat = parkingSession.telegramChatId || getTelegramBindingByUserId(parkingSession.userId)?.chatId;
    if (driverChat) {
      notifyBookingExtension(
        {
          bookingId: parkingSession.bookingId,
          lotName: parkingSession.lotName,
          spaceNumber: parkingSession.spaceNumber,
          vehiclePlate: parkingSession.vehiclePlate,
          previousEndTime: new Date(currentEnd).toISOString(),
          newEndTime: parkingSession.paidEndTime,
          addedHours: hours,
          additionalCostUsd: Math.round(hours * (policy?.overstayHourlyRate || 1.5) * 100) / 100,
          paymentMethod: paymentMethod || 'KHQR',
        },
        driverChat
      );
    }

    recordAuditLog(req, 'PARKING_SESSION_EXTENDED', req.path, 'SUCCESS', {
      sessionId,
      hoursAdded: hours,
      newEndTime: parkingSession.paidEndTime,
      paymentMethod,
    });

    res.json({
      success: true,
      session: parkingSession,
      message: `Parking extended by +${hours} hours successfully.`,
    });
  }
);

// Driver Dispute an Overstay Charge
router.post(
  '/driver/dispute',
  authenticateToken,
  requireRoles('driver'),
  (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    const { bookingId, sessionId, reason, evidence } = req.body;

    if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
      res.status(400).json({ error: 'Please provide a clear dispute reason explaining why the charge was incorrect.' });
      return;
    }

    const parkingSession = Array.from(parkingSessions.values()).find(
      (s) => (sessionId && s.id === sessionId) || (bookingId && s.bookingId === bookingId)
    );

    if (!parkingSession) {
      res.status(404).json({ error: 'Parking session not found.' });
      return;
    }

    if (parkingSession.userId !== session.userId) {
      res.status(403).json({ error: 'Permission denied: Cannot dispute another user’s parking record.' });
      return;
    }

    parkingSession.status = 'DISPUTED';

    if (parkingSession.linkedAlertId) {
      const alert = overstayAlerts.get(parkingSession.linkedAlertId);
      if (alert) {
        alert.currentStatus = 'DISPUTED';
        alert.presenceStatus = 'disputed';
        alert.feeStatus = 'disputed';
        alert.actionRequired = 'Driver submitted dispute appeal. Operator review required.';
        alert.history.unshift({
          timestamp: new Date().toISOString(),
          action: 'DRIVER_DISPUTE_SUBMITTED',
          actor: `${session.name} (Driver)`,
          details: `Reason: ${reason}. Evidence: ${evidence || 'None provided'}`,
        });
      }
    }

    // Update persistent vehicle record
    const vehicle = persistentVehicles.get(normalizePlate(parkingSession.vehiclePlate));
    if (vehicle) {
      const chg = vehicle.outstandingCharges.find((c) => c.sessionId === parkingSession.id);
      if (chg) {
        chg.status = 'disputed';
        chg.disputeReason = reason;
        chg.disputeEvidence = evidence;
      }
    }

    recordAuditLog(req, 'DRIVER_SUBMIT_OVERSTAY_DISPUTE', req.path, 'SUCCESS', {
      sessionId: parkingSession.id,
      bookingId: parkingSession.bookingId,
      reason,
    });

    res.json({
      success: true,
      message: 'Your dispute has been logged and penalty escalation paused. A parking manager will review your submission shortly.',
    });
  }
);

// ==========================================
// 3. VEHICLE ENFORCEMENT & CHARGE EVASION PREVENTION
// ==========================================

// Check Vehicle Plate for Unpaid Overstay Charges
router.get('/vehicles/check/:plate', (req: Request, res: Response) => {
  const plate = req.params.plate;
  const norm = normalizePlate(plate);
  const vehicle = persistentVehicles.get(norm);

  if (!vehicle || !vehicle.hasOutstandingCharges) {
    res.json({
      vehiclePlate: norm,
      hasOutstandingCharges: false,
      totalOutstandingUsd: 0,
      bookingRestricted: false,
      outstandingCharges: [],
    });
    return;
  }

  res.json({
    vehiclePlate: norm,
    hasOutstandingCharges: true,
    totalOutstandingUsd: vehicle.totalOutstandingUsd,
    bookingRestricted: vehicle.bookingRestricted,
    restrictionReason: vehicle.restrictionReason,
    outstandingCharges: vehicle.outstandingCharges.filter((c) => c.status === 'pending'),
    totalIncidents: vehicle.totalOverstayIncidents,
  });
});

// Settle Outstanding Overstay Charge
router.post(
  '/vehicles/pay-charge',
  authenticateToken,
  (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    const { chargeId, vehiclePlate, paymentMethod } = req.body;

    const norm = normalizePlate(vehiclePlate);
    const vehicle = persistentVehicles.get(norm);
    if (!vehicle) {
      res.status(404).json({ error: `Vehicle record for '${vehiclePlate}' not found.` });
      return;
    }

    const charge = vehicle.outstandingCharges.find((c) => c.chargeId === chargeId);
    if (!charge) {
      res.status(404).json({ error: `Charge '${chargeId}' not found.` });
      return;
    }

    charge.status = 'paid';
    charge.resolvedAt = new Date().toISOString();

    // Recalculate
    const remainingUnpaid = vehicle.outstandingCharges.filter((c) => c.status === 'pending');
    vehicle.totalOutstandingUsd = remainingUnpaid.reduce((s, c) => s + c.totalAmountUsd, 0);
    vehicle.hasOutstandingCharges = vehicle.totalOutstandingUsd > 0;
    vehicle.bookingRestricted = vehicle.hasOutstandingCharges;
    if (!vehicle.bookingRestricted) {
      vehicle.restrictionReason = undefined;
    }
    vehicle.lastUpdated = new Date().toISOString();

    recordAuditLog(req, 'OVERSTAY_CHARGE_SETTLED', req.path, 'SUCCESS', {
      chargeId,
      vehiclePlate: norm,
      amount: charge.totalAmountUsd,
      paymentMethod,
    });

    res.json({
      success: true,
      message: `Overstay charge of $${charge.totalAmountUsd.toFixed(2)} settled successfully. Booking privileges restored.`,
      vehicle,
    });
  }
);

// ==========================================
// 4. PARKING POLICIES CONFIGURATION
// ==========================================

router.get('/policies', (req: Request, res: Response) => {
  res.json({
    policies: Array.from(parkingPolicies.values()),
  });
});

router.post(
  '/policies/:lotId',
  authenticateToken,
  requireRoles('developer', 'admin', 'operator'),
  (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    const lotId = req.params.lotId;
    const updates = req.body;

    if (session.role === 'operator' && !operatorOwnsFacility(session.operatorId, lotId)) {
      res.status(403).json({ error: 'Permission denied: Cannot update policy for this facility.' });
      return;
    }

    const existing = parkingPolicies.get(lotId) || {
      lotId,
      lotName: updates.lotName || 'Facility',
      gracePeriodMinutes: 10,
      overstayHourlyRate: 2.0,
      baseOverstayPenalty: 1.5,
      maxDailyOverstayCap: 30.0,
      allowExtension: true,
      blockIfUpcomingBookingWithinMins: 30,
      restrictBookingOnUnpaidCharges: true,
      criticalEscalationMinutes: 25,
    };

    if (updates.gracePeriodMinutes !== undefined) {
      existing.gracePeriodMinutes = Math.max(5, Math.min(60, Number(updates.gracePeriodMinutes)));
    }
    if (updates.overstayHourlyRate !== undefined) {
      existing.overstayHourlyRate = Math.max(0.5, Number(updates.overstayHourlyRate));
    }
    if (updates.baseOverstayPenalty !== undefined) {
      existing.baseOverstayPenalty = Math.max(0, Number(updates.baseOverstayPenalty));
    }
    if (updates.maxDailyOverstayCap !== undefined) {
      existing.maxDailyOverstayCap = Math.max(10, Number(updates.maxDailyOverstayCap));
    }
    if (updates.allowExtension !== undefined) {
      existing.allowExtension = Boolean(updates.allowExtension);
    }
    if (updates.restrictBookingOnUnpaidCharges !== undefined) {
      existing.restrictBookingOnUnpaidCharges = Boolean(updates.restrictBookingOnUnpaidCharges);
    }

    parkingPolicies.set(lotId, existing);
    recordAuditLog(req, 'UPDATE_PARKING_POLICY', req.path, 'SUCCESS', { lotId, updates });

    res.json({ success: true, policy: existing });
  }
);

// ==========================================
// 5. SECURE TELEGRAM ONE-TIME LINKING
// ==========================================

// Generate 1-time expiring 6-digit link code & deep link
router.post(
  '/telegram/generate-link-code',
  async (req: Request, res: Response) => {
    let session: AuthSession | undefined = (req as any).userSession;
    const authHeader = req.headers.authorization;
    if (!session && authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      session = sessions.get(token);
    }

    if (!session && !req.body?.userId) {
      res.status(401).json({ error: 'Authentication required to generate Telegram linking code.' });
      return;
    }

    const user = session || {
      userId: req.body.userId,
      role: (req.body.role || 'driver') as any,
      name: req.body.name || 'Smart Parking User',
      email: req.body.email || 'user@smartparking.kh',
    };

    const result = await generateOneTimeLinkingCode({
      userId: user.userId,
      role: user.role,
      name: user.name,
      email: user.email,
      operatorId: (user as any).operatorId,
    });

    // Also keep legacy map in sync for backward compatibility
    telegramLinkCodes.set(result.code, {
      code: result.code,
      userId: user.userId,
      userRole: user.role,
      expiresAt: Date.now() + result.expiresInSeconds * 1000,
    });

    res.json({
      success: true,
      code: result.code,
      deepLink: result.deepLink,
      botUsername: result.botUsername,
      expiresInSeconds: result.expiresInSeconds,
      instructions: `Send this 6-digit code to your Telegram bot (e.g. /link ${result.code}) or tap the deep link to bind your account.`,
    });
  }
);

// Verify and link Telegram Chat ID
router.post(
  '/telegram/verify-link-code',
  async (req: Request, res: Response) => {
    const { code, chatId, telegramUsername, telegramUserId } = req.body;
    if (!code || !chatId) {
      res.status(400).json({ error: 'Both code and chatId are required.' });
      return;
    }

    const linkRes = await verifyAndApplyLinkingCode(code, chatId.toString(), telegramUsername, telegramUserId);
    if (!linkRes.success) {
      res.status(400).json({ error: linkRes.message });
      return;
    }

    // Attach chatId to user's active parking sessions in memory
    if (linkRes.binding) {
      for (const session of parkingSessions.values()) {
        if (session.userId === linkRes.binding.userId) {
          session.telegramChatId = chatId.toString().trim();
        }
      }
    }

    res.json({
      success: true,
      message: linkRes.message,
      userId: linkRes.binding?.userId,
      chatId: chatId.toString().trim(),
      binding: linkRes.binding,
    });
  }
);

// Get current authenticated user's Telegram binding status
router.get(
  '/telegram/my-binding',
  (req: Request, res: Response) => {
    let session: AuthSession | undefined = (req as any).userSession;
    const authHeader = req.headers.authorization;
    if (!session && authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      session = sessions.get(token);
    }

    // If no authenticated session, user is unconnected (do NOT fall back to another user's binding)
    if (!session) {
      res.json({
        linked: false,
        message: 'No active session. Please log in to check Telegram connection.',
      });
      return;
    }

    const binding = getTelegramBindingByUserId(session.userId) || (session.email ? getTelegramBindingByUser(session.email) : undefined);
    res.json({
      linked: !!binding,
      chatId: binding?.chatId,
      telegramUserId: binding?.telegramUserId || binding?.chatId,
      username: binding?.username,
      preferredLang: binding?.preferredLang || 'bilingual',
      linkedAt: binding?.linkedAt,
      role: binding?.role,
      userId: session.userId,
    });
  }
);

// Driver: Bind private Telegram Chat ID directly on server
router.post(
  '/telegram/bind-my-chat',
  authenticateToken,
  async (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    const { chatId, preferredLang, sendTest, overwrite } = req.body;

    if (!chatId || typeof chatId !== 'string' || !chatId.trim()) {
      res.status(400).json({ error: 'Valid Telegram Chat ID is required.' });
      return;
    }

    const cleanChatId = chatId.trim();

    // Prevent accidental cross-account connection inheritance
    const existingForChat = getTelegramBindingByChatId(cleanChatId);
    if (existingForChat && existingForChat.userId !== session.userId && !overwrite) {
      res.status(409).json({
        error: `Telegram Chat ID is already connected to another Smart Parking account (${existingForChat.name}). Please disconnect that account first or link a different Telegram account.`,
        conflict: true,
        existingUser: existingForChat.name,
      });
      return;
    }

    // Persist driver private binding
    saveTelegramBinding({
      userId: session.userId,
      role: session.role || 'driver',
      name: session.name,
      email: session.email,
      chatId: cleanChatId,
      telegramUserId: cleanChatId,
      preferredLang: preferredLang || 'bilingual',
      linkedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
    });

    // Synchronize active parking sessions for this driver so alerts dispatch privately immediately
    for (const s of parkingSessions.values()) {
      if (s.userId === session.userId) {
        s.telegramChatId = cleanChatId;
      }
    }

    let testResult: any = null;
    if (sendTest) {
      testResult = await sendTelegramApiMessage(
        cleanChatId,
        `🚗 <b>PARKEASE DRIVER PRIVATE ALERTS LINKED</b> 🇰🇭\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Hello <b>${escapeHtml(session.name)}</b>!\n\n` +
        `Your personal Telegram account is now securely connected to ParkEase.\n` +
        `You will receive 1-on-1 private notifications directly from this bot:\n` +
        `• 🎟️ Booking confirmations & bay reservations\n` +
        `• ⏱️ 15-minute and 5-minute expiry countdown reminders\n` +
        `• ⚠️ Overstay warnings & grace period notices\n` +
        `• 🔄 Extension confirmations & cancellation refund receipts\n\n` +
        `<i>No group chat or facility channel required — alerts arrive privately here.</i>`,
        'DRIVER_PRIVATE_LINK_CONFIRM'
      );
    }

    recordAuditLog(req, 'DRIVER_TELEGRAM_PRIVATE_BIND', req.path, 'SUCCESS', {
      userId: session.userId,
      chatId: cleanChatId,
    });

    res.json({
      success: true,
      message: 'Driver Telegram account linked successfully. Notifications will arrive privately.',
      chatId: cleanChatId,
      testResult,
    });
  }
);

// Driver: Test private message delivery
router.post(
  '/telegram/test-private-message',
  authenticateToken,
  async (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    const binding = getTelegramBindingByUserId(session.userId);
    const targetChat = (req.body.chatId && String(req.body.chatId).trim()) || binding?.chatId;

    if (!targetChat) {
      res.status(400).json({ error: 'No Telegram Chat ID specified or linked for this driver.' });
      return;
    }

    const testMessage =
      `🔔 <b>PARKEASE PRIVATE DRIVER TEST</b> 🇰🇭\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `Hello <b>${escapeHtml(session.name)}</b>!\n\n` +
      `This is a private direct notification delivered to your Telegram account.\n` +
      `• Driver Account: <code>${escapeHtml(session.email)}</code>\n` +
      `• Private Chat ID: <code>${escapeHtml(targetChat)}</code>\n` +
      `• Delivery Mode: <b>Private Direct Message (1-on-1)</b>\n` +
      `• Language: <b>English & Khmer (Bilingual)</b>\n\n` +
      `Your private notifications for booking passes, 15m/5m warnings, and overstay alerts are active and verified!`;

    const result = await sendTelegramApiMessage(targetChat, testMessage, 'DRIVER_PRIVATE_TEST');

    recordAuditLog(req, 'DRIVER_TELEGRAM_TEST_DISPATCH', req.path, result.success ? 'SUCCESS' : 'FAILED', {
      chatId: targetChat,
      success: result.success,
      simulated: result.simulated,
    });

    res.json({
      success: result.success,
      chatId: targetChat,
      simulated: result.simulated,
      messageId: result.messageId,
      error: result.error,
      message: result.success
        ? (result.simulated
            ? `Sandbox simulated private delivery (Msg #${result.messageId}). Connect bot token for live delivery.`
            : `Private test message successfully delivered to Telegram chat ${targetChat}!`)
        : (result.error || 'Failed to dispatch Telegram message.'),
    });
  }
);

// Driver: Unlink private Telegram account
router.delete(
  '/telegram/my-binding',
  (req: Request, res: Response) => {
    let session: AuthSession | undefined = (req as any).userSession;
    const authHeader = req.headers.authorization;
    if (!session && authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      session = sessions.get(token);
    }
    if (!session) {
      res.status(401).json({ error: 'Authentication required to unlink Telegram account.' });
      return;
    }
    const userId = session.userId;
    const removed = removeTelegramBinding(userId);
    // Also remove from any active sessions
    for (const s of parkingSessions.values()) {
      if (s.userId === userId) {
        delete s.telegramChatId;
      }
    }
    recordAuditLog(req, 'DRIVER_TELEGRAM_UNLINK', req.path, 'SUCCESS', { userId });
    res.json({ success: true, removed, message: 'Telegram account unlinked.' });
  }
);

// Operator: Get or update facility Telegram configuration (Optional - driver alerts do NOT depend on this)
router.get(
  '/operator/telegram/config',
  authenticateToken,
  requireRoles('developer', 'admin', 'operator'),
  (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    const opId = session.operatorId || 'op-aeon';
    const config = getOperatorChatConfig(opId);
    res.json({
      success: true,
      operatorId: opId,
      config: config || {
        operatorId: opId,
        facilityName: 'Assigned Facilities',
        chatId: '',
        notifyOnOverstay: true,
        notifyOnNewBookings: true,
        configuredAt: new Date().toISOString(),
      },
    });
  }
);

router.post(
  '/operator/telegram/config',
  authenticateToken,
  requireRoles('developer', 'admin', 'operator'),
  async (req: Request, res: Response) => {
    const session = (req as any).userSession as AuthSession;
    const opId = session.operatorId || 'op-aeon';
    const { chatId, facilityName, notifyOnOverstay, notifyOnNewBookings, sendTestMessage } = req.body;

    const cleanChatId = typeof chatId === 'string' ? chatId.trim() : '';

    saveOperatorChatConfig({
      operatorId: opId,
      facilityName: facilityName || 'Assigned Parking Facilities',
      chatId: cleanChatId,
      notifyOnOverstay: notifyOnOverstay !== false,
      notifyOnNewBookings: notifyOnNewBookings !== false,
      configuredAt: new Date().toISOString(),
      configuredBy: session.name,
    });

    let testResult: any = null;
    if (sendTestMessage && cleanChatId) {
      testResult = await sendTelegramApiMessage(
        cleanChatId,
        `🏢 <b>PARKEASE OPERATOR CHANNEL CONFIGURED</b>\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Hello <b>${escapeHtml(session.name)}</b>! This chat is connected to receive alerts for operator <code>${escapeHtml(opId)}</code> (${escapeHtml(facilityName || 'Facilities')}).\n\n` +
        `<i>Overstay alerts, barrier notices, and live arrivals will be dispatched here. Note: Driver alerts are sent privately to each driver.</i>`,
        'OPERATOR_CONFIG_TEST'
      );
    }

    recordAuditLog(req, 'OPERATOR_TELEGRAM_CONFIG_UPDATED', req.path, 'SUCCESS', {
      operatorId: opId,
      chatId: cleanChatId,
    });

    res.json({
      success: true,
      message: cleanChatId ? 'Operator Telegram configuration saved.' : 'Operator Telegram configuration cleared.',
      chatId: cleanChatId,
      testResult,
    });
  }
);

// Telegram manual dispatch route for alert testing
router.post(
  '/telegram/dispatch',
  authenticateToken,
  requireRoles('developer', 'admin', 'operator', 'driver'),
  async (req: Request, res: Response) => {
    const { chatId, message } = req.body;
    if (!chatId || !message) {
      res.status(400).json({ error: 'Valid chatId and message are required.' });
      return;
    }
    const result = await sendTelegramApiMessage(chatId.toString().trim(), message, 'MANUAL_DISPATCH');
    res.json({
      success: result.success,
      simulated: result.simulated,
      messageId: result.messageId,
      deliveredAt: new Date().toISOString(),
      error: result.error,
    });
  }
);

// ==========================================
// 6. SIMULATION & FAST-FORWARD CLOCK ENGINE
// ==========================================

// Get Current Simulation Status (Clock offset, session count, active alerts)
router.get(
  '/simulation/status',
  (req: Request, res: Response) => {
    res.json({
      success: true,
      ...getSimulationStatus(),
    });
  }
);

// Advance Authoritative Server Clock (e.g. +10m, +30m, +60m)
router.post(
  '/simulation/advance-time',
  authenticateToken,
  requireRoles('developer', 'admin', 'operator'),
  async (req: Request, res: Response) => {
    const { minutes } = req.body;
    const mins = Number(minutes);
    if (!mins || isNaN(mins) || mins <= 0 || mins > 1440) {
      res.status(400).json({ error: 'Please provide valid minutes between 1 and 1440 to fast-forward server time.' });
      return;
    }

    const result = advanceAuthoritativeTime(mins);
    await evaluateOverstayCycle();
    recordAuditLog(req, 'SIMULATION_ADVANCE_TIME', req.path, 'SUCCESS', {
      minutesAdded: mins,
      newAuthoritativeTime: result.authoritativeTime,
    });

    res.json({
      success: true,
      message: `Authoritative server clock fast-forwarded by +${mins} minutes. Overstay evaluation cycle executed.`,
      ...result,
      ...getSimulationStatus(),
    });
  }
);

// Reset Authoritative Server Clock back to real system time
router.post(
  '/simulation/reset-time',
  authenticateToken,
  requireRoles('developer', 'admin', 'operator'),
  async (req: Request, res: Response) => {
    const result = resetAuthoritativeTime();
    await evaluateOverstayCycle();
    recordAuditLog(req, 'SIMULATION_RESET_TIME', req.path, 'SUCCESS', {
      authoritativeTime: result.authoritativeTime,
    });

    res.json({
      success: true,
      message: 'Server clock successfully reset to live UTC/local time. Overstay evaluation cycle re-evaluated.',
      ...result,
      ...getSimulationStatus(),
    });
  }
);

// Trigger Edge Case Test Scenario
router.post(
  '/simulation/trigger-scenario',
  authenticateToken,
  requireRoles('developer', 'admin', 'operator'),
  (req: Request, res: Response) => {
    const { scenario } = req.body;
    if (!scenario || typeof scenario !== 'string') {
      res.status(400).json({ error: 'Scenario identifier is required.' });
      return;
    }

    const result = triggerEdgeCaseScenario(scenario);
    recordAuditLog(req, 'SIMULATION_TRIGGER_SCENARIO', req.path, result.success ? 'SUCCESS' : 'FAILED', {
      scenario,
      resultMessage: result.message,
    });

    res.json({
      ...result,
      ...getSimulationStatus(),
    });
  }
);

export default router;
