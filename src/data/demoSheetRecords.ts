import { CallbackInquiry, DestinationKey, StayTier, TransportMode, TripBooking } from '../types/travel';
import { TOUR_PACKAGES } from './mokshaData';

interface DemoSeedSpec {
  bookingRef: string;
  createdAt: string;
  packageId: string;
  destination: DestinationKey;
  sourceType: TripBooking['sourceType'];
  startDate: string;
  travellers: number;
  stayTier: StayTier;
  transport: TransportMode;
  pickupCity: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  specialRequests: string;
  paymentPlan: TripBooking['paymentPlan'];
  paymentMethod: 'UPI' | 'Bank Transfer';
  transactionRef: string;
}

const DEMO_SPECS: DemoSeedSpec[] = [
  {
    bookingRef: 'MG-DEMO-01',
    createdAt: '2026-12-19T06:10:00.000Z',
    packageId: 'pkg-spiti-valley',
    destination: 'Himachal Pradesh',
    sourceType: 'Fixed Departure',
    startDate: '2027-01-22',
    travellers: 2,
    stayTier: '4-Star Heritage & Resort',
    transport: 'AC Volvo + Local Cab',
    pickupCity: 'Delhi NCR',
    customerName: 'Rohan Verma',
    customerPhone: '9811245601',
    customerEmail: 'rohan.verma@example.in',
    specialRequests: 'Key Monastery sunrise & Hikkim postcard stop',
    paymentPlan: 'Full Payment',
    paymentMethod: 'UPI',
    transactionRef: '435412890101',
  },
  {
    bookingRef: 'MG-DEMO-02',
    createdAt: '2026-12-19T06:12:00.000Z',
    packageId: 'pkg-leh-ladakh',
    destination: 'Kashmir & Ladakh',
    sourceType: 'Destination Page',
    startDate: '2027-05-15',
    travellers: 4,
    stayTier: '4-Star Heritage & Resort',
    transport: 'Private AC Innova Crysta',
    pickupCity: 'Delhi NCR',
    customerName: 'Priya Nair',
    customerPhone: '9873124502',
    customerEmail: 'priya.nair@example.in',
    specialRequests: 'Pangong lakeside camp & inner-line permits included',
    paymentPlan: '25% Advance Reserve',
    paymentMethod: 'UPI',
    transactionRef: '435412890102',
  },
  {
    bookingRef: 'MG-DEMO-03',
    createdAt: '2026-12-19T06:14:00.000Z',
    packageId: 'pkg-char-dham',
    destination: 'Uttarakhand',
    sourceType: 'Curated Package',
    startDate: '2027-05-08',
    travellers: 4,
    stayTier: '4-Star Heritage & Resort',
    transport: 'Private AC Innova Crysta',
    pickupCity: 'Noida Sector 76',
    customerName: 'Rajeshwari Devi & Family',
    customerPhone: '9920456703',
    customerEmail: 'rajesh.mishra@example.in',
    specialRequests: 'Senior-friendly rooms & vegetarian satin meals',
    paymentPlan: '25% Advance Reserve',
    paymentMethod: 'Bank Transfer',
    transactionRef: 'HDFC9283746503',
  },
  {
    bookingRef: 'MG-DEMO-04',
    createdAt: '2026-12-19T06:16:00.000Z',
    packageId: 'pkg-manali-kasol',
    destination: 'Himachal Pradesh',
    sourceType: 'Fixed Departure',
    startDate: '2027-01-29',
    travellers: 3,
    stayTier: 'Boutique Homestay',
    transport: 'AC Volvo + Local Cab',
    pickupCity: 'Delhi NCR',
    customerName: 'Vikas Tiwari',
    customerPhone: '9450112204',
    customerEmail: 'vikas.tiwari@example.in',
    specialRequests: 'Atal Tunnel snow stop & Kasol riverside cafe',
    paymentPlan: 'Full Payment',
    paymentMethod: 'UPI',
    transactionRef: '435412890104',
  },
  {
    bookingRef: 'MG-DEMO-05',
    createdAt: '2026-12-19T06:18:00.000Z',
    packageId: 'pkg-jibhi-sojha',
    destination: 'Himachal Pradesh',
    sourceType: 'Destination Page',
    startDate: '2027-02-05',
    travellers: 2,
    stayTier: 'Boutique Homestay',
    transport: 'AC Volvo + Local Cab',
    pickupCity: 'Delhi NCR',
    customerName: 'Sneha Kulkarni',
    customerPhone: '9822334405',
    customerEmail: 'sneha.kulkarni@example.in',
    specialRequests: 'Wooden pine cottage in Jibhi with bonfire',
    paymentPlan: '25% Advance Reserve',
    paymentMethod: 'UPI',
    transactionRef: '435412890105',
  },
  {
    bookingRef: 'MG-DEMO-06',
    createdAt: '2026-12-19T06:20:00.000Z',
    packageId: 'pkg-kedarnath',
    destination: 'Uttarakhand',
    sourceType: 'Curated Package',
    startDate: '2027-05-20',
    travellers: 5,
    stayTier: 'Boutique Homestay',
    transport: 'AC Volvo + Local Cab',
    pickupCity: 'Haridwar',
    customerName: 'Arjun Malhotra',
    customerPhone: '9810987606',
    customerEmail: 'arjun.malhotra@example.in',
    specialRequests: 'Biometric registration & morning trek start',
    paymentPlan: '25% Advance Reserve',
    paymentMethod: 'UPI',
    transactionRef: '435412890106',
  },
  {
    bookingRef: 'MG-DEMO-07',
    createdAt: '2026-12-19T06:22:00.000Z',
    packageId: 'pkg-chopta-tungnath',
    destination: 'Uttarakhand',
    sourceType: 'Fixed Departure',
    startDate: '2027-01-26',
    travellers: 4,
    stayTier: 'Boutique Homestay',
    transport: 'AC Volvo + Local Cab',
    pickupCity: 'Noida Sector 76',
    customerName: 'Amit & Neha Joshi',
    customerPhone: '9415023407',
    customerEmail: 'amit.joshi@example.in',
    specialRequests: 'Chandrashila sunrise hike & Swiss camp stay',
    paymentPlan: 'Full Payment',
    paymentMethod: 'Bank Transfer',
    transactionRef: 'SBIN4455667707',
  },
  {
    bookingRef: 'MG-DEMO-08',
    createdAt: '2026-12-19T06:24:00.000Z',
    packageId: 'pkg-valley-of-flowers',
    destination: 'Uttarakhand',
    sourceType: 'Custom Itinerary',
    startDate: '2027-07-18',
    travellers: 6,
    stayTier: 'Boutique Homestay',
    transport: 'Private AC Innova Crysta',
    pickupCity: 'Haridwar',
    customerName: 'Ananya & Kabir Mehta',
    customerPhone: '9717056708',
    customerEmail: 'kabir.mehta@example.in',
    specialRequests: 'Hemkund Sahib extension day & trek guide',
    paymentPlan: '25% Advance Reserve',
    paymentMethod: 'UPI',
    transactionRef: '435412890108',
  },
  {
    bookingRef: 'MG-DEMO-09',
    createdAt: '2026-12-19T06:26:00.000Z',
    packageId: 'pkg-rj-udaipur',
    destination: 'Rajasthan',
    sourceType: 'Fixed Departure',
    startDate: '2027-02-11',
    travellers: 2,
    stayTier: '4-Star Heritage & Resort',
    transport: 'Train / Flight + Private Cab',
    pickupCity: 'Udaipur',
    customerName: 'Tanvi Deshmukh',
    customerPhone: '9867012309',
    customerEmail: 'tanvi.deshmukh@example.in',
    specialRequests: 'Lake Pichola sunset boat & heritage rooftop dinner',
    paymentPlan: 'Full Payment',
    paymentMethod: 'UPI',
    transactionRef: '435412890109',
  },
  {
    bookingRef: 'MG-DEMO-10',
    createdAt: '2026-12-19T06:28:00.000Z',
    packageId: 'pkg-int-vietnam',
    destination: 'International',
    sourceType: 'Curated Package',
    startDate: '2027-03-18',
    travellers: 2,
    stayTier: '4-Star Heritage & Resort',
    transport: 'Train / Flight + Private Cab',
    pickupCity: 'Delhi NCR',
    customerName: 'Siddhant Bose',
    customerPhone: '9830045610',
    customerEmail: 'siddhant.bose@example.in',
    specialRequests: 'Ha Long Bay overnight cruise & e-visa guidance',
    paymentPlan: '25% Advance Reserve',
    paymentMethod: 'UPI',
    transactionRef: '435412890110',
  },
];

