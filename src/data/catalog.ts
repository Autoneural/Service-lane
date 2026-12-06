import { BookingModel, CategorySlug, ServiceCategory, ServiceItem, Subcategory, VisualKind } from '../types';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

interface RawServiceDef {
  name: string;
  bookingModel?: BookingModel;
  demoPrice?: number;
  priceLabel?: string;
  durationEstimate?: string;
  popular?: boolean;
  supportsBrandSelection?: boolean;
  shortDescription?: string;
  inclusions?: string[];
}

function buildSubcategory(
  categorySlug: CategorySlug,
  visual: VisualKind,
  id: string,
  name: string,
  description: string,
  defaultModel: BookingModel,
  defaultDemoPrice: number | undefined,
  defaultDuration: string,
  items: (string | RawServiceDef)[],
  supportsBrandSelection = false,
): Subcategory {
  const services: ServiceItem[] = items.map((entry, idx) => {
    const raw: RawServiceDef = typeof entry === 'string' ? { name: entry } : entry;
    const model = raw.bookingModel ?? defaultModel;
    const demoPrice = model === 'quote' ? undefined : (raw.demoPrice ?? defaultDemoPrice);
    const formattedPrice = demoPrice !== undefined ? demoPrice.toLocaleString('en-IN') : '';
    const defaultPriceLabel =
      model === 'quote'
        ? 'Quote on visit'
        : model === 'diagnostic'
          ? demoPrice
            ? `Inspection ₹${formattedPrice}`
            : 'Quote on inspection'
          : model === 'subscription'
            ? demoPrice
              ? `From ₹${formattedPrice} / visit`
              : 'Flexible plan'
            : demoPrice
              ? `₹${formattedPrice}`
              : 'Price on visit';

    const slug = `${slugify(categorySlug)}-${slugify(id)}-${slugify(raw.name)}`;
    return {
      id: `${categorySlug}-${id}-${idx + 1}`,
      slug,
      name: raw.name,
      categorySlug,
      subcategoryId: id,
      subcategoryName: name,
      shortDescription:
        raw.shortDescription ??
        `${raw.name} under ${name} with clear scope confirmation before work begins.`,
      bookingModel: model,
      demoPrice,
      priceLabel: raw.priceLabel ?? defaultPriceLabel,
      durationEstimate: raw.durationEstimate ?? defaultDuration,
      popular: raw.popular ?? false,
      supportsBrandSelection: raw.supportsBrandSelection ?? supportsBrandSelection,
      inclusions:
        raw.inclusions ??
        (model === 'diagnostic'
          ? [
              'On-site technician inspection and fault diagnosis',
              'Transparent scope and parts estimate shared prior to repair',
              'Post-service functional test with customer walkthrough',
            ]
          : model === 'subscription'
            ? [
                'Configurable visit duration and preferred time windows',
                'Flexible one-time or recurring weekly schedule selection',
                'Clear task checklist agreed prior to arrival',
              ]
            : model === 'quote'
              ? [
                  'Requirement review based on property details and shared media',
                  'Site visit assessment scheduled when required',
                  'Itemised project quotation prepared for customer approval',
                ]
              : [
                  'Standard tools and service preparation for the listed scope',
                  'Clean work-area practices during and after execution',
                  'Scope review with customer before starting',
                ]),
      visual,
    };
  });

  return { id, name, description, services };
}

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    slug: 'appliance-repair',
    name: 'AC & Appliance Repair',
    shortName: 'AC & Appliance',
    description:
      'Air conditioners, washing machines, refrigerators, RO purifiers, geysers, microwaves, chimneys, and home electronics.',
    heroTitle: 'AC & Home Appliance Repair',
    heroSubtitle:
      'Seasonal AC servicing, precision leak diagnostics, and structured repair visits across major home appliances.',
    visual: 'photo-ac',
    consultationNote:
      'Diagnostic & repair visits include an inspection check-up. Repair labour and replacement parts are confirmed on-site before work proceeds.',
    processSteps: [
      { title: 'Select Appliance & Issue', detail: 'Choose standard servicing or diagnostic check-up for your appliance.' },
      { title: 'Pick a Convenient Slot', detail: 'Choose your location, preferred date, and arrival window.' },
      { title: 'On-Site Inspection & Scope', detail: 'Technician evaluates the appliance and shares applicable rate card or part costs.' },
      { title: 'Execution & Testing', detail: 'Service or repair is completed with a post-service performance check.' },
    ],
    faqs: [
      {
        question: 'How does the diagnostic fee work for appliance repairs?',
        answer:
          'For complex appliance repairs, you book an inspection visit first. After diagnosing the fault, the technician shares the estimated repair and spare-part cost before you approve any repair work.',
      },
      {
        question: 'Are spare parts included in the inspection fee?',
        answer:
          'No. The listed fee covers inspection and fault diagnosis. Any replacement components are quoted separately on-site before work begins.',
      },
    ],
    subcategories: [
      buildSubcategory(
        'appliance-repair',
        'photo-ac',
        'air-conditioner',
        'Air Conditioner Services',
        'Foam-jet & power-jet servicing, cooling inspection, gas refilling, and AC installation/uninstallation.',
        'fixed',
        499,
        '45–90 mins',
        [
          { name: 'Foam-jet AC servicing', demoPrice: 499, popular: true, shortDescription: 'Deep foam-jet coil, fin, and filter wash for split or window units.' },
          { name: 'Power-jet AC servicing', demoPrice: 429 },
          { name: 'AC filter cleaning', demoPrice: 219 },
          { name: 'Split AC servicing', demoPrice: 449 },
          { name: 'Window AC servicing', demoPrice: 389 },
          { name: 'Low-cooling inspection', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'AC noise troubleshooting', bookingModel: 'diagnostic', demoPrice: 199 },
          { name: 'Water leakage resolution', bookingModel: 'diagnostic', demoPrice: 299 },
          { name: 'AC PCB repair', bookingModel: 'diagnostic', demoPrice: 299 },
          { name: 'Nitrogen leak testing', bookingModel: 'diagnostic', demoPrice: 299 },
          { name: 'Refrigerant leak fixing', bookingModel: 'diagnostic', demoPrice: 349 },
          { name: 'Brazing and gas refill', bookingModel: 'diagnostic', demoPrice: 349 },
          { name: 'Post-service pressure checking', demoPrice: 249 },
          { name: 'Split AC installation and uninstallation', demoPrice: 1499 },
          { name: 'Window AC installation and uninstallation', demoPrice: 799 },
        ],
      ),
      buildSubcategory(
        'appliance-repair',
        'photo-ac',
        'washing-machine',
        'Washing Machine Services',
        'Diagnostic check-ups, drum & drainage repairs, and inlet/outlet connections.',
        'diagnostic',
        199,
        '45–60 mins',
        [
          { name: 'Semi-automatic washing machine check-up', demoPrice: 149 },
          { name: 'Top-load washing machine check-up', demoPrice: 199, popular: true, shortDescription: 'Comprehensive diagnostic visit for spin, drainage, and wash cycle faults.' },
          { name: 'Front-load washing machine check-up', demoPrice: 249 },
          { name: 'Drum repair', demoPrice: 299 },
          { name: 'Drainage repair', demoPrice: 199 },
          { name: 'Inlet and outlet setup', bookingModel: 'fixed', demoPrice: 349 },
        ],
      ),
      buildSubcategory(
        'appliance-repair',
        'photo-ac',
        'refrigerator',
        'Refrigerator Services',
        'Single-door, double-door, and side-by-side fridge diagnostics, thermostat, compressor, and door-seal repairs.',
        'diagnostic',
        199,
        '45–60 mins',
        [
          { name: 'Single-door refrigerator repair', demoPrice: 149 },
          { name: 'Double-door refrigerator repair', demoPrice: 199 },
          { name: 'Side-by-side refrigerator repair', demoPrice: 249 },
          { name: 'Cooling failure diagnosis', demoPrice: 199 },
          { name: 'Thermostat repair', demoPrice: 199 },
          { name: 'Compressor repair', demoPrice: 249 },
          { name: 'Door-seal repair', demoPrice: 149 },
          { name: 'Video consultation', demoPrice: 99, durationEstimate: '20 mins' },
        ],
      ),
      buildSubcategory(
        'appliance-repair',
        'photo-ac',
        'cooler-air-purifier',
        'Cooler & Air Purifier Services',
        'Seasonal cooler servicing, pump/motor fixes, cooling pad swaps, and air purifier maintenance.',
        'fixed',
        349,
        '45 mins',
        [
          { name: 'Air cooler servicing', demoPrice: 349 },
          { name: 'Cooler pump and motor repair', bookingModel: 'diagnostic', demoPrice: 149 },
          { name: 'Cooling pad replacement', demoPrice: 299 },
          { name: 'Air purifier filter servicing', demoPrice: 249 },
          { name: 'Sensor servicing', bookingModel: 'diagnostic', demoPrice: 199 },
        ],
      ),
      buildSubcategory(
        'appliance-repair',
        'photo-ac',
        'water-purifier-ro',
        'Water Purifier / RO',
        'RO repair check-ups, filter replacement, wall-mounted or under-counter installation, and uninstallation.',
        'diagnostic',
        199,
        '45–60 mins',
        [
          { name: 'RO repair check-up', demoPrice: 199 },
          { name: 'Filter check-up', demoPrice: 149 },
          { name: 'Complete filter replacement', bookingModel: 'fixed', demoPrice: 449 },
          { name: 'Wall-mounted RO installation', bookingModel: 'fixed', demoPrice: 449 },
          { name: 'Under-counter RO installation', bookingModel: 'fixed', demoPrice: 599 },
          { name: 'RO uninstallation', bookingModel: 'fixed', demoPrice: 249 },
        ],
      ),
      buildSubcategory(
        'appliance-repair',
        'photo-ac',
        'geyser',
        'Geyser Services',
        'Instant and storage geyser diagnostics, heating elements, thermostats, and mounting.',
        'diagnostic',
        199,
        '45–60 mins',
        [
          { name: 'Instant geyser check-up', demoPrice: 149 },
          { name: 'Storage geyser check-up', demoPrice: 199 },
          { name: 'Heating element repair', demoPrice: 249 },
          { name: 'Thermostat repair', demoPrice: 199 },
          { name: 'Geyser installation and uninstallation', bookingModel: 'fixed', demoPrice: 499 },
        ],
      ),
      buildSubcategory(
        'appliance-repair',
        'photo-ac',
        'microwave',
        'Microwave Services',
        'Solo, grill, and convection microwave repair including magnetron and touchpad faults.',
        'diagnostic',
        199,
        '45 mins',
        [
          { name: 'Solo microwave repair', demoPrice: 149 },
          { name: 'Grill microwave repair', demoPrice: 199 },
          { name: 'Convection microwave repair', demoPrice: 249 },
          { name: 'Magnetron repair', demoPrice: 249 },
          { name: 'Touchpad repair', demoPrice: 199 },
        ],
      ),
      buildSubcategory(
        'appliance-repair',
        'photo-ac',
        'chimney-hob-stove',
        'Chimney, Hob & Gas Stove',
        'Deep chimney servicing, suction/motor fixes, built-in hob care, burner and auto-ignition repairs.',
        'fixed',
        449,
        '60 mins',
        [
          { name: 'Deep chimney servicing', demoPrice: 599 },
          { name: 'Suction and motor repair', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Built-in hob maintenance', demoPrice: 399 },
          { name: 'Burner servicing', demoPrice: 249 },
          { name: 'Auto-ignition repair', bookingModel: 'diagnostic', demoPrice: 199 },
          { name: 'Leakage repair', bookingModel: 'diagnostic', demoPrice: 249 },
        ],
      ),
      buildSubcategory(
        'appliance-repair',
        'photo-ac',
        'consumer-electronics',
        'Consumer Electronics',
        'LED/LCD/Smart TV check-ups, wall mounting, laptop diagnostics, mixer grinders, and room heaters.',
        'diagnostic',
        199,
        '45–60 mins',
        [
          { name: 'LED TV check-up', demoPrice: 199 },
          { name: 'LCD TV check-up', demoPrice: 199 },
          { name: 'Smart TV check-up', demoPrice: 249 },
          { name: 'Display troubleshooting', demoPrice: 249 },
          { name: 'Audio troubleshooting', demoPrice: 199 },
          { name: 'TV wall mounting and unmounting', bookingModel: 'fixed', demoPrice: 449 },
          { name: 'Laptop hardware and software diagnostics', demoPrice: 249 },
          { name: 'Mixer grinder repair', demoPrice: 149 },
          { name: 'Room heater repair', demoPrice: 149 },
        ],
      ),
    ],
  },

  {
    slug: 'cleaning-pest',
    name: 'Home Cleaning & Pest Control',
    shortName: 'Cleaning',
    description:
      'Full home deep cleaning, bathroom & kitchen cleaning, sofa & carpet shampooing, marble polishing, and targeted pest control.',
    heroTitle: 'Home Cleaning & Pest Control',
    heroSubtitle:
      'Thorough room-by-room cleaning packages, upholstery care, and structured pest management — plus custom quotations for large homes and bungalows.',
    visual: 'photo-cleaning',
    processSteps: [
      { title: 'Pick Package or Custom Quote', detail: 'Book standard packages directly or request a custom quotation for large properties.' },
      { title: 'Choose Date & Time Window', detail: 'Schedule a convenient arrival window with optional recurring plans.' },
      { title: 'Structured Surface Care', detail: 'Room-wise dusting, scrubbing, degreasing, or upholstery shampooing.' },
      { title: 'Final Walkthrough', detail: 'Inspect cleaned zones before sign-off.' },
    ],
    faqs: [
      {
        question: 'When should I use Custom Cleaning instead of a standard package?',
        answer:
          'For independent houses, bungalows, villas, multi-floor buildings, post-construction sites, or properties uncleaned for several months, use our Custom Cleaning flow to upload photos and receive a tailored quotation.',
      },
      {
        question: 'Can I book recurring bathroom cleaning?',
        answer:
          'Yes. Weekly bathroom cleaning subscriptions let you configure frequency, visit count, and preferred day/time slots.',
      },
    ],
    subcategories: [
      buildSubcategory(
        'cleaning-pest',
        'photo-cleaning',
        'full-home-cleaning',
        'Full Home Cleaning',
        'Apartment, multi-BHK, and bungalow deep cleaning including machine floor scrubbing and wall/ceiling dusting.',
        'fixed',
        2999,
        '3–6 hours',
        [
          { name: 'Furnished apartment deep cleaning', demoPrice: 3499, popular: true, shortDescription: 'Complete deep cleaning across living areas, bedrooms, kitchen, bathrooms, and floors.' },
          { name: 'Unfurnished apartment deep cleaning', demoPrice: 2749 },
          { name: '1 BHK cleaning', demoPrice: 2699 },
          { name: '2 BHK cleaning', demoPrice: 3399 },
          { name: '3 BHK cleaning', demoPrice: 4199 },
          { name: '4 BHK and larger home cleaning', bookingModel: 'quote' },
          { name: 'Bungalow deep cleaning', bookingModel: 'quote' },
          { name: 'Machine-based floor scrubbing', demoPrice: 1599 },
          { name: 'Wall and ceiling dusting', demoPrice: 799 },
          { name: 'Bedroom cleaning', demoPrice: 899 },
          { name: 'Living room cleaning', demoPrice: 999 },
          { name: 'Kitchen cleaning', demoPrice: 1299 },
          { name: 'Bathroom cleaning', demoPrice: 449 },
          { name: 'Balcony cleaning', demoPrice: 399 },
        ],
      ),
      buildSubcategory(
        'cleaning-pest',
        'photo-cleaning',
        'partial-custom-room',
        'Partial & Custom Room Cleaning',
        'Targeted cleaning for individual rooms, balconies, outdoor zones, and custom room checklists.',
        'fixed',
        899,
        '1–2 hours',
        [
          { name: 'Living room cleaning', demoPrice: 999 },
          { name: 'Bedroom cleaning', demoPrice: 899 },
          { name: 'Balcony cleaning', demoPrice: 399 },
          { name: 'Outdoor area cleaning', demoPrice: 799 },
          { name: 'Customer-defined room cleaning requirements', bookingModel: 'quote' },
        ],
      ),
      buildSubcategory(
        'cleaning-pest',
        'photo-cleaning',
        'bathroom-cleaning',
        'Bathroom Cleaning',
        'Hard-water stain removal, tile scrubbing, glass descaling, multi-bathroom packs, and weekly subscriptions.',
        'fixed',
        399,
        '45–90 mins',
        [
          { name: 'Hard-water stain removal', demoPrice: 449, popular: true, shortDescription: 'Targeted descaling for taps, tiles, shower partitions, and sanitary ware.' },
          { name: 'Tile scrubbing', demoPrice: 349 },
          { name: 'Glass descaling', demoPrice: 269 },
          { name: 'Single bathroom cleaning', demoPrice: 399 },
          { name: 'Multiple bathroom cleaning packs', demoPrice: 749 },
          { name: 'Weekly bathroom cleaning subscriptions', bookingModel: 'subscription', demoPrice: 299 },
        ],
      ),
      buildSubcategory(
        'cleaning-pest',
        'photo-cleaning',
        'kitchen-cleaning',
        'Kitchen Cleaning',
        'Complete kitchen deep cleaning, cabinets, countertops, tiles, degreasing, fans, and deep chimney cleaning.',
        'fixed',
        1199,
        '2–3 hours',
        [
          { name: 'Complete kitchen deep cleaning', demoPrice: 1199 },
          { name: 'Cabinet cleaning', demoPrice: 499 },
          { name: 'Countertop cleaning', demoPrice: 299 },
          { name: 'Tile cleaning', demoPrice: 399 },
          { name: 'Sink cleaning', demoPrice: 219 },
          { name: 'Degreasing', demoPrice: 549 },
          { name: 'Exhaust fan cleaning', demoPrice: 219 },
          { name: 'Ceiling fan cleaning', demoPrice: 139 },
          { name: 'Deep chimney cleaning', demoPrice: 599 },
        ],
      ),
      buildSubcategory(
        'cleaning-pest',
        'photo-villa',
        'sofa-seating',
        'Sofa & Seating Cleaning',
        'Fabric sofa shampooing, leather conditioning, nano-coating, recliners, and dining sets.',
        'fixed',
        499,
        '60–90 mins',
        [
          { name: 'Fabric sofa shampooing', demoPrice: 499, popular: true, shortDescription: 'Dry vacuuming, gentle upholstery shampooing, and wet extraction for fabric sofas.' },
          { name: 'Leather sofa cleaning', demoPrice: 749 },
          { name: 'Leather sofa polishing', demoPrice: 549 },
          { name: 'Sofa stain-protection nano-coating', demoPrice: 1199 },
          { name: 'Sofa-cum-bed cleaning', demoPrice: 799 },
          { name: 'Recliner cleaning', demoPrice: 449 },
          { name: 'Lounge chair cleaning', demoPrice: 299 },
          { name: 'Ottoman cleaning', demoPrice: 249 },
          { name: 'Dining table cleaning', demoPrice: 399 },
          { name: 'Dining chair cleaning', demoPrice: 349 },
        ],
      ),
      buildSubcategory(
        'cleaning-pest',
        'photo-villa',
        'bedroom-carpet',
        'Bedroom & Carpet Cleaning',
        'Carpet shampooing, mattress and bed sanitisation, headboard care, and curtain steam/vacuum cleaning.',
        'fixed',
        499,
        '60 mins',
        [
          { name: 'Carpet shampooing', demoPrice: 449 },
          { name: 'Mattress cleaning', demoPrice: 499 },
          { name: 'Bed cleaning', demoPrice: 549 },
          { name: 'Fabric headboard cleaning', demoPrice: 399 },
          { name: 'Curtain steam cleaning', demoPrice: 499 },
          { name: 'Curtain vacuum cleaning', demoPrice: 349 },
        ],
      ),
      buildSubcategory(
        'cleaning-pest',
        'photo-cleaning',
        'glass-floor-specialised',
        'Glass, Floor & Specialised Cleaning',
        'Windows with or without grills, glass doors, showcases, marble polishing, shoe cleaning, and disinfection.',
        'fixed',
        399,
        '45–120 mins',
        [
          { name: 'Window cleaning', demoPrice: 449 },
          { name: 'Window cleaning with grills', demoPrice: 549 },
          { name: 'Window cleaning without grills', demoPrice: 399 },
          { name: 'Glass door cleaning', demoPrice: 349 },
          { name: 'Mirror cleaning', demoPrice: 199 },
          { name: 'Showcase cleaning', demoPrice: 449 },
          { name: 'Cabinet cleaning', demoPrice: 499 },
          { name: 'Study table cleaning', demoPrice: 249 },
          { name: 'Ceiling fan cleaning', demoPrice: 149 },
          { name: 'Marble polishing', bookingModel: 'quote' },
          { name: 'Shoe cleaning', demoPrice: 249 },
          { name: 'Home disinfection', demoPrice: 799 },
        ],
      ),
      buildSubcategory(
        'cleaning-pest',
        'photo-cleaning',
        'pest-control',
        'Pest Control',
        'Cockroach, ant, termite (preventive, curative, structural, wood), and bed-bug eradication treatments.',
        'fixed',
        899,
        '60–120 mins',
        [
          { name: 'Cockroach control', demoPrice: 799 },
          { name: 'Ant control', demoPrice: 699 },
          { name: 'Two-visit pest treatment', demoPrice: 1349 },
          { name: 'Kitchen pest control', demoPrice: 699 },
          { name: 'Bathroom pest control', demoPrice: 599 },
          { name: 'Apartment pest control', demoPrice: 1099 },
          { name: 'Bungalow pest control', bookingModel: 'quote' },
          { name: 'Treatment with or without utensil removal', demoPrice: 999 },
          { name: 'Termite treatment', bookingModel: 'quote' },
          { name: 'Preventive anti-termite treatment', bookingModel: 'quote' },
          { name: 'Curative anti-termite treatment', bookingModel: 'quote' },
          { name: 'Structural termite treatment', bookingModel: 'quote' },
          { name: 'Wood termite treatment', demoPrice: 1599 },
          { name: 'Bed-bug treatment', demoPrice: 1699 },
          { name: 'Room-level bed-bug eradication', demoPrice: 1299 },
          { name: 'Mattress bed-bug treatment', demoPrice: 849 },
        ],
      ),
    ],
  },

  {
    slug: 'instant-help',
    name: 'On-Demand Domestic Help',
    shortName: 'Domestic Help',
    description:
      'Flexible hourly household help, utensil washing, laundry assistance, and recurring weekly or monthly housekeeping plans.',
    heroTitle: 'On-Demand Domestic Help',
    heroSubtitle:
      'Book 45–60 minute slots, multi-hour home upkeep, laundry assistance, or prepaid weekly and monthly housekeeping plans.',
    visual: 'photo-domestic',
    processSteps: [
      { title: 'Choose Task or Bundle', detail: 'Select daily chores, laundry assistance, or a multi-visit housekeeping plan.' },
      { title: 'Set Duration & Frequency', detail: 'Pick slot length, number of visits, and one-time or recurring schedule.' },
      { title: 'Confirm Preferred Time', detail: 'Pick dates and time windows that fit your household routine.' },
      { title: 'Manage in Dashboard', detail: 'Track upcoming slots or reschedule from My Bookings.' },
    ],
    faqs: [
      {
        question: 'Can I customise the number of hours and recurring schedule?',
        answer:
          'Yes. Every service in On-Demand Domestic Help supports flexible recurring scheduling, allowing you to choose duration, visit count, date, time, and weekly cadence.',
      },
    ],
    subcategories: [
      buildSubcategory(
        'instant-help',
        'photo-domestic',
        'daily-household',
        'Daily Household Services',
        'Sweeping, mopping, dusting, tidying, utensil washing, and short or multi-hour slots.',
        'subscription',
        119,
        '45–180 mins',
        [
          { name: 'Sweeping', demoPrice: 119 },
          { name: 'Mopping', demoPrice: 119 },
          { name: 'Dusting', demoPrice: 119 },
          { name: 'General tidying', demoPrice: 149 },
          { name: 'Utensil washing', demoPrice: 149 },
          { name: '45–60 minute booking slots', demoPrice: 149, durationEstimate: '45–60 mins' },
          { name: 'Multi-hour booking slots', demoPrice: 369, durationEstimate: '2–4 hours' },
        ],
      ),
      buildSubcategory(
        'instant-help',
        'photo-domestic',
        'laundry-assistance',
        'Laundry Assistance',
        'Washing machine loading, drying setup, folding, and neat wardrobe organising.',
        'subscription',
        169,
        '60 mins',
        [
          { name: 'Washing machine loading assistance', demoPrice: 149 },
          { name: 'Drying setup', demoPrice: 149 },
          { name: 'Garment folding', demoPrice: 179 },
          { name: 'Clothes organising', demoPrice: 199 },
        ],
      ),
      buildSubcategory(
        'instant-help',
        'photo-domestic',
        'subscription-plans',
        'Subscription Plans',
        'Multi-visit housekeeping bundles, weekly housekeeping, monthly housekeeping plans, and recurring slots.',
        'subscription',
        899,
        'Flexible schedule',
        [
          { name: 'Multi-visit housekeeping bundles', demoPrice: 1049 },
          { name: 'Weekly housekeeping', demoPrice: 849 },
          {
            name: 'Monthly housekeeping',
            bookingModel: 'fixed',
            demoPrice: 3299,
            priceLabel: '₹3,299 / month',
            durationEstimate: '26 visits / month · 60 mins daily',
            popular: true,
            shortDescription:
              'Dedicated 26-day monthly home sweeping, wet mopping, dusting, and daily tidy-up plan at a predictable monthly rate with backup replacement support.',
            inclusions: [
              '26 scheduled 60-minute visits across the month (1 weekly off)',
              'Daily sweeping, wet mopping, surface dusting, bed-making, and trash clearing',
              'Dedicated helper continuity with replacement coverage during planned leaves',
              'Upgradeable to Intensive / Deep Scope for daily utensil & kitchen counter upkeep',
            ],
          },
          { name: 'Prepaid domestic-help packages', demoPrice: 1499 },
          { name: 'Recurring weekly slots', demoPrice: 749 },
        ],
      ),
    ],
  },

  {
    slug: 'electrician',
    name: 'Electrical Services',
    shortName: 'Electrician',
    description:
      'Switches, sockets, fans, lighting, internal/external wiring, MCB panels, inverters, CCTV, home theatre, and EV chargers.',
    heroTitle: 'Electrical Services',
    heroSubtitle:
      'Safe installation, repair, and electrical troubleshooting — from modular switches and BLDC fans to inverters and EV chargers.',
    visual: 'photo-electrician',
    consultationNote:
      'Applicable on-site electrician consultation fee applies for fault tracing or custom wiring measurements.',
    processSteps: [
      { title: 'Select Electrical Service', detail: 'Choose from switches, fans, lighting, wiring, power backup, or AV/EV.' },
      { title: 'Add Quantities & Notes', detail: 'Specify unit counts or request an on-site electrician consultation.' },
      { title: 'Pick Arrival Window', detail: 'Choose your address and preferred service time slot.' },
      { title: 'Safe Testing & Handover', detail: 'Circuit checks and load verification before wrap-up.' },
    ],
    faqs: [
      {
        question: 'How is wiring priced?',
        answer:
          'Internal, external, and casing/clip wiring are charged by applicable length after on-site measurement and customer approval.',
      },
      {
        question: 'Do I need to supply fixtures like fans or chandeliers?',
        answer:
          'Customers typically provide preferred fixtures or hardware, or requirements can be discussed during consultation.',
      },
    ],
    subcategories: [
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'switches-sockets',
        'Switches & Sockets',
        'Switch & socket installations, switchboard repairs, external switchboxes, plugs, and regulators.',
        'fixed',
        129,
        '30–45 mins',
        [
          { name: 'Switch installation and replacement', demoPrice: 99, popular: true, shortDescription: 'Modular or standard wall switch installation, tightening, or replacement.' },
          { name: 'Socket installation and replacement', demoPrice: 119 },
          { name: 'Switchboard repair', demoPrice: 149 },
          { name: 'Switchboard replacement', demoPrice: 249 },
          { name: 'External switchbox installation', demoPrice: 179 },
          { name: 'Plug replacement', demoPrice: 89 },
          { name: 'Fan regulator fitting', demoPrice: 99 },
        ],
      ),
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'fan-services',
        'Fan Services',
        'Regular, smart, BLDC, decorative, wall, exhaust, pedestal, and tower fan setup and repair.',
        'fixed',
        199,
        '30–60 mins',
        [
          { name: 'Regular fan installation and repair', demoPrice: 169 },
          { name: 'Smart fan installation', demoPrice: 229 },
          { name: 'BLDC fan installation', demoPrice: 229 },
          { name: 'Decorative fan installation', demoPrice: 299 },
          { name: 'Wall fan installation', demoPrice: 149 },
          { name: 'Exhaust fan installation', demoPrice: 149 },
          { name: 'Pedestal fan installation and repair', demoPrice: 149 },
          { name: 'Tower fan installation and repair', demoPrice: 149 },
        ],
      ),
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'lighting-services',
        'Lighting Services',
        'Tube lights, ceiling and wall fixtures, outdoor lighting, hanging lamps, chandeliers, and festive lighting.',
        'fixed',
        149,
        '30–90 mins',
        [
          { name: 'Tube light installation', demoPrice: 119 },
          { name: 'Ceiling light installation', demoPrice: 149 },
          { name: 'Bulb and holder installation', demoPrice: 89 },
          { name: 'Wall-mounted light installation', demoPrice: 149 },
          { name: 'Outdoor lighting installation', demoPrice: 199 },
          { name: 'Hanging light installation', demoPrice: 249 },
          { name: 'Chandelier installation', demoPrice: 699 },
          { name: 'Festive and string-light installation', demoPrice: 299 },
        ],
      ),
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'wiring-panels',
        'Wiring & Panels',
        'Internal/external wiring, casing & clip wiring, MCB/fuse/main board replacements, submeters, and changeover switches.',
        'diagnostic',
        149,
        '45–120 mins',
        [
          { name: 'Internal wiring', demoPrice: 149 },
          { name: 'External wiring', demoPrice: 149 },
          { name: 'Casing and clip wiring', demoPrice: 149 },
          { name: 'Wiring charged by applicable length', demoPrice: 99 },
          { name: 'MCB replacement', bookingModel: 'fixed', demoPrice: 199 },
          { name: 'Fuse replacement', bookingModel: 'fixed', demoPrice: 119 },
          { name: 'Main board replacement', demoPrice: 249 },
          { name: 'Submeter installation', bookingModel: 'fixed', demoPrice: 299 },
          { name: 'Three-phase changeover switch', demoPrice: 299 },
        ],
      ),
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'power-backup-voltage',
        'Power Backup & Voltage',
        'Inverter check-ups, servicing, repairs, fuse replacements, installations, and stabiliser setup.',
        'diagnostic',
        199,
        '45–90 mins',
        [
          { name: 'Inverter check-up', demoPrice: 149 },
          { name: 'Inverter servicing', bookingModel: 'fixed', demoPrice: 349 },
          { name: 'Inverter repair', demoPrice: 249 },
          { name: 'Fuse replacement', bookingModel: 'fixed', demoPrice: 119 },
          { name: 'Inverter installation and uninstallation', bookingModel: 'fixed', demoPrice: 549 },
          { name: 'Stabiliser installation', bookingModel: 'fixed', demoPrice: 249 },
        ],
      ),
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'security-av-ev',
        'Security, AV & EV',
        'Doorbells, video door phones, wireless CCTV, TV/soundbar/home theatre setup, EV chargers, and consultations.',
        'fixed',
        349,
        '45–120 mins',
        [
          { name: 'Doorbell installation', demoPrice: 149 },
          { name: 'Video door phone installation', demoPrice: 399 },
          { name: 'Wireless CCTV installation', demoPrice: 449 },
          { name: 'CCTV uninstallation', demoPrice: 249 },
          { name: 'TV setup', demoPrice: 349 },
          { name: 'Soundbar setup', demoPrice: 299 },
          { name: 'Home theatre setup', demoPrice: 599 },
          { name: 'Two-wheeler EV charger installation', demoPrice: 749 },
          { name: 'Four-wheeler EV charger installation', bookingModel: 'diagnostic', demoPrice: 299 },
          { name: 'On-site electrician consultation', bookingModel: 'diagnostic', demoPrice: 99 },
        ],
      ),
    ],
  },

  {
    slug: 'plumber',
    name: 'Plumbing Services',
    shortName: 'Plumbing',
    description:
      'Taps, showers, mixers, toilets, flush tanks, basins, drain blockages, appliance water lines, tanks, and water motors.',
    heroTitle: 'Plumbing Services',
    heroSubtitle:
      'Leakage resolution, sanitary fittings, drainage clearing, appliance water connections, and overhead tank or motor work.',
    visual: 'photo-plumbing',
    consultationNote:
      'Standard plumbing fixtures use instant booking; complex concealed leaks or motor diagnostics can be booked via Plumber Consultation.',
    processSteps: [
      { title: 'Choose Fixture or Issue', detail: 'Pick tap, toilet, drainage, water-line, or tank/motor service.' },
      { title: 'Share Details & Slot', detail: 'Add fixture count or describe the leak and select your arrival slot.' },
      { title: 'Repair or Installation', detail: 'Plumber confirms fitting compatibility and completes the job cleanly.' },
      { title: 'Pressure & Leak Check', detail: 'Water flow and joints are checked for drips before sign-off.' },
    ],
    faqs: [
      {
        question: 'Can the plumber bring replacement taps or valves?',
        answer:
          'You can use your own fixtures or request the plumber to assess required fittings during the visit before purchase.',
      },
    ],
    subcategories: [
      buildSubcategory(
        'plumber',
        'photo-plumbing',
        'taps-mixers-showers',
        'Taps, Mixers & Showers',
        'Tap repairs & replacements, shower mixers, diverters, shower filters, and jet sprays.',
        'fixed',
        179,
        '30–60 mins',
        [
          { name: 'Tap repair', demoPrice: 129, popular: true, shortDescription: 'Fix dripping taps, spindle issues, and loose aerators across kitchen or bath.' },
          { name: 'Tap installation', demoPrice: 149 },
          { name: 'Tap replacement', demoPrice: 169 },
          { name: 'Tap accessories', demoPrice: 99 },
          { name: 'Shower installation and repair', demoPrice: 229 },
          { name: 'Shower mixer installation and repair', demoPrice: 299 },
          { name: 'Diverter installation and repair', demoPrice: 349 },
          { name: 'Shower filter installation and repair', demoPrice: 179 },
          { name: 'Jet spray repair and replacement', demoPrice: 179 },
        ],
      ),
      buildSubcategory(
        'plumber',
        'photo-plumbing',
        'toilets-flush',
        'Toilets & Flush Systems',
        'Wall-mounted & floor-mounted western toilets, Indian toilets, blockages, flush tanks, and seat covers.',
        'fixed',
        299,
        '45–90 mins',
        [
          { name: 'Wall-mounted western toilet repair', demoPrice: 399 },
          { name: 'Floor-mounted western toilet repair', demoPrice: 299 },
          { name: 'Indian toilet installation', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Toilet blockage removal', demoPrice: 349 },
          { name: 'Flush tank repair', demoPrice: 249 },
          { name: 'External PVC flush tank replacement', demoPrice: 399 },
          { name: 'Toilet seat cover fitting', demoPrice: 199 },
        ],
      ),
      buildSubcategory(
        'plumber',
        'photo-plumbing',
        'basins-sinks-drainage',
        'Basins, Sinks & Drainage',
        'Wash basin installation, leakage & blockage clearing, drain blockages, waste couplings, and drain covers.',
        'fixed',
        249,
        '30–60 mins',
        [
          { name: 'Wash basin installation', demoPrice: 449 },
          { name: 'Wash basin leakage repair', demoPrice: 249 },
          { name: 'Wash basin blockage removal', demoPrice: 249 },
          { name: 'Drain blockage removal', demoPrice: 299 },
          { name: 'Waste coupling installation', demoPrice: 199 },
          { name: 'Drain cover installation', demoPrice: 129 },
        ],
      ),
      buildSubcategory(
        'plumber',
        'photo-plumbing',
        'appliance-water-lines',
        'Appliance Water Lines & Valves',
        'Connection hoses, washing machine, RO, and geyser water connections, and shut-off valve repairs.',
        'fixed',
        249,
        '30–60 mins',
        [
          { name: 'Connection hose installation', demoPrice: 149 },
          { name: 'Washing machine inlet setup', demoPrice: 249 },
          { name: 'Washing machine outlet setup', demoPrice: 249 },
          { name: 'RO inlet and tap point', demoPrice: 299 },
          { name: 'Geyser inlet connection', demoPrice: 249 },
          { name: 'Geyser outlet connection', demoPrice: 249 },
          { name: 'Shut-off valve leakage repair', demoPrice: 199 },
        ],
      ),
      buildSubcategory(
        'plumber',
        'photo-plumbing',
        'tanks-motors-accessories',
        'Water Tanks, Motors & Accessories',
        'Overhead water tanks, water motors, air-cavity removal, bathroom holders, shelves, and plumber consultations.',
        'fixed',
        199,
        '45–120 mins',
        [
          { name: 'Overhead water tank installation', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Overhead water tank repair', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Water motor installation', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Motor air cavity removal', demoPrice: 249 },
          { name: 'Soap holder mounting', demoPrice: 149 },
          { name: 'Towel holder mounting', demoPrice: 149 },
          { name: 'Bathroom shelf mounting', demoPrice: 199 },
          { name: 'Plumber consultation', bookingModel: 'diagnostic', demoPrice: 99 },
        ],
      ),
    ],
  },

  {
    slug: 'carpenter',
    name: 'Carpentry & Furniture',
    shortName: 'Carpentry',
    description:
      'Doors, locks, hinges, drawer channels, modular & IKEA furniture assembly, wall mounting, blinds, and childproofing.',
    heroTitle: 'Carpentry & Furniture Services',
    heroSubtitle:
      'Precision woodwork, hardware replacements, flat-pack assembly, curtain rods, blinds, and child-safety installations.',
    visual: 'photo-carpentry',
    consultationNote:
      'Major door work, custom furniture polishing, or bespoke cabinetry measurements can begin with a Carpenter Consultation.',
    processSteps: [
      { title: 'Pick Carpentry Service', detail: 'Select doors, locks, drawers, furniture assembly, or mounting tasks.' },
      { title: 'Confirm Dimensions & Slot', detail: 'Share hardware details and choose your preferred visit time.' },
      { title: 'Careful Installation / Repair', detail: 'Alignment, drilling, and fitting executed cleanly.' },
      { title: 'Alignment & Finish Check', detail: 'Verify smooth movement, level mounting, and secure fastening.' },
    ],
    faqs: [
      {
        question: 'Do you assemble modular and flat-pack furniture?',
        answer:
          'Yes, our Furniture Assembly & Repair category includes flat-pack, modular, IKEA, bed, cabinet, and wardrobe assembly.',
      },
    ],
    subcategories: [
      buildSubcategory(
        'carpenter',
        'photo-carpentry',
        'doors-locks-hinges',
        'Doors, Locks & Hinges',
        'Wooden and sliding door work, mesh grill doors, peepholes, door closers, locks, and hinges.',
        'fixed',
        249,
        '30–90 mins',
        [
          { name: 'Wooden door installation', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Minor wooden door repair', demoPrice: 249 },
          { name: 'Major wooden door repair', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Sliding door repair', demoPrice: 249 },
          { name: 'Mesh grill door repair', demoPrice: 249 },
          { name: 'Peephole installation', demoPrice: 149 },
          { name: 'Overhead door closer installation', demoPrice: 299 },
          { name: 'Wall door closer installation', demoPrice: 299 },
          { name: 'Door lock installation', demoPrice: 249 },
          { name: 'Door lock repair and replacement', demoPrice: 249 },
          { name: 'Cupboard lock installation', demoPrice: 169 },
          { name: 'Cupboard lock repair and replacement', demoPrice: 169 },
          { name: 'Hinge fitting', demoPrice: 149 },
        ],
      ),
      buildSubcategory(
        'carpenter',
        'photo-carpentry',
        'cupboards-drawers-shelves',
        'Cupboards, Drawers & Shelves',
        'Drawer channels, cupboard handles, wooden & glass shelves, and kitchen/balcony fittings.',
        'fixed',
        249,
        '30–60 mins',
        [
          { name: 'Drawer channel repair', demoPrice: 199 },
          { name: 'Drawer channel replacement', demoPrice: 249 },
          { name: 'Cupboard handle fitting', demoPrice: 129 },
          { name: 'Wooden shelf installation', demoPrice: 249 },
          { name: 'Glass shelf installation', demoPrice: 299 },
          { name: 'Kitchen fittings', demoPrice: 349 },
          { name: 'Balcony fittings', demoPrice: 349 },
        ],
      ),
      buildSubcategory(
        'carpenter',
        'photo-carpentry',
        'furniture-assembly-repair',
        'Furniture Assembly & Repair',
        'Flat-pack, modular & IKEA assembly, bed/wardrobe repairs, chair wheels, polishing, and painting.',
        'fixed',
        399,
        '45–120 mins',
        [
          { name: 'Flat-pack furniture assembly', demoPrice: 449 },
          { name: 'Modular furniture assembly', demoPrice: 499 },
          { name: 'IKEA furniture assembly', demoPrice: 549 },
          { name: 'Bed assembly', demoPrice: 699 },
          { name: 'Cabinet assembly', demoPrice: 449 },
          { name: 'Wardrobe assembly', demoPrice: 849 },
          { name: 'Bed support repair', demoPrice: 349 },
          { name: 'Headboard repair', demoPrice: 299 },
          { name: 'Bed leg repair', demoPrice: 249 },
          { name: 'Chair wheel fitting', demoPrice: 149 },
          { name: 'Furniture polishing', bookingModel: 'quote' },
          { name: 'Furniture painting', bookingModel: 'quote' },
        ],
      ),
      buildSubcategory(
        'carpenter',
        'photo-carpentry',
        'mounting-blinds-childproofing',
        'Mounting, Blinds & Childproofing',
        'Wall decor, mirrors, clothes hangers, curtain rods, blinds, corner guards, safety locks, and gates.',
        'fixed',
        249,
        '30–60 mins',
        [
          { name: 'Wall decor drilling and hanging', demoPrice: 169 },
          { name: 'Bathroom mirror mounting', demoPrice: 249 },
          { name: 'Ceiling-mounted clothes hanger', demoPrice: 399 },
          { name: 'Wall-mounted clothes hanger', demoPrice: 249 },
          { name: 'Door-mounted clothes hanger', demoPrice: 249 },
          { name: 'Curtain rod installation', demoPrice: 199 },
          { name: 'Motorised blind fitting', demoPrice: 499 },
          { name: 'Non-motorised blind fitting', demoPrice: 299 },
          { name: 'Corner guard installation', demoPrice: 129 },
          { name: 'Safety lock installation', demoPrice: 149 },
          { name: 'Bed fence installation', demoPrice: 349 },
          { name: 'Safety gate installation', demoPrice: 349 },
          { name: 'Carpenter consultation', bookingModel: 'diagnostic', demoPrice: 99 },
        ],
      ),
    ],
  },

  {
    slug: 'painting-walls',
    name: 'Painting & Wall Upgrades',
    shortName: 'Painting',
    description:
      'Full home & room painting with Asian Paints, Berger & Dulux selections, exterior/wood/metal finishes, waterproofing, tile grouting, and wall panels.',
    heroTitle: 'Painting & Wall Upgrades',
    heroSubtitle:
      'Clean wall preparation, branded paint options (Asian Paints, Berger, Dulux), waterproofing treatments, and decorative wall panels.',
    visual: 'photo-painting',
    siteSurveyRequired: true,
    consultationNote:
      'Full home, exterior, and waterproofing projects typically require an on-site measurement & surface moisture check before final quotation.',
    processSteps: [
      { title: 'Select Space & Paint Brand', detail: 'Choose rooms, finish preferences, and paint brands like Asian Paints, Berger, or Dulux.' },
      { title: 'On-Site Survey & Measurement', detail: 'Wall area, dampness check, and putty/primer needs are evaluated.' },
      { title: 'Protected Execution', detail: 'Furniture masking, surface preparation, primer, and finish coats.' },
      { title: 'Post-Paint Cleanup', detail: 'Masking removal and room walkthrough upon drying.' },
    ],
    faqs: [
      {
        question: 'Which paint brands can I choose?',
        answer:
          'ServiceLane supports branded paint selections including Asian Paints, Berger, and Dulux across interior, exterior, wood, and metal painting scopes.',
      },
      {
        question: 'Is a site survey required for full home painting?',
        answer:
          'Yes. Accurate square-footage measurement and wall condition inspection ensure a clear material and labour quotation.',
      },
    ],
    subcategories: [
      buildSubcategory(
        'painting-walls',
        'photo-painting',
        'full-home-room-painting',
        'Full Home & Room Painting',
        'Furnished/unfurnished full-home painting, 1–3+ BHK scopes, single/multiple walls, and individual rooms.',
        'quote',
        undefined,
        'Site survey first',
        [
          { name: 'Full home painting', popular: true, shortDescription: 'Complete interior painting with surface prep, putty, primer, and choice of Asian Paints, Berger, or Dulux.' },
          'Furnished home painting',
          'Unfurnished home painting',
          '1–3+ BHK painting',
          { name: 'Single-wall painting', bookingModel: 'fixed', demoPrice: 1699 },
          { name: 'Multiple-wall painting', bookingModel: 'quote' },
          'Bedroom painting',
          'Living room painting',
          'Dining room painting',
          'Kitchen painting',
          'Bathroom painting',
          'Balcony painting',
          'Lobby painting',
          'Store-room painting',
        ],
        true,
      ),
      buildSubcategory(
        'painting-walls',
        'photo-painting',
        'exterior-wood-metal',
        'Exterior, Wood & Metal Painting',
        'Terrace & exterior walls, wooden doors, cabinets, metal grills, gates, shutters, and gloss/satin finishes.',
        'quote',
        undefined,
        'Site survey first',
        [
          'Terrace painting',
          'Exterior wall painting',
          'Wooden door painting',
          'Cabinet painting',
          'Metal grill painting',
          'Gate painting',
          'Shutter painting',
          'Gloss finish',
          'Satin finish',
        ],
        true,
      ),
      buildSubcategory(
        'painting-walls',
        'photo-painting',
        'waterproofing-grouting',
        'Waterproofing & Tile Grouting',
        'Interior damp-proofing, terrace/bathroom waterproofing, crack treatment, protective coatings, and epoxy/tile grouting.',
        'quote',
        undefined,
        'Site survey first',
        [
          'Interior damp-proofing',
          'Room waterproofing',
          'Ceiling waterproofing',
          'Bathroom waterproofing',
          'Exterior waterproofing',
          'Terrace waterproofing',
          'Crack treatment',
          'Waterproof coating',
          'Primer and finish painting',
          { name: 'Bathroom tile grouting', bookingModel: 'fixed', demoPrice: 999 },
          { name: 'Kitchen tile grouting', bookingModel: 'fixed', demoPrice: 999 },
        ],
        true,
      ),
      buildSubcategory(
        'painting-walls',
        'photo-painting',
        'wall-panels-makeovers',
        'Wall Panels & Makeovers',
        'Decorative wall panel selection, design, installation, and on-site home makeover consultations.',
        'quote',
        undefined,
        'Consultation / Site visit',
        [
          'Decorative wall panel selection',
          'Wall panel design',
          'Wall panel installation',
          { name: 'Home makeover consultation', bookingModel: 'diagnostic', demoPrice: 199 },
          { name: 'On-site home makeover visit', bookingModel: 'diagnostic', demoPrice: 199 },
        ],
        true,
      ),
    ],
  },

  {
    slug: 'construction-renovation',
    name: 'Construction & Renovation',
    shortName: 'Construction',
    description:
      'Project-based residential construction, home extensions, kitchen & bathroom renovations, civil repairs, flooring, waterproofing, and interior fit-outs.',
    heroTitle: 'Construction & Renovation',
    heroSubtitle:
      'Structured project assessments, site visits, and tailored quotations for residential builds, civil upgrades, and complete renovations.',
    visual: 'photo-construction',
    siteSurveyRequired: true,
    consultationNote:
      'Construction and renovation projects are never flat-priced online. Every project undergoes review and a site assessment before a final quotation is issued.',
    processSteps: [
      { title: 'Share Project Scope', detail: 'Submit property details, work requirements, target timeline, and photos or floor plans.' },
      { title: 'Technical Review', detail: 'Our project team reviews structural, civil, and finishing requirements.' },
      { title: 'Site Visit & Measurements', detail: 'On-site evaluation to verify conditions, materials, and execution feasibility.' },
      { title: 'Detailed Quotation & Execution', detail: 'Receive a structured scope quotation for your review and approval before work begins.' },
    ],
    faqs: [
      {
        question: 'Why are fixed prices not displayed for construction and renovation?',
        answer:
          'Civil, structural, and renovation budgets depend heavily on site condition, structural drawings, material grades, and area measurements. Quotations are prepared only after reviewing your requirements and conducting a site visit where needed.',
      },
      {
        question: 'Can I attach photos or floor plans with my project request?',
        answer:
          'Yes. Our Free Project Assessment form accepts multiple property photographs and optional floor plans or design documents.',
      },
    ],
    subcategories: [
      buildSubcategory(
        'construction-renovation',
        'photo-construction',
        'new-build-structural',
        'Residential Construction & Structural Works',
        'New home builds, residential construction, extensions, and structural/civil repairs.',
        'quote',
        undefined,
        'Project-based timeline',
        [
          { name: 'New Home Construction', shortDescription: 'End-to-end residential home construction planned from foundation through finishing.' },
          { name: 'Residential Construction', shortDescription: 'Multi-floor residential builds, independent houses, and structural additions.' },
          { name: 'Home Extension', shortDescription: 'Additional rooms, balcony enclosures, floor additions, and expanded living spaces.' },
          { name: 'Structural and Civil Repairs', shortDescription: 'Beam/column strengthening, spalling repair, lintel work, and masonry restoration.' },
          { name: 'Brickwork and Plastering', shortDescription: 'New partition walls, external masonry, internal cement plastering, and surface levelling.' },
          { name: 'Roof and Terrace Work', shortDescription: 'Terrace screed, parapet work, heat-reflective finishes, and roof drainage upgrades.' },
        ],
      ),
      buildSubcategory(
        'construction-renovation',
        'photo-construction',
        'home-renovations',
        'Home, Kitchen & Bathroom Renovations',
        'Complete home remodeling, kitchen & bathroom renovations, and interior fit-outs.',
        'quote',
        undefined,
        'Project-based timeline',
        [
          { name: 'Complete Home Renovation', shortDescription: 'Coordinated layout, civil, plumbing, electrical, flooring, and painting upgrades across the home.' },
          { name: 'Kitchen Renovation', shortDescription: 'Countertop replacement, modular cabinetry fit-outs, backsplash tiling, plumbing, and utility reworking.' },
          { name: 'Bathroom Renovation', shortDescription: 'Full bathroom remodelling including concealed plumbing, waterproofing, tiling, and sanitaryware.' },
          { name: 'Interior Fit-outs', shortDescription: 'False ceilings, partitions, custom joinery, lighting integration, and turnkey interior execution.' },
        ],
      ),
      buildSubcategory(
        'construction-renovation',
        'photo-construction',
        'finishing-improvement',
        'Flooring, Waterproofing & Property Improvements',
        'Flooring & tiling, structural waterproofing, painting & finishing, and property upgrades.',
        'quote',
        undefined,
        'Project-based timeline',
        [
          { name: 'Flooring and Tiling', shortDescription: 'Vitrified tiles, marble, granite, wooden laminate, and anti-skid bathroom or terrace flooring.' },
          { name: 'Waterproofing', shortDescription: 'Terrace, sunk-slab, exterior wall, and basement waterproofing systems.' },
          { name: 'Painting and Finishing', shortDescription: 'Full project putty, texture finishes, exterior coatings, and final detailing.' },
          { name: 'Property Improvement Projects', shortDescription: 'Custom facade upgrades, driveway paving, boundary walls, and rental-readiness refurbishments.' },
        ],
      ),
    ],
  },
];

export const ALL_SERVICES: ServiceItem[] = SERVICE_CATEGORIES.flatMap((category) =>
  category.subcategories.flatMap((sub) => sub.services),
);

export const POPULAR_SERVICES: ServiceItem[] = ALL_SERVICES.filter((s) => s.popular);

export function getCategoryBySlug(slug: string): ServiceCategory | undefined {
  return SERVICE_CATEGORIES.find((cat) => cat.slug === slug);
}

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return ALL_SERVICES.find((s) => s.slug === slug);
}
