// Aggregated from the Sahulat Data Pack. No customer contact details or free-text
// support/review content is shipped to the browser.
export const referenceCounts = {
  bookings: 8073,
  customers: 1200,
  providers: 180,
  payments: 5088,
  availability: 3166,
  reviews: 2274,
  services: 17,
};

export const referenceFiles = [
  { name: 'bookings.csv', rows: 8073, kind: 'Clean records' },
  { name: 'bookings_lookup.xlsx', rows: 60, kind: 'Lookup rows' },
  { name: 'customer_requests.xlsx', rows: 40, kind: 'Support requests' },
  { name: 'customers.csv', rows: 1200, kind: 'Clean records' },
  { name: 'payments.csv', rows: 5088, kind: 'Clean records' },
  { name: 'provider_availability.csv', rows: 3166, kind: 'Clean records' },
  { name: 'providers.csv', rows: 180, kind: 'Clean records' },
  { name: 'providers.json', rows: 180, kind: 'JSON mirror' },
  { name: 'reviews.csv', rows: 2274, kind: 'Clean records' },
  { name: 'services.csv', rows: 17, kind: 'Clean records' },
  { name: 'sahulat_policies_faq.md', rows: 6, kind: 'Help topics' },
  { name: 'bookings_messy.csv', rows: 8133, kind: 'Quality comparison' },
  { name: 'customers_messy.csv', rows: 1225, kind: 'Quality comparison' },
  { name: 'payments_messy.csv', rows: 5088, kind: 'Quality comparison' },
];

export const serviceCategories = [
  { label: 'Home Services', count: 6 },
  { label: 'Bills & Top-ups', count: 4 },
  { label: 'Health', count: 4 },
  { label: 'Education', count: 3 },
];

export const bookingStatuses = [
  { label: 'Completed', count: 4082 },
  { label: 'Pending', count: 1015 },
  { label: 'In Progress', count: 1006 },
  { label: 'Cancelled', count: 991 },
  { label: 'No-show', count: 979 },
];

export const bookingChannels = [
  { label: 'App', count: 4010 },
  { label: 'Web', count: 2049 },
  { label: 'AI Assistant', count: 2014 },
];

export const bookingAreas = [
  { label: 'Korangi', count: 799 },
  { label: 'Gulistan-e-Johar', count: 714 },
  { label: 'DHA', count: 705 },
  { label: 'FB Area', count: 701 },
  { label: 'Lyari', count: 689 },
  { label: 'North Nazimabad', count: 678 },
  { label: 'Malir', count: 675 },
  { label: 'Clifton', count: 652 },
  { label: 'Saddar', count: 645 },
  { label: 'Gulshan-e-Iqbal', count: 645 },
  { label: 'PECHS', count: 587 },
  { label: 'Nazimabad', count: 583 },
];

export const paymentMethods = [
  { label: 'Easypaisa', count: 877 },
  { label: 'Card', count: 862 },
  { label: 'JazzCash', count: 843 },
  { label: 'Cash on Service', count: 839 },
  { label: 'Raast', count: 835 },
  { label: 'Sahulat Wallet', count: 832 },
];

export const providerVerification = [
  { label: 'Verified', count: 141 },
  { label: 'Pending verification', count: 39 },
];

export const customerAreas = [
  { label: 'Korangi', count: 115 },
  { label: 'FB Area', count: 114 },
  { label: 'DHA', count: 105 },
  { label: 'Malir', count: 101 },
  { label: 'Gulistan-e-Johar', count: 101 },
  { label: 'North Nazimabad', count: 100 },
  { label: 'Clifton', count: 99 },
  { label: 'Lyari', count: 99 },
  { label: 'PECHS', count: 94 },
  { label: 'Saddar', count: 94 },
  { label: 'Gulshan-e-Iqbal', count: 92 },
  { label: 'Nazimabad', count: 86 },
];

export const availabilitySlots = [
  { label: '15:00', count: 556 },
  { label: '11:00', count: 533 },
  { label: '09:00', count: 531 },
  { label: '17:00', count: 522 },
  { label: '13:00', count: 515 },
  { label: '19:00', count: 509 },
];

