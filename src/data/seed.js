// Fake demo data. Every date is relative to "today" so the demo never shows past dates.
import { addDays } from '../lib/util.js';

export const DEMO_PASSWORD = 'demo1234';

export const SERVICES = [
  { id: 'rooms', title: 'Book a room', desc: 'Make space to come together.', to: '/rooms', icon: 'door', fee: 'Fee' },
  { id: 'classes', title: 'Explore Classes', desc: 'Find your next learning opportunity.', to: '/classes', icon: 'book', fee: 'Free & fee' },
  { id: 'transport', title: 'Shuttles & Rides', desc: 'Explore transportation options.', to: '/transport', icon: 'bus', fee: 'Free & fee' },
  { id: 'care', title: 'Home Care Services', desc: 'Explore support at home.', to: '/care', icon: 'house', fee: 'Fee' },
  { id: 'donate', title: 'Donations', desc: 'Give to your community.', to: '/donate', icon: 'heart', fee: 'Optional' },
  { id: 'packages', title: 'Packages', desc: 'Take a look at available packages.', to: '/packages', icon: 'package', fee: 'Free & fee' },
  { id: 'volunteer', title: 'Volunteer', desc: 'Teach, drive or offer care.', to: '/volunteer', icon: 'hand', fee: 'Free' },
];

export const ROOMS = [
  {
    id: 'meeting', name: 'Meeting room', capacity: 12,
    desc: 'A little space to come together. Bright and quiet, with one large table and a wall screen.',
    amenities: ['Table seating for 12', 'Wall screen with HDMI', 'Whiteboard', 'Wi-Fi'],
    suggested: ['Team meetings', 'Workshops', 'Support groups', 'Small memorial gatherings'],
  },
  {
    id: 'hall', name: 'Community hall', capacity: 80,
    desc: 'Our largest space, with a stage area, round tables and a small kitchen for caterers.',
    amenities: ['Round tables for 80', 'Stage area', 'Kitchenette', 'Step-free entrance'],
    suggested: ['Weddings and receptions', 'Funerals and memorials', 'Community celebrations', 'Fundraisers'],
  },
  {
    id: 'activity', name: 'Activity room', capacity: 24,
    desc: 'An open, flexible room with movable tables, a sink and plenty of floor space.',
    amenities: ['Movable tables', 'Sink', 'Storage cabinets', 'Wi-Fi'],
    suggested: ['Birthday parties', 'Baby and bridal showers', 'Craft nights', 'Family reunions'],
  },
  {
    id: 'quiet', name: 'Quiet room', capacity: 4,
    desc: 'A small, soundproofed room for private conversations.',
    amenities: ['Soft seating for 4', 'Soundproofing', 'Wi-Fi'],
    suggested: ['Interviews', 'Study sessions', 'Private family meetings'],
  },
];

export const ROOM_HOURS = { open: 8 * 60, close: 21 * 60 };

export const CATERING = [
  { id: 'tea', name: 'Tea & coffee service', unit: 'per guest', desc: 'Cups and service included' },
  { id: 'lunch', name: 'Sandwich lunch', unit: 'per guest', desc: 'Assorted sandwiches, chips and fruit' },
  { id: 'platter', name: 'Fruit & pastry platter', unit: 'per platter', desc: 'Serves about 10 guests' },
];
export const CATERING_LEAD_DAYS = 3; // demo value: catering needs 3 days' notice

export const CLEANING = [
  { id: 'standard', name: 'Standard cleaning', desc: 'Post-event floors, tables and waste removal' },
  { id: 'self', name: 'Self-clean', desc: 'Leave the room as you found it.' },
];

export const EQUIPMENT = [
  { id: 'projector', name: 'Projector', desc: '1 unit · HDMI cable and screen included', stock: 1 },
  { id: 'speaker', name: 'Portable speaker', desc: 'Available for the full reservation', stock: 2 },
  { id: 'tables', name: 'Extra folding tables', desc: 'Set of 5 tables', stock: 2 },
];

export const CARE_SERVICES = [
  { id: 'companionship', name: 'Companionship', desc: 'Conversation, games, reading together or a short walk.', access: 'Caregivers can assist with walkers and wheelchairs.' },
  { id: 'meals', name: 'Meal prep', desc: 'Simple meals prepared in your kitchen, with your dietary needs in mind.', access: 'Tell us about allergies and texture-modified diets.' },
  { id: 'household', name: 'Light household tasks', desc: 'Laundry, tidying, dishes and taking out trash.', access: 'No heavy lifting over 25 lb.' },
  { id: 'errands', name: 'Errands & appointments', desc: 'Help with shopping or getting ready for an appointment.', access: 'Pair with a ride in the Care + Transport package.' },
];

export const CAREGIVERS = [
  { id: 'robin', name: 'Robin Davis', phone: '(515) 555-0141', langs: 'English, Spanish', bio: 'Former CNA, 6 years with BCS.' },
  { id: 'jordan', name: 'Jordan Lee', phone: '(515) 555-0172', langs: 'English', bio: 'Retired teacher who loves board games.' },
  { id: 'casey', name: 'Casey Taylor', phone: '(515) 555-0118', langs: 'English, ASL', bio: 'First aid & CPR certified.' },
];