export function buildTenDemoBookings(): TripBooking[] {
  return DEMO_SPECS.map((spec, index) => {
    const pkg =
      TOUR_PACKAGES.find((p) => p.id === spec.packageId) ?? TOUR_PACKAGES[0];
    const subtotal = pkg.basePricePerPerson * spec.travellers;
    const gstAmount = Math.round(subtotal * 0.05);
    const totalAmount = subtotal + gstAmount;
    const paidAmount =
      spec.paymentPlan === 'Full Payment'
        ? totalAmount
        : Math.round(totalAmount * 0.25);
    const balanceDue = totalAmount - paidAmount;

    return {
      bookingRef: spec.bookingRef,
      createdAt: spec.createdAt,
      destination: spec.destination,
      tripTitle: pkg.title,
      sourceType: spec.sourceType,
      startDate: spec.startDate,
      days: pkg.durationDays,
      nights: pkg.durationNights,
      travellers: spec.travellers,
      stayTier: spec.stayTier,
      transport: spec.transport,
      pickupCity: spec.pickupCity,
      customerName: spec.customerName,
      customerPhone: spec.customerPhone,
      customerEmail: spec.customerEmail,
      specialRequests: spec.specialRequests,
      itinerary: pkg.itinerary,
      addons: [],
      subtotal,
      gstAmount,
      totalAmount,
      paidAmount,
      balanceDue,
      paymentMethod: spec.paymentMethod,
      paymentPlan: spec.paymentPlan,
      paymentStatus:
        spec.paymentPlan === 'Full Payment'
          ? 'Paid in Full'
          : 'Advance Paid (25%)',
      transactionRef: spec.transactionRef,
      paymentVerification: 'UTR Submitted',
      tripStatus: 'Confirmed',
      syncedToSheet: false,
      checklist: [
        {
          id: `chk-demo-${index + 1}-1`,
          label: 'Carry original photo ID (Aadhaar / Driving Licence / Passport)',
          checked: true,
        },
        {
          id: `chk-demo-${index + 1}-2`,
          label: `Confirm ${spec.pickupCity} pickup timing with coordinator`,
          checked: false,
        },
      ],
    };
  });
}

export const DEMO_SHEET_INQUIRIES: CallbackInquiry[] = [
  {
    id: 'INQ-DEMO-01',
    submittedAt: '2026-12-19T06:05:00.000Z',
    name: 'Deepak Gupta',
    phone: '9818223344',
    destination: 'Kashmir & Ladakh',
    travelMonth: 'May 2027',
    source: 'Demo Sync Check',
    syncedToSheet: false,
  },
  {
    id: 'INQ-DEMO-02',
    submittedAt: '2026-12-19T06:06:00.000Z',
    name: 'Meera Sharma',
    phone: '9899112233',
    destination: 'International',
    travelMonth: 'Mar 2027',
    source: 'Demo Sync Check',
    syncedToSheet: false,
  },
];
