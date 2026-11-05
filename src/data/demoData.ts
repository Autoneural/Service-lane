import { SavedAddress, VisualKind } from '../types';

export const SAMPLE_CITIES = [
  { city: 'Bengaluru', localities: ['Indiranagar', 'Koramangala', 'Whitefield', 'Jayanagar', 'HSR Layout'], defaultPin: '560038' },
  { city: 'Mumbai', localities: ['Bandra West', 'Powai', 'Andheri West', 'Lower Parel', 'Juhu'], defaultPin: '400050' },
  { city: 'Delhi NCR', localities: ['Saket', 'Vasant Kunj', 'Gurugram DLF Phase 4', 'Noida Sector 62'], defaultPin: '110017' },
  { city: 'Hyderabad', localities: ['Jubilee Hills', 'Banjara Hills', 'Gachibowli', 'Kondapur'], defaultPin: '500033' },
  { city: 'Pune', localities: ['Koregaon Park', 'Baner', 'Kothrud', 'Viman Nagar'], defaultPin: '411001' },
  { city: 'Chennai', localities: ['Adyar', 'Anna Nagar', 'Velachery', 'Besant Nagar'], defaultPin: '600020' },
  { city: 'Kolkata', localities: ['Salt Lake', 'Ballygunge', 'New Town', 'Alipore'], defaultPin: '700064' },
];

export const DEFAULT_SAVED_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-home-1',
    label: 'Home — Indiranagar',
    city: 'Bengaluru',
    locality: 'Indiranagar',
    pinCode: '560038',
    addressLine: 'Flat 402, Palm Grove Residency, 12th Main Road',
    isDefault: true,
  },
  {
    id: 'addr-parents-2',
    label: 'Parents Residence — Jayanagar',
    city: 'Bengaluru',
    locality: 'Jayanagar 4th Block',
    pinCode: '560011',
    addressLine: 'No. 18, 9th Cross, Jayanagar 4th Block',
  },
  {
    id: 'addr-villa-3',
    label: 'Villa — Whitefield',
    city: 'Bengaluru',
    locality: 'Whitefield',
    pinCode: '560066',
    addressLine: 'Villa 14, Greenwood Enclave, Varthur Road',
  },
];

export const TIME_SLOTS = [
  '08:00 AM – 10:00 AM',
  '10:00 AM – 12:00 PM',
  '12:00 PM – 02:00 PM',
  '02:00 PM – 04:00 PM',
  '04:00 PM – 06:00 PM',
  '06:00 PM – 08:00 PM',
];

export const PAINT_BRANDS = [
  { name: 'Asian Paints', finishes: 'Royale Luxury, Tractor Emulsion, Apex Ultima' },
  { name: 'Berger Paints', finishes: 'Silk Glamor, Easy Clean, WeatherCoat' },
  { name: 'Dulux', finishes: 'Velvet Touch, SuperClean, Weathershield' },
  { name: 'Need Recommendation During Site Survey', finishes: 'Compare brands after wall inspection' },
];

export const CUSTOM_CLEANING_OPTIONS = [
  'Complete deep cleaning',
  'Floor cleaning',
  'Kitchen deep cleaning',
  'Bathroom deep cleaning',
  'Sofa cleaning',
  'Carpet cleaning',
  'Mattress cleaning',
  'Glass and window cleaning',
  'Balcony and outdoor cleaning',
  'Post-construction cleaning',
  'Move-in cleaning',
  'Move-out cleaning',
  'Disinfection',
  'Other custom requirements',
];

export const PROPERTY_TYPES = [
  'Apartment',
  'Independent house',
  'Bungalow',
  'Villa',
  'Duplex',
  'Multi-floor building',
  'Commercial property',
  'Other',
];

export const CONSTRUCTION_PROJECT_TYPES = [
  'New Home Construction',
  'Residential Construction',
  'Home Extension',
  'Structural and Civil Repairs',
  'Complete Home Renovation',
  'Kitchen Renovation',
  'Bathroom Renovation',
  'Flooring and Tiling',
  'Brickwork and Plastering',
  'Roof and Terrace Work',
  'Waterproofing',
  'Interior Fit-outs',
  'Painting and Finishing',
  'Property Improvement Projects',
];

export const CONSTRUCTION_BUDGET_RANGES = [
  'Under ₹2 Lakhs (Targeted Repair / Upgrade)',
  '₹2 Lakhs – ₹5 Lakhs',
  '₹5 Lakhs – ₹15 Lakhs',
  '₹15 Lakhs – ₹35 Lakhs',
  '₹35 Lakhs – ₹75 Lakhs',
  'Above ₹75 Lakhs (Full Build / Major Renovation)',
  'Not decided yet — need guidance after site visit',
];