export const SHUTTLE_STOPS = ['Community Center', 'Oak Street & 3rd', 'Central Library', 'Community Health Clinic', 'Fresh Market', 'Riverside Apartments'];
export const SHUTTLE_TIMES = [9, 10, 11, 12, 13, 14, 15, 16].map((h) => h * 60);
export const SHUTTLE_SEATS = 12;

export const PACKAGES = [
  { id: 'room-shuttle', name: 'Room + Shuttle', tag: 'Meeting room · round trip', desc: 'Reserve the meeting room for two hours and bring your group on the free neighborhood shuttle.', source: 'Figma' },
  { id: 'classes-shuttle', name: 'Classes + Shuttle', tag: 'Any class · round trip', desc: 'Enroll in a class and get a free shuttle seat there and back.', source: 'Figma' },
  { id: 'event', name: 'Event package', tag: 'Venue + equipment + catering', desc: 'Book a venue for your event with equipment and catering add-ons in one checkout.', source: 'WBS 5.1' },
  { id: 'care-transport', name: 'Care + Transport', tag: 'Home care · linked ride', desc: 'A home care visit plus an on-demand ride timed to your appointment.', source: 'WBS 5.2' },
];

// Fees live in state so admins can edit them and every screen shows the same price.
export const DEFAULT_FEES = {
  room: { meeting: 15, hall: 40, activity: 25, quiet: 10 },
  catering: { tea: 4, lunch: 9, platter: 24 },
  cleaning: { standard: 20, self: 0 },
  equipment: { projector: 15, speaker: 10, tables: 12 },
  class: { spanish: 0, crafts: 5, painting: 8, knitting: 3 },
  rideFare: 4,
  caregiverRate: 18,
};

const nextWeekday = (dow, minOffset = 1) => {
  for (let i = minOffset; i < minOffset + 8; i++) {
    const iso = addDays(i);
    const [y, m, d] = iso.split('-').map(Number);
    if (new Date(y, m - 1, d).getDay() === dow) return iso;
  }
  return addDays(minOffset);
};

export function makeClasses() {
  return [
    {
      id: 'spanish', name: 'Everyday Spanish', topic: 'Language', level: 'Beginner', capacity: 12, enrolled: 6,
      date: nextWeekday(6), start: 10 * 60, hours: 1.5, location: 'Activity room', instructor: 'Elena Ruiz',
      desc: 'A friendly first step into conversational Spanish: greetings, shopping and getting around town.',
      bring: 'A notebook and pen.',
    },
    {
      id: 'crafts', name: 'Arts and crafts', topic: 'Arts', level: 'All levels', capacity: 16, enrolled: 8,
      date: nextWeekday(6), start: 13 * 60, hours: 2, location: 'Activity room', instructor: 'Marcus Webb',
      desc: 'Seasonal crafts with paper, fabric and found materials. The fee covers materials.',
      bring: 'Clothes you don’t mind getting messy.',
    },
    {
      id: 'painting', name: 'Intro to painting', topic: 'Painting', level: 'Beginner', capacity: 12, enrolled: 4,
      date: nextWeekday(6), start: 15 * 60, hours: 2, location: 'Community hall', instructor: 'Priya Shah',
      desc: 'Learn color mixing and brush basics, and finish a small acrylic landscape. The fee covers canvas and paint.',
      bring: 'Nothing — all supplies provided.',
    },
    {
      id: 'knitting', name: 'Knitting circle', topic: 'Arts', level: 'All levels', capacity: 8, enrolled: 8,
      date: nextWeekday(2), start: 18 * 60, hours: 1.5, location: 'Quiet room', instructor: 'Dottie Klein',
      desc: 'Knit and chat. Yarn and needles included in the fee. This session is full — join the waitlist.',
      bring: 'Your current project, if you have one.',
    },
  ];
}

export function makeUsers() {
  return [
    { id: 'u-client', role: 'client', name: 'Maria Lopez', email: 'client@bcs.demo', phone: '(515) 555-0190', password: DEMO_PASSWORD, address: '24 Oak Street, Ames, IA' },
    { id: 'u-donor', role: 'donor', name: 'Alex Morgan', email: 'donor@bcs.demo', phone: '(515) 555-0133', password: DEMO_PASSWORD },
    { id: 'u-vol', role: 'volunteer', name: 'Sam Patel', email: 'volunteer@bcs.demo', phone: '(515) 555-0164', password: DEMO_PASSWORD },
    { id: 'u-staff', role: 'staff', name: 'Taylor Brooks', email: 'staff@bcs.demo', phone: '(515) 555-0101', password: DEMO_PASSWORD },
    { id: 'u-admin', role: 'admin', name: 'Jamie Chen', email: 'admin@bcs.demo', phone: '(515) 555-0100', password: DEMO_PASSWORD },
  ];
}