export const reviewRatings = [
  { label: '5 stars', count: 877 },
  { label: '4 stars', count: 669 },
  { label: '3 stars', count: 291 },
  { label: '2 stars', count: 249 },
  { label: '1 star', count: 188 },
];

export const servicePrices = [
  { name: 'AC Repair', category: 'Home Services', min: 2500, max: 6000 },
  { name: 'Electrician', category: 'Home Services', min: 800, max: 3000 },
  { name: 'Plumber', category: 'Home Services', min: 700, max: 2800 },
  { name: 'Deep Cleaning', category: 'Home Services', min: 3000, max: 9000 },
  { name: 'Carpenter', category: 'Home Services', min: 1000, max: 4000 },
  { name: 'Pest Control', category: 'Home Services', min: 2500, max: 7000 },
  { name: 'GP Consultation', category: 'Health', min: 1000, max: 2500 },
  { name: 'Lab Test at Home', category: 'Health', min: 1500, max: 6000 },
  { name: 'Physiotherapy Session', category: 'Health', min: 2000, max: 4500 },
  { name: 'Dental Check-up', category: 'Health', min: 1500, max: 4000 },
  { name: 'Electricity Bill', category: 'Bills & Top-ups', min: 2000, max: 25000 },
  { name: 'Mobile Top-up', category: 'Bills & Top-ups', min: 100, max: 2000 },
  { name: 'Internet Bill', category: 'Bills & Top-ups', min: 2500, max: 6000 },
  { name: 'Gas Bill', category: 'Bills & Top-ups', min: 500, max: 6000 },
  { name: 'Home Tutor (Math)', category: 'Education', min: 3000, max: 12000 },
  { name: 'Quran Tutor', category: 'Education', min: 2500, max: 8000 },
  { name: 'Coding Class', category: 'Education', min: 4000, max: 15000 },
];

export const referenceQuality = [
  { label: 'Bookings', messy: 8133, clean: 8073, removed: 60, note: 'duplicate booking IDs' },
  { label: 'Customers', messy: 1225, clean: 1200, removed: 25, note: 'duplicate customer IDs' },
  { label: 'Payments', messy: 5088, clean: 5088, removed: 0, note: 'duplicate payment IDs' },
];

export const referenceStats = {
  providerAverageRating: 4.08,
  providerAverageExperience: 9.5,
  reviewAverageRating: 3.79,
  paymentVolume: 24804460,
  flaggedPayments: 59,
  busiestSlot: '15:00',
  busiestSlotCount: 556,
};

export const helpTopics = [
  {
    title: 'Refunds',
    items: [
      'Full refund if the provider does not arrive within 60 minutes of the booked slot.',
      'For incomplete work, support can review a partial refund of up to 50% within 48 hours.',
      'Completed and rated bookings are not refundable after 7 days.',
      'Refunds return to the original method within 3–5 working days for Raast or wallets, or within 7 days for cards.',
    ],
  },
  {
    title: 'Cancellations and rescheduling',
    items: [
      'Cancel or reschedule free up to 2 hours before the slot.',
      'Late cancellation fee: PKR 200 for home services; no fee for health or education.',
    ],
  },
  {
    title: 'Pricing',
    items: [
      'The app shows a price range. The provider confirms the final quote before starting.',
      'Providers must not charge above the confirmed quote. Contact support to report a higher charge.',
    ],
  },
  {
    title: 'Payments',
    items: [
      'Pay with Raast, JazzCash, Easypaisa, card, Sahulat Wallet, or cash on service.',
      'If money is deducted but payment fails, it should reverse automatically within 24 hours. Contact support if it does not.',
    ],
  },
  {
    title: 'Safety',
    items: [
      'Providers marked Verified have passed ID checks.',
      'You can request a female provider for home visits when one is available.',
    ],
  },
  {
    title: 'Support',
    items: [
      'The AI assistant is available 24/7. Human support is available from 9am to 9pm.',
      'Urgent safety issues are escalated right away.',
    ],
  },
];