export const SAMPLE_TESTIMONIALS = [
  {
    id: 'demo-rev-1',
    name: 'Ananya Deshmukh',
    context: 'Sample Demo Feedback · 3 BHK Deep Cleaning, Pune',
    quote:
      'Being able to compare standard room packages alongside a custom bungalow quote flow made it easy to plan what our family home actually needed.',
  },
  {
    id: 'demo-rev-2',
    name: 'Rajeshwar Nair',
    context: 'Sample Demo Feedback · AC Servicing & Electrical, Bengaluru',
    quote:
      'Clear separation between fixed servicing estimates and diagnostic repair visits meant there were no surprises before scheduling.',
  },
  {
    id: 'demo-rev-3',
    name: 'Meera & Karthik Iyer',
    context: 'Sample Demo Feedback · Kitchen Renovation Assessment, Chennai',
    quote:
      'Uploading photos of our older kitchen layout and scheduling a structured site visit helped us align scope and timelines before committing.',
  },
];

export const HOME_FAQS = [
  {
    question: 'How do I book a standard home service on ServiceLane?',
    answer:
      'Browse a category or search for the exact service you need, choose your package, quantity, location, date, and preferred time slot, add it to your cart, and confirm through the checkout screen.',
  },
  {
    question: 'How do custom cleaning quotations work for large properties?',
    answer:
      'For independent houses, bungalows, villas, multi-floor properties, or post-construction sites, open our Custom Cleaning workflow, share your property dimensions and cleaning checklist, and upload photographs. Our team reviews your submission and schedules a site visit if needed before sharing a tailored quotation.',
  },
  {
    question: 'Which payment options are supported?',
    answer:
      'Our frontend checkout demonstrates UPI, Card, and Cash after service payment selections. In this prototype, no real payment is processed until a live payment gateway is integrated.',
  },
  {
    question: 'How are construction and renovation quotations prepared?',
    answer:
      'Construction and renovation work is never flat-priced automatically. After you submit your Free Project Assessment with photos or floor plans, our project coordinators review scope and arrange an on-site assessment to issue an itemised quotation.',
  },
  {
    question: 'How can I reschedule or cancel a booking?',
    answer:
      'Visit My Bookings inside your Customer Dashboard to view submitted bookings, update status, or request a cancellation or reschedule.',
  },
  {
    question: 'How do I contact ServiceLane support?',
    answer:
      'Use the Contact Us page or the Support tab inside your Customer Account to submit an inquiry. Editable placeholder phone and email details are also listed in the footer.',
  },
];

export interface DemoProjectShowcase {
  id: string;
  label: string;
  title: string;
  scope: string;
  beforeSummary: string;
  afterSummary: string;
  visual: VisualKind;
}

export const CONSTRUCTION_DEMO_PROJECTS: DemoProjectShowcase[] = [
  {
    id: 'demo-proj-kitchen',
    label: 'Demonstration Project · Kitchen Renovation',
    title: 'Open-Layout Stone & Oak Kitchen Remodel',
    scope: 'Civil re-piping, backsplash tiling, stone countertop fabrication, cabinetry fit-out, and lighting upgrade.',
    beforeSummary: 'Dated tiled counter with constrained utility flow, leaking under-sink traps, and uneven wall plaster.',
    afterSummary: 'Re-levelled floor, concealed plumbing points, monolithic quartz island, warm modular carpentry, and task lighting.',
    visual: 'photo-construction',
  },
  {
    id: 'demo-proj-villa',
    label: 'Demonstration Project · Complete Home Refresh',
    title: 'Multi-Floor Residence Flooring, Paint & Waterproofing',
    scope: 'Terrace waterproofing, interior wall putty & emulsion painting, marble polishing, and electrical panel upgrade.',
    beforeSummary: 'Monsoon damp patches near terrace ceiling, dull stone flooring, and outdated switchboards across two floors.',
    afterSummary: 'Treated damp walls with waterproof coat, freshly painted matte finishes, restored marble sheen, and modular panels.',
    visual: 'photo-painting',
  },
  {
    id: 'demo-proj-living',
    label: 'Demonstration Project · Interior Fit-out & Lighting',
    title: 'Living & Dining Electrical, Paneling & Finishing Upgrade',
    scope: 'Concealed conduit wiring, decorative slatted wood wall paneling, recessed LED lighting, and ceiling repainting.',
    beforeSummary: 'Exposed surface cables, mismatched wall fixtures, and limited socket outlets in living zones.',
    afterSummary: 'Flush modular switches, warm linear architectural lighting, timber wall accent panel, and balanced room brightness.',
    visual: 'photo-electrician',
  },
];

export const CUSTOM_CLEANING_SHOWCASE = [
  {
    id: 'cc-villa',
    title: 'Bungalows & Independent Villas',
    subtitle: 'Demonstration visual · Multi-zone marble, glass & upholstery scope',
    beforeNote: 'Dust accumulation across double-height glass, balconies, outdoor pathways, and multiple bedrooms.',
    afterNote: 'Room-by-room machine floor scrubbing, window descaling, sofa extraction, and sanitised living zones.',
    visual: 'photo-villa' as VisualKind,
  },
  {
    id: 'cc-post-construction',
    title: 'Post-Construction & Move-In Cleaning',
    subtitle: 'Demonstration visual · Paint specks, cement dust & deep cabinet degreasing',
    beforeNote: 'Fine civil dust settled inside modular cabinets, window channels, light fittings, and freshly laid tiles.',
    afterNote: 'Detailed vacuuming, residue-safe tile cleaning, mirror & glass polishing, and ready-to-occupy handover.',
    visual: 'photo-cleaning' as VisualKind,
  },
];
