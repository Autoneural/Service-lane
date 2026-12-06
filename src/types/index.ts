export type BookingModel = 'fixed' | 'diagnostic' | 'subscription' | 'quote';

export type CategorySlug =
  | 'appliance-repair'
  | 'cleaning-pest'
  | 'instant-help'
  | 'electrician'
  | 'plumber'
  | 'carpenter'
  | 'painting-walls'
  | 'construction-renovation';

export type VisualKind =
  | 'photo-cleaning'
  | 'photo-ac'
  | 'photo-electrician'
  | 'photo-painting'
  | 'photo-villa'
  | 'photo-construction'
  | 'photo-domestic'
  | 'photo-plumbing'
  | 'photo-carpentry';

export interface ServiceItem {
  id: string;
  slug: string;
  name: string;
  categorySlug: CategorySlug;
  subcategoryId: string;
  subcategoryName: string;
  shortDescription: string;
  bookingModel: BookingModel;
  /** Editable demonstration base price in INR; undefined when price is confirmed on inspection or quote */
  demoPrice?: number;
  priceLabel: string;
  durationEstimate?: string;
  popular?: boolean;
  supportsBrandSelection?: boolean;
  inclusions: string[];
  visual: VisualKind;
}

export interface Subcategory {
  id: string;
  name: string;
  description: string;
  services: ServiceItem[];
}

export interface ServiceCategory {
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  heroTitle: string;
  heroSubtitle: string;
  visual: VisualKind;
  consultationNote?: string;
  siteSurveyRequired?: boolean;
  subcategories: Subcategory[];
  processSteps: { title: string; detail: string }[];
  faqs: { question: string; answer: string }[];
}

export interface LocationSelection {
  city: string;
  locality: string;
  pinCode: string;
  addressLine?: string;
  landmark?: string;
  label?: string;
}

export interface SavedAddress extends LocationSelection {
  id: string;
  label: string;
  addressLine: string;
  isDefault?: boolean;
}

export interface CartItem {
  cartItemId: string;
  serviceId: string;
  serviceSlug: string;
  serviceName: string;
  categorySlug: CategorySlug;
  subcategoryName: string;
  bookingModel: BookingModel;
  quantity: number;
  demoPrice?: number;
  priceLabel: string;
  preferredDate: string;
  preferredSlot: string;
  location: LocationSelection;
  /** Optional model-specific booking options */
  packageVariant?: string;
  issueType?: string;
  issueDescription?: string;
  durationHours?: string;
  visitsCount?: number;
  scheduleFrequency?: string;
  paintBrand?: string;
  notes?: string;
}

export type BookingStatus =
  | 'Request Submitted'
  | 'Pending Review'
  | 'Quote Ready'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export type PaymentMethod = 'upi' | 'card' | 'cash_after_service';

export type PaymentStatus =
  | 'unpaid'
  | 'pending'
  | 'paid'
  | 'partially_refunded'
  | 'refunded'
  | 'failed';

export interface BookingRecord {
  id: string;
  referenceNumber: string;
  createdAt: string;
  status: BookingStatus;
  customerName: string;
  mobile: string;
  email: string;
  address: string;
  pinCode: string;
  city: string;
  bookingNotes?: string;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  items: CartItem[];
  demoSubtotal: number;
  subtotalPaise?: number;
  taxPaise?: number;
  totalPaise?: number;
  hasUnpricedItems: boolean;
}

export interface UploadedMediaFile {
  id: string;
  name: string;
  size: number;
  type: string;
  isVideo: boolean;
  previewUrl: string;
  progress: number;
}

export interface CustomCleaningFormData {
  fullName: string;
  mobile: string;
  email: string;
  city: string;
  locality: string;
  pinCode: string;
  propertyAddress: string;
  propertyType: string;
  approxAreaSqFt: string;
  floors: string;
  bedrooms: string;
  bathrooms: string;
  balconies: string;
  furnishingStatus: 'Furnished' | 'Unfurnished' | 'Semi-Furnished';
  occupancyStatus: 'Occupied' | 'Vacant';
  cleaningRequirements: string[];
  customDescription: string;
  mediaFiles: UploadedMediaFile[];
  preferredDate: string;
  preferredTime: string;
  urgency: 'Flexible' | 'Within 7 days' | 'Urgent';
}

export interface CustomCleaningRequest {
  id: string;
  referenceNumber: string;
  createdAt: string;
  status: BookingStatus;
  data: Omit<CustomCleaningFormData, 'mediaFiles'> & {
    photoCount: number;
    mediaNames: string[];
    previewThumbnails: string[];
  };
}

export interface ConstructionQuoteFormData {
  fullName: string;
  mobile: string;
  email: string;
  projectLocation: string;
  propertyType: string;
  projectType: string;
  approxAreaSqFt: string;
  currentCondition: string;
  workDescription: string;
  budgetRange: string;
  expectedStartDate: string;
  expectedTimeline: string;
  projectPhotos: UploadedMediaFile[];
  designDocNames: string[];
}

export interface ConstructionQuoteRequest {
  id: string;
  referenceNumber: string;
  createdAt: string;
  status: BookingStatus;
  data: Omit<ConstructionQuoteFormData, 'projectPhotos'> & {
    photoCount: number;
    photoNames: string[];
    previewThumbnails: string[];
  };
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  mobile: string;
  emailVerified?: boolean;
  hasPassword?: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'error';
}

export interface ContactFormPayload {
  name: string;
  mobile: string;
  email?: string;
  subject: string;
  message: string;
}
