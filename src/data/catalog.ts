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
    const defaultPriceLabel =
      model === 'quote'
        ? 'Custom quotation after assessment'
        : model === 'diagnostic'
          ? demoPrice
            ? `Demo visit fee ₹${demoPrice} · repair rate confirmed on inspection`
            : 'Inspection fee & rate card confirmed on visit'
          : model === 'subscription'
            ? demoPrice
              ? `Demo estimate from ₹${demoPrice} / slot`
              : 'Flexible plan · price to be confirmed'
            : demoPrice
              ? `Demo estimate ₹${demoPrice}`
              : 'Price to be confirmed';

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
        model === 'diagnostic'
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
                ],
      visual,
    };
  });

  return { id, name, description, services };
}

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  // =========================================================================
  // CATEGORY 1: AC & HOME APPLIANCE REPAIR
  // =========================================================================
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
          'For complex appliance repairs (Model B), you book an inspection visit first. After diagnosing the fault, the technician shares the estimated repair and spare-part cost before you approve any repair work.',
      },
      {
        question: 'Are spare parts included in the demo estimate?',
        answer:
          'No. Displayed demo prices are placeholder estimates for demonstration purposes. Any replacement components are quoted separately after inspection.',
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
        599,
        '45–90 mins',
        [
          { name: 'Foam-jet AC servicing', demoPrice: 599, popular: true, shortDescription: 'Deep foam-jet coil, fin, and filter wash for split or window units.' },
          { name: 'Power-jet AC servicing', demoPrice: 499 },
          { name: 'AC filter cleaning', demoPrice: 299 },
          { name: 'Split AC servicing', demoPrice: 549 },
          { name: 'Window AC servicing', demoPrice: 499 },
          { name: 'Low-cooling inspection', bookingModel: 'diagnostic', demoPrice: 199 },
          { name: 'AC noise troubleshooting', bookingModel: 'diagnostic', demoPrice: 199 },
          { name: 'Water leakage resolution', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'AC PCB repair', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Nitrogen leak testing', bookingModel: 'diagnostic', demoPrice: 299 },
          { name: 'Refrigerant leak fixing', bookingModel: 'diagnostic', demoPrice: 299 },
          { name: 'Brazing and gas refill', bookingModel: 'diagnostic', demoPrice: 299 },
          { name: 'Post-service pressure checking', demoPrice: 249 },
          { name: 'Split AC installation and uninstallation', demoPrice: 1299 },
          { name: 'Window AC installation and uninstallation', demoPrice: 899 },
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
          { name: 'Semi-automatic washing machine check-up', demoPrice: 199 },
          { name: 'Top-load washing machine check-up', demoPrice: 199, popular: true, shortDescription: 'Comprehensive diagnostic visit for spin, drainage, and wash cycle faults.' },
          { name: 'Front-load washing machine check-up', demoPrice: 249 },
          { name: 'Drum repair', demoPrice: 249 },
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
          'Single-door refrigerator repair',
          'Double-door refrigerator repair',
          'Side-by-side refrigerator repair',
          'Cooling failure diagnosis',
          'Thermostat repair',
          'Compressor repair',
          'Door-seal repair',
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
          'Air cooler servicing',
          { name: 'Cooler pump and motor repair', bookingModel: 'diagnostic', demoPrice: 199 },
          'Cooling pad replacement',
          'Air purifier filter servicing',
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
          'RO repair check-up',
          'Filter check-up',
          { name: 'Complete filter replacement', bookingModel: 'fixed', demoPrice: 499 },
          { name: 'Wall-mounted RO installation', bookingModel: 'fixed', demoPrice: 449 },
          { name: 'Under-counter RO installation', bookingModel: 'fixed', demoPrice: 549 },
          { name: 'RO uninstallation', bookingModel: 'fixed', demoPrice: 299 },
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
          'Instant geyser check-up',
          'Storage geyser check-up',
          'Heating element repair',
          'Thermostat repair',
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
          'Solo microwave repair',
          'Grill microwave repair',
          'Convection microwave repair',
          'Magnetron repair',
          'Touchpad repair',
        ],
      ),
      buildSubcategory(
        'appliance-repair',
        'photo-ac',
        'chimney-hob-stove',
        'Chimney, Hob & Gas Stove',
        'Deep chimney servicing, suction/motor fixes, built-in hob care, burner and auto-ignition repairs.',
        'fixed',
        499,
        '60 mins',
        [
          { name: 'Deep chimney servicing', demoPrice: 599 },
          { name: 'Suction and motor repair', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Built-in hob maintenance', demoPrice: 399 },
          { name: 'Burner servicing', demoPrice: 299 },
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
          'LED TV check-up',
          'LCD TV check-up',
          'Smart TV check-up',
          'Display troubleshooting',
          'Audio troubleshooting',
          { name: 'TV wall mounting and unmounting', bookingModel: 'fixed', demoPrice: 449 },
          'Laptop hardware and software diagnostics',
          'Mixer grinder repair',
          'Room heater repair',
        ],
      ),
    ],
  },

  // =========================================================================
  // CATEGORY 2: HOME CLEANING & PEST CONTROL
  // =========================================================================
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
          { name: 'Unfurnished apartment deep cleaning', demoPrice: 2799 },
          { name: '1 BHK cleaning', demoPrice: 2499 },
          { name: '2 BHK cleaning', demoPrice: 3299 },
          { name: '3 BHK cleaning', demoPrice: 4199 },
          { name: '4 BHK and larger home cleaning', bookingModel: 'quote' },
          { name: 'Bungalow deep cleaning', bookingModel: 'quote' },
          { name: 'Machine-based floor scrubbing', demoPrice: 1499 },
          { name: 'Wall and ceiling dusting', demoPrice: 899 },
          { name: 'Bedroom cleaning', demoPrice: 999 },
          { name: 'Living room cleaning', demoPrice: 1099 },
          { name: 'Kitchen cleaning', demoPrice: 1399 },
          { name: 'Bathroom cleaning', demoPrice: 499 },
          { name: 'Balcony cleaning', demoPrice: 499 },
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
          'Living room cleaning',
          'Bedroom cleaning',
          { name: 'Balcony cleaning', demoPrice: 499 },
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
        499,
        '45–90 mins',
        [
          { name: 'Hard-water stain removal', demoPrice: 499, popular: true, shortDescription: 'Targeted descaling for taps, tiles, shower partitions, and sanitary ware.' },
          'Tile scrubbing',
          'Glass descaling',
          'Single bathroom cleaning',
          { name: 'Multiple bathroom cleaning packs', demoPrice: 899 },
          { name: 'Weekly bathroom cleaning subscriptions', bookingModel: 'subscription', demoPrice: 399 },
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
          { name: 'Complete kitchen deep cleaning', demoPrice: 1499 },
          { name: 'Cabinet cleaning', demoPrice: 599 },
          { name: 'Countertop cleaning', demoPrice: 399 },
          { name: 'Tile cleaning', demoPrice: 499 },
          { name: 'Sink cleaning', demoPrice: 299 },
          { name: 'Degreasing', demoPrice: 699 },
          { name: 'Exhaust fan cleaning', demoPrice: 249 },
          { name: 'Ceiling fan cleaning', demoPrice: 199 },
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
        599,
        '60–90 mins',
        [
          { name: 'Fabric sofa shampooing', demoPrice: 599, popular: true, shortDescription: 'Dry vacuuming, gentle upholstery shampooing, and wet extraction for fabric sofas.' },
          { name: 'Leather sofa cleaning', demoPrice: 699 },
          { name: 'Leather sofa polishing', demoPrice: 549 },
          { name: 'Sofa stain-protection nano-coating', demoPrice: 899 },
          { name: 'Sofa-cum-bed cleaning', demoPrice: 699 },
          { name: 'Recliner cleaning', demoPrice: 499 },
          { name: 'Lounge chair cleaning', demoPrice: 349 },
          { name: 'Ottoman cleaning', demoPrice: 249 },
          { name: 'Dining table cleaning', demoPrice: 399 },
          { name: 'Dining chair cleaning', demoPrice: 399 },
        ],
      ),
      buildSubcategory(
        'cleaning-pest',
        'photo-villa',
        'bedroom-carpet',
        'Bedroom & Carpet Cleaning',
        'Carpet shampooing, mattress and bed sanitisation, headboard care, and curtain steam/vacuum cleaning.',
        'fixed',
        599,
        '60 mins',
        [
          'Carpet shampooing',
          'Mattress cleaning',
          'Bed cleaning',
          'Fabric headboard cleaning',
          'Curtain steam cleaning',
          'Curtain vacuum cleaning',
        ],
      ),
      buildSubcategory(
        'cleaning-pest',
        'photo-cleaning',
        'glass-floor-specialised',
        'Glass, Floor & Specialised Cleaning',
        'Windows with or without grills, glass doors, showcases, marble polishing, shoe cleaning, and disinfection.',
        'fixed',
        499,
        '45–120 mins',
        [
          'Window cleaning',
          'Window cleaning with grills',
          'Window cleaning without grills',
          'Glass door cleaning',
          'Mirror cleaning',
          'Showcase cleaning',
          'Cabinet cleaning',
          'Study table cleaning',
          'Ceiling fan cleaning',
          { name: 'Marble polishing', bookingModel: 'quote' },
          'Shoe cleaning',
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
        999,
        '60–120 mins',
        [
          'Cockroach control',
          'Ant control',
          { name: 'Two-visit pest treatment', demoPrice: 1399 },
          'Kitchen pest control',
          'Bathroom pest control',
          { name: 'Apartment pest control', demoPrice: 1299 },
          { name: 'Bungalow pest control', bookingModel: 'quote' },
          'Treatment with or without utensil removal',
          { name: 'Termite treatment', bookingModel: 'quote' },
          { name: 'Preventive anti-termite treatment', bookingModel: 'quote' },
          { name: 'Curative anti-termite treatment', bookingModel: 'quote' },
          { name: 'Structural termite treatment', bookingModel: 'quote' },
          { name: 'Wood termite treatment', demoPrice: 1499 },
          { name: 'Bed-bug treatment', demoPrice: 1499 },
          { name: 'Room-level bed-bug eradication', demoPrice: 1299 },
          { name: 'Mattress bed-bug treatment', demoPrice: 899 },
        ],
      ),
    ],
  },

  // =========================================================================
  // CATEGORY 3: ON-DEMAND DOMESTIC HELP
  // =========================================================================
  {
    slug: 'instant-help',
    name: 'On-Demand Domestic Help',
    shortName: 'Domestic Help',
    description:
      'Flexible hourly household help, utensil washing, laundry assistance, and recurring weekly housekeeping bundles.',
    heroTitle: 'On-Demand Domestic Help',
    heroSubtitle:
      'Book 45–60 minute slots, multi-hour home upkeep, laundry assistance, or prepaid recurring housekeeping bundles.',
    visual: 'art-domestic',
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
          'Yes. Every service in On-Demand Domestic Help uses our Subscription & Value Package flow (Model C), allowing you to choose duration, visit count, date, time, and recurring cadence.',
      },
    ],
    subcategories: [
      buildSubcategory(
        'instant-help',
        'art-domestic',
        'daily-household',
        'Daily Household Services',
        'Sweeping, mopping, dusting, tidying, utensil washing, and short or multi-hour slots.',
        'subscription',
        249,
        '45–180 mins',
        [
          'Sweeping',
          'Mopping',
          'Dusting',
          'General tidying',
          'Utensil washing',
          { name: '45–60 minute booking slots', demoPrice: 199, durationEstimate: '45–60 mins' },
          { name: 'Multi-hour booking slots', demoPrice: 499, durationEstimate: '2–4 hours' },
        ],
      ),
      buildSubcategory(
        'instant-help',
        'art-domestic',
        'laundry-assistance',
        'Laundry Assistance',
        'Washing machine loading, drying setup, folding, and neat wardrobe organising.',
        'subscription',
        249,
        '60 mins',
        [
          'Washing machine loading assistance',
          'Drying setup',
          'Garment folding',
          'Clothes organising',
        ],
      ),
      buildSubcategory(
        'instant-help',
        'art-domestic',
        'subscription-plans',
        'Subscription Plans',
        'Multi-visit housekeeping bundles, weekly housekeeping, prepaid packages, and recurring slots.',
        'subscription',
        999,
        'Flexible schedule',
        [
          { name: 'Multi-visit housekeeping bundles', demoPrice: 1299 },
          { name: 'Weekly housekeeping', demoPrice: 999 },
          { name: 'Prepaid domestic-help packages', demoPrice: 1799 },
          { name: 'Recurring weekly slots', demoPrice: 899 },
        ],
      ),
    ],
  },

  // =========================================================================
  // CATEGORY 4: ELECTRICAL SERVICES
  // =========================================================================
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
        199,
        '30–45 mins',
        [
          { name: 'Switch installation and replacement', demoPrice: 149, popular: true, shortDescription: 'Modular or standard wall switch installation, tightening, or replacement.' },
          'Socket installation and replacement',
          'Switchboard repair',
          'Switchboard replacement',
          'External switchbox installation',
          'Plug replacement',
          'Fan regulator fitting',
        ],
      ),
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'fan-services',
        'Fan Services',
        'Regular, smart, BLDC, decorative, wall, exhaust, pedestal, and tower fan setup and repair.',
        'fixed',
        299,
        '30–60 mins',
        [
          'Regular fan installation and repair',
          'Smart fan installation',
          'BLDC fan installation',
          'Decorative fan installation',
          'Wall fan installation',
          'Exhaust fan installation',
          'Pedestal fan installation and repair',
          'Tower fan installation and repair',
        ],
      ),
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'lighting-services',
        'Lighting Services',
        'Tube lights, ceiling and wall fixtures, outdoor lighting, hanging lamps, chandeliers, and festive lighting.',
        'fixed',
        249,
        '30–90 mins',
        [
          'Tube light installation',
          'Ceiling light installation',
          'Bulb and holder installation',
          'Wall-mounted light installation',
          'Outdoor lighting installation',
          'Hanging light installation',
          { name: 'Chandelier installation', demoPrice: 699 },
          'Festive and string-light installation',
        ],
      ),
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'wiring-panels',
        'Wiring & Panels',
        'Internal/external wiring, casing & clip wiring, MCB/fuse/main board replacements, submeters, and changeover switches.',
        'diagnostic',
        199,
        '45–120 mins',
        [
          'Internal wiring',
          'External wiring',
          'Casing and clip wiring',
          'Wiring charged by applicable length',
          { name: 'MCB replacement', bookingModel: 'fixed', demoPrice: 249 },
          { name: 'Fuse replacement', bookingModel: 'fixed', demoPrice: 199 },
          'Main board replacement',
          'Submeter installation',
          'Three-phase changeover switch',
        ],
      ),
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'power-backup-voltage',
        'Power Backup & Voltage',
        'Inverter check-ups, servicing, repairs, fuse replacements, installations, and stabiliser setup.',
        'diagnostic',
        249,
        '45–90 mins',
        [
          'Inverter check-up',
          { name: 'Inverter servicing', bookingModel: 'fixed', demoPrice: 399 },
          'Inverter repair',
          { name: 'Fuse replacement', bookingModel: 'fixed', demoPrice: 199 },
          { name: 'Inverter installation and uninstallation', bookingModel: 'fixed', demoPrice: 599 },
          { name: 'Stabiliser installation', bookingModel: 'fixed', demoPrice: 299 },
        ],
      ),
      buildSubcategory(
        'electrician',
        'photo-electrician',
        'security-av-ev',
        'Security, AV & EV',
        'Doorbells, video door phones, wireless CCTV, TV/soundbar/home theatre setup, EV chargers, and consultations.',
        'fixed',
        399,
        '45–120 mins',
        [
          'Doorbell installation',
          'Video door phone installation',
          'Wireless CCTV installation',
          'CCTV uninstallation',
          'TV setup',
          'Soundbar setup',
          'Home theatre setup',
          { name: 'Two-wheeler EV charger installation', demoPrice: 699 },
          { name: 'Four-wheeler EV charger installation', bookingModel: 'diagnostic', demoPrice: 299 },
          { name: 'On-site electrician consultation', bookingModel: 'diagnostic', demoPrice: 149 },
        ],
      ),
    ],
  },

  // =========================================================================
  // CATEGORY 5: PLUMBING SERVICES
  // =========================================================================
  {
    slug: 'plumber',
    name: 'Plumbing Services',
    shortName: 'Plumbing',
    description:
      'Taps, showers, mixers, toilets, flush tanks, basins, drain blockages, appliance water lines, tanks, and water motors.',
    heroTitle: 'Plumbing Services',
    heroSubtitle:
      'Leakage resolution, sanitary fittings, drainage clearing, appliance water connections, and overhead tank or motor work.',
    visual: 'art-plumbing',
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
        'art-plumbing',
        'taps-mixers-showers',
        'Taps, Mixers & Showers',
        'Tap repairs & replacements, shower mixers, diverters, shower filters, and jet sprays.',
        'fixed',
        199,
        '30–60 mins',
        [
          { name: 'Tap repair', demoPrice: 179, popular: true, shortDescription: 'Fix dripping taps, spindle issues, and loose aerators across kitchen or bath.' },
          'Tap installation',
          'Tap replacement',
          'Tap accessories',
          'Shower installation and repair',
          'Shower mixer installation and repair',
          'Diverter installation and repair',
          'Shower filter installation and repair',
          'Jet spray repair and replacement',
        ],
      ),
      buildSubcategory(
        'plumber',
        'art-plumbing',
        'toilets-flush',
        'Toilets & Flush Systems',
        'Wall-mounted & floor-mounted western toilets, Indian toilets, blockages, flush tanks, and seat covers.',
        'fixed',
        299,
        '45–90 mins',
        [
          'Wall-mounted western toilet repair',
          'Floor-mounted western toilet repair',
          { name: 'Indian toilet installation', bookingModel: 'diagnostic', demoPrice: 249 },
          'Toilet blockage removal',
          'Flush tank repair',
          'External PVC flush tank replacement',
          'Toilet seat cover fitting',
        ],
      ),
      buildSubcategory(
        'plumber',
        'art-plumbing',
        'basins-sinks-drainage',
        'Basins, Sinks & Drainage',
        'Wash basin installation, leakage & blockage clearing, drain blockages, waste couplings, and drain covers.',
        'fixed',
        249,
        '30–60 mins',
        [
          'Wash basin installation',
          'Wash basin leakage repair',
          'Wash basin blockage removal',
          'Drain blockage removal',
          'Waste coupling installation',
          'Drain cover installation',
        ],
      ),
      buildSubcategory(
        'plumber',
        'art-plumbing',
        'appliance-water-lines',
        'Appliance Water Lines & Valves',
        'Connection hoses, washing machine, RO, and geyser water connections, and shut-off valve repairs.',
        'fixed',
        249,
        '30–60 mins',
        [
          'Connection hose installation',
          'Washing machine inlet setup',
          'Washing machine outlet setup',
          'RO inlet and tap point',
          'Geyser inlet connection',
          'Geyser outlet connection',
          'Shut-off valve leakage repair',
        ],
      ),
      buildSubcategory(
        'plumber',
        'art-plumbing',
        'tanks-motors-accessories',
        'Water Tanks, Motors & Accessories',
        'Overhead water tanks, water motors, air-cavity removal, bathroom holders, shelves, and plumber consultations.',
        'fixed',
        299,
        '45–120 mins',
        [
          { name: 'Overhead water tank installation', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Overhead water tank repair', bookingModel: 'diagnostic', demoPrice: 249 },
          { name: 'Water motor installation', bookingModel: 'diagnostic', demoPrice: 249 },
          'Motor air cavity removal',
          'Soap holder mounting',
          'Towel holder mounting',
          'Bathroom shelf mounting',
          { name: 'Plumber consultation', bookingModel: 'diagnostic', demoPrice: 149 },
        ],
      ),
    ],
  },

  // =========================================================================
  // CATEGORY 6: CARPENTRY & FURNITURE SERVICES
  // =========================================================================
  {
    slug: 'carpenter',
    name: 'Carpentry & Furniture',
    shortName: 'Carpentry',
    description:
      'Doors, locks, hinges, drawer channels, modular & IKEA furniture assembly, wall mounting, blinds, and childproofing.',
    heroTitle: 'Carpentry & Furniture Services',
    heroSubtitle:
      'Precision woodwork, hardware replacements, flat-pack assembly, curtain rods, blinds, and child-safety installations.',
    visual: 'art-carpentry',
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
        'art-carpentry',
        'doors-locks-hinges',
        'Doors, Locks & Hinges',
        'Wooden and sliding door work, mesh grill doors, peepholes, door closers, locks, and hinges.',
        'fixed',
        249,
        '30–90 mins',
        [
          { name: 'Wooden door installation', bookingModel: 'diagnostic', demoPrice: 249 },
          'Minor wooden door repair',
          { name: 'Major wooden door repair', bookingModel: 'diagnostic', demoPrice: 249 },
          'Sliding door repair',
          'Mesh grill door repair',
          'Peephole installation',
          'Overhead door closer installation',
          'Wall door closer installation',
          'Door lock installation',
          'Door lock repair and replacement',
          'Cupboard lock installation',
          'Cupboard lock repair and replacement',
          'Hinge fitting',
        ],
      ),
      buildSubcategory(
        'carpenter',
        'art-carpentry',
        'cupboards-drawers-shelves',
        'Cupboards, Drawers & Shelves',
        'Drawer channels, cupboard handles, wooden & glass shelves, and kitchen/balcony fittings.',
        'fixed',
        249,
        '30–60 mins',
        [
          'Drawer channel repair',
          'Drawer channel replacement',
          'Cupboard handle fitting',
          'Wooden shelf installation',
          'Glass shelf installation',
          'Kitchen fittings',
          'Balcony fittings',
        ],
      ),
      buildSubcategory(
        'carpenter',
        'art-carpentry',
        'furniture-assembly-repair',
        'Furniture Assembly & Repair',
        'Flat-pack, modular & IKEA assembly, bed/wardrobe repairs, chair wheels, polishing, and painting.',
        'fixed',
        399,
        '45–120 mins',
        [
          'Flat-pack furniture assembly',
          'Modular furniture assembly',
          'IKEA furniture assembly',
          'Bed assembly',
          'Cabinet assembly',
          'Wardrobe assembly',
          'Bed support repair',
          'Headboard repair',
          'Bed leg repair',
          'Chair wheel fitting',
          { name: 'Furniture polishing', bookingModel: 'quote' },
          { name: 'Furniture painting', bookingModel: 'quote' },
        ],
      ),
      buildSubcategory(
        'carpenter',
        'art-carpentry',
        'mounting-blinds-childproofing',
        'Mounting, Blinds & Childproofing',
        'Wall decor, mirrors, clothes hangers, curtain rods, blinds, corner guards, safety locks, and gates.',
        'fixed',
        249,
        '30–60 mins',
        [
          'Wall decor drilling and hanging',
          'Bathroom mirror mounting',
          'Ceiling-mounted clothes hanger',
          'Wall-mounted clothes hanger',
          'Door-mounted clothes hanger',
          'Curtain rod installation',
          'Motorised blind fitting',
          'Non-motorised blind fitting',
          'Corner guard installation',
          'Safety lock installation',
          'Bed fence installation',
          'Safety gate installation',
          { name: 'Carpenter consultation', bookingModel: 'diagnostic', demoPrice: 149 },
        ],
      ),
    ],
  },

  // =========================================================================
  // CATEGORY 7: PAINTING & WALL UPGRADES
  // =========================================================================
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
          { name: 'Single-wall painting', bookingModel: 'fixed', demoPrice: 1499 },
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
          { name: 'Bathroom tile grouting', bookingModel: 'fixed', demoPrice: 899 },
          { name: 'Kitchen tile grouting', bookingModel: 'fixed', demoPrice: 899 },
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
          { name: 'Home makeover consultation', bookingModel: 'diagnostic', demoPrice: 299 },
          { name: 'On-site home makeover visit', bookingModel: 'diagnostic', demoPrice: 299 },
        ],
        true,
      ),
    ],
  },

  // =========================================================================
  // CATEGORY 8: CONSTRUCTION & RENOVATION (PROJECT-BASED QUOTATION MARKETPLACE)
  // =========================================================================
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
