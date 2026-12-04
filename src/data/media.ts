import { VisualKind } from '../types';
import heroCleaningImg from '../assets/images/hero_deep_cleaning_1795942280057.jpg';
import heroAcImg from '../assets/images/hero_ac_appliance_1795942280782.jpg';
import heroElectricianImg from '../assets/images/hero_electrician_service_1795942282714.jpg';
import heroPaintingImg from '../assets/images/hero_house_painting_1795942283904.jpg';
import heroVillaImg from '../assets/images/hero_villa_cleaning_1795942284520.jpg';
import heroConstructionImg from '../assets/images/hero_construction_renovation_1795942285854.jpg';
import heroDomesticImg from '../assets/images/hero_domestic_help_1795942340000.jpg';
import heroPlumbingImg from '../assets/images/hero_plumbing_services_1795942341000.jpg';
import heroCarpentryImg from '../assets/images/hero_carpentry_1795942342000.jpg';

export const BRAND_LOGO_URL = '/assets/aistudio/ServiceLane_Home_Care_Logo_8bd29221.png';

export const MEDIA_PHOTOS: Record<
  | 'photo-cleaning'
  | 'photo-ac'
  | 'photo-electrician'
  | 'photo-painting'
  | 'photo-villa'
  | 'photo-construction'
  | 'photo-domestic'
  | 'photo-plumbing'
  | 'photo-carpentry',
  { src: string; alt: string }
> = {
  'photo-cleaning': {
    src: heroCleaningImg,
    alt: 'ServiceLane technicians deep cleaning a contemporary sunlit living room with commercial vacuum equipment',
  },
  'photo-ac': {
    src: heroAcImg,
    alt: 'Technician in dark green uniform servicing a wall-mounted split air conditioner with pressure gauge and wash jacket',
  },
  'photo-electrician': {
    src: heroElectricianImg,
    alt: 'Electrician testing modular wall switches and architectural lighting with an insulated screwdriver and multimeter',
  },
  'photo-painting': {
    src: heroPaintingImg,
    alt: 'Professional painters applying warm neutral wall paint with rollers and protective drop sheets inside a home',
  },
  'photo-villa': {
    src: heroVillaImg,
    alt: 'Expansive freshly cleaned multi-floor Indian villa living room with polished marble floors and clean sofa set',
  },
  'photo-construction': {
    src: heroConstructionImg,
    alt: 'Modern residential kitchen renovation with architectural blueprints, stone swatches, and civil specialist inspecting finish',
  },
  'photo-domestic': {
    src: heroDomesticImg,
    alt: 'Household helper carrying a cleaning caddy and broom through a bright modern kitchen',
  },
  'photo-plumbing': {
    src: heroPlumbingImg,
    alt: 'Plumber tightening a sink trap and water supply lines under a bathroom basin',
  },
  'photo-carpentry': {
    src: heroCarpentryImg,
    alt: 'Carpenter shaping a wooden board with a chisel on a workbench covered in curls of shaving',
  },
};

export interface HeroSlide {
  id: string;
  themeLabel: string;
  shortLabel: string;
  headline: string;
  description: string;
  visual: VisualKind;
  primaryCtaLabel: string;
  primaryCtaTo: string;
  secondaryCtaLabel: string;
  secondaryCtaTo: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-deep-cleaning',
    themeLabel: 'Home Deep Cleaning',
    shortLabel: 'Deep Cleaning',
    headline: 'Your Home Deserves Professional Care.',
    description:
      'Book trusted professionals for cleaning, repairs, maintenance and more.',
    visual: 'photo-cleaning',
    primaryCtaLabel: 'Explore All Services',
    primaryCtaTo: '/services',
    secondaryCtaLabel: 'Get a Custom Quote',
    secondaryCtaTo: '/custom-cleaning',
  },
  {
    id: 'slide-custom-cleaning',
    themeLabel: 'Large Property & Villa Cleaning',
    shortLabel: 'Big Homes',
    headline: 'Big Home? Big Cleaning Requirements?',
    description:
      'Get a personalised cleaning plan and quotation for your entire property.',
    visual: 'photo-villa',
    primaryCtaLabel: 'Explore All Services',
    primaryCtaTo: '/services/cleaning-pest',
    secondaryCtaLabel: 'Get a Custom Quote',
    secondaryCtaTo: '/custom-cleaning',
  },
  {
    id: 'slide-construction',
    themeLabel: 'Construction & Renovation',
    shortLabel: 'Renovation',
    headline: 'From Small Repairs to Complete Renovations.',
    description:
      'Professional home improvement, construction and renovation solutions.',
    visual: 'photo-construction',
    primaryCtaLabel: 'Explore All Services',
    primaryCtaTo: '/services/construction-renovation',
    secondaryCtaLabel: 'Get a Custom Quote',
    secondaryCtaTo: '/request-quote',
  },
  {
    id: 'slide-ac-appliance',
    themeLabel: 'AC & Appliance Care',
    shortLabel: 'AC & Appliances',
    headline: 'One Platform. Every Home Service.',
    description:
      'Find reliable professionals for all your everyday home needs.',
    visual: 'photo-ac',
    primaryCtaLabel: 'Explore All Services',
    primaryCtaTo: '/services/appliance-repair',
    secondaryCtaLabel: 'Get a Custom Quote',
    secondaryCtaTo: '/request-quote',
  },
  {
    id: 'slide-electrical-plumbing',
    themeLabel: 'Electrical, Plumbing & Carpentry',
    shortLabel: 'Repairs & Wiring',
    headline: 'Everyday Home Repairs, Handled Clearly.',
    description:
      'Switchboards, lighting, plumbing fixtures, carpentry fittings, and transparent technician visits.',
    visual: 'photo-electrician',
    primaryCtaLabel: 'Explore All Services',
    primaryCtaTo: '/services/electrician',
    secondaryCtaLabel: 'Get a Custom Quote',
    secondaryCtaTo: '/request-quote',
  },
  {
    id: 'slide-painting',
    themeLabel: 'Painting & Wall Upgrades',
    shortLabel: 'Painting',
    headline: 'Fresh Finishes Built Around Your Space.',
    description:
      'Interior rooms, exterior walls, waterproofing, and decorative wall panels with curated paint selections.',
    visual: 'photo-painting',
    primaryCtaLabel: 'Explore All Services',
    primaryCtaTo: '/services/painting-walls',
    secondaryCtaLabel: 'Get a Custom Quote',
    secondaryCtaTo: '/request-quote',
  },
];
