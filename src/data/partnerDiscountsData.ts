import { PartnerParkingDiscount } from '../types';

export const INITIAL_PARTNER_DISCOUNTS: PartnerParkingDiscount[] = [
  {
    id: 'partner-aeon-01',
    operatorId: 'op-aeon',
    operatorName: 'AEON Mall Cambodia Co., Ltd.',
    lotId: 'lot-aeon-1',
    lotName: 'AEON Mall Phnom Penh (Chamkarmon)',
    normalPrice: 1.0,
    discountedPrice: 0.75,
    discountPercent: 25,
    startDate: '2026-10-01T00:00:00Z',
    expirationDate: '2026-12-31T23:59:59Z',
    eligibility: 'Active Weekly, Monthly, and Yearly Premium Members',
    redemptionInstructions: 'Discount applies automatically during parking space booking checkout when logged in as an active subscriber.',
    active: true,
    promoCode: 'AEONPREMIUM25'
  },
  {
    id: 'partner-vattanac-02',
    operatorId: 'op-vattanac',
    operatorName: 'Vattanac Properties Ltd.',
    lotId: 'lot-vattanac',
    lotName: 'Vattanac Capital Tower (P2 VIP)',
    normalPrice: 1.5,
    discountedPrice: 1.2,
    discountPercent: 20,
    startDate: '2026-10-10T00:00:00Z',
    expirationDate: '2026-11-30T23:59:59Z',
    eligibility: 'Active Monthly and Yearly Premium Members',
    redemptionInstructions: 'Automatic rate deduction upon booking standard and VIP basement bays.',
    active: true,
    promoCode: 'VATTANACVIP20'
  },
  {
    id: 'partner-olympic-03',
    operatorId: 'op-city-center',
    operatorName: 'Phnom Penh Municipal Sports Authority',
    lotId: 'lot-olympic',
    lotName: 'National Olympic Stadium East Lot',
    normalPrice: 0.75,
    discountedPrice: 0.5,
    discountPercent: 33,
    startDate: '2026-10-01T00:00:00Z',
    expirationDate: '2026-12-15T23:59:59Z',
    eligibility: 'All Active Premium Members (Weekly, Monthly, Yearly)',
    redemptionInstructions: 'Applied automatically to event and commuter parking sessions.',
    active: true,
    promoCode: 'OLYMPICSPORT33'
  }
];