export function makeBookings() {
  const d1 = addDays(-20), d2 = addDays(-6), d3 = addDays(5), d4 = addDays(9);
  const pay = { last4: '4242' };
  return [
    {
      ref: 'BCS-T261112-004', type: 'ride', userId: 'u-client', title: 'On-demand ride', date: d1, start: 9 * 60 + 30, status: 'Completed',
      rows: [['Pickup', '24 Oak Street'], ['Destination', 'Community Health Clinic'], ['Passengers', '1']],
      items: [{ label: 'On-demand ride · 1 rider × $4', amount: 4 }], total: 4, payment: pay, createdAt: d1,
      meta: { pickup: '24 Oak Street', destination: 'Community Health Clinic', riders: 1 },
    },
    {
      ref: 'BCS-H261126-011', type: 'care', userId: 'u-client', title: 'Home care visit', date: d2, start: 10 * 60, status: 'Completed',
      rows: [['Caregiver', 'Robin Davis'], ['Services', 'Companionship, Meal prep'], ['Length', '2 hours']],
      items: [{ label: 'Home care · 2 hours × $18', amount: 36 }], total: 36, payment: pay, createdAt: addDays(-9),
      meta: { caregiverId: 'robin', hours: 2, tasks: ['companionship', 'meals'] }, visitNote: 'Made soup together and took a short walk. Maria was in good spirits.',
    },
    {
      ref: 'BCS-H261207-019', type: 'care', userId: 'u-client', title: 'Home care visit', date: d3, start: 14 * 60, status: 'Confirmed',
      rows: [['Caregiver', 'Jordan Lee'], ['Services', 'Light household tasks'], ['Length', '2 hours']],
      items: [{ label: 'Home care · 2 hours × $18', amount: 36 }], total: 36, payment: pay, createdAt: addDays(-1),
      meta: { caregiverId: 'jordan', hours: 2, tasks: ['household'] },
    },
    {
      ref: 'BCS-R261211-007', type: 'room', userId: 'u-donor', title: 'Community hall', date: d4, start: 17 * 60, status: 'Confirmed',
      rows: [['Room', 'Community hall'], ['Guests', '60'], ['Event', 'Fundraiser dinner']],
      items: [{ label: 'Community hall · 4 hours × $40', amount: 160 }, { label: 'Projector · 1 rental', amount: 15 }],
      total: 175, payment: pay, createdAt: addDays(-3),
      meta: { roomId: 'hall', hours: 4, guests: 60, equipment: ['projector'] },
    },
  ];
}

export function makeDonations() {
  const y = new Date().getFullYear();
  return [
    { ref: 'BCS-D250415-003', userId: 'u-donor', amount: 25, date: `${y - 1}-04-15`, frequency: 'one-time', fund: 'Where it’s needed most', status: 'Paid', last4: '4242' },
    { ref: 'BCS-D251120-017', userId: 'u-donor', amount: 50, date: `${y - 1}-11-20`, frequency: 'one-time', fund: 'Shuttles & rides', status: 'Paid', last4: '4242' },
    { ref: 'BCS-D260310-008', userId: 'u-donor', amount: 75, date: `${y}-03-10`, frequency: 'one-time', fund: 'Home care', status: 'Paid', last4: '4242' },
    { ref: 'BCS-D260901-022', userId: 'u-donor', amount: 50, date: `${y}-09-01`, frequency: 'one-time', fund: 'Where it’s needed most', status: 'Paid', last4: '4242' },
  ];
}

export function makeVolunteerApps() {
  return [
    {
      ref: 'BCS-V261020-005', role: 'driver', userId: 'u-vol', name: 'Sam Patel', email: 'volunteer@bcs.demo', phone: '(515) 555-0164',
      status: 'Approved', date: addDays(-40), details: [['Licence', 'Class D · expires 2029'], ['Vehicle', 'Minivan · 6 seats'], ['Insurance', 'Confirmed']],
    },
    {
      ref: 'BCS-V261128-014', role: 'teach', userId: null, name: 'Lena Ortiz', email: 'lena@example.com', phone: '(515) 555-0177',
      status: 'Pending review', date: addDays(-3), details: [['Class', 'Guitar for beginners (new)'], ['Availability', 'Weekday evenings'], ['Qualifications', '10 years teaching music']],
    },
  ];
}

export function makeAssignments() {
  return [
    { id: 'a1', volunteerId: 'u-vol', kind: 'Ride', title: 'Drive: Oak Street → Health Clinic', date: addDays(3), start: 9 * 60, place: '24 Oak Street', status: 'Scheduled' },
    { id: 'a2', volunteerId: 'u-vol', kind: 'Shuttle', title: 'Neighborhood loop shuttle (morning)', date: addDays(8), start: 9 * 60, place: 'Community Center', status: 'Scheduled' },
    { id: 'a3', volunteerId: 'u-vol', kind: 'Ride', title: 'Drive: Riverside Apts → Fresh Market', date: addDays(-4), start: 13 * 60, place: 'Riverside Apartments', status: 'Completed' },
  ];
}

export function makeShuttleLoad() {
  // Seats already taken, keyed by `${date}|${minutes}`. The noon run tomorrow is full.
  return { [`${addDays(1)}|${12 * 60}`]: 12, [`${addDays(1)}|${10 * 60}`]: 5, [`${addDays(2)}|${9 * 60}`]: 8 };
}
