import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Instagram, Facebook, Linkedin, Youtube, ShieldCheck } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/media';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#153F2D] text-[#EAF2E9] pb-20 md:pb-0">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/15">
          <div className="lg:col-span-1 space-y-4">
            <Link to="/" className="inline-block bg-white rounded-xl px-3 py-2">
              <img
                src={BRAND_LOGO_URL}
                alt="ServiceLane — Your Home. Our Responsibility."
                className="h-9 w-auto object-contain"
              />
            </Link>
            <p className="text-sm text-[#EAF2E9]/85 leading-relaxed">
              Every Home Service, One Trusted Lane. Discover everyday home care, large-property custom cleaning, and structured renovation quotations.
            </p>
            <div className="space-y-2 text-xs text-[#EAF2E9]/80 pt-1">
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#F5C542] shrink-0" aria-hidden="true" />
                <span>+91 80 4000 1000</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#F5C542] shrink-0" aria-hidden="true" />
                <span>care@servicelane.in</span>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#F5C542] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Indiranagar, Bengaluru 560038</span>
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              {[
                { label: 'Instagram', icon: Instagram, to: '/contact' },
                { label: 'Facebook', icon: Facebook, to: '/contact' },
                { label: 'LinkedIn', icon: Linkedin, to: '/contact' },
                { label: 'YouTube', icon: Youtube, to: '/contact' },
              ].map(({ label, icon: Icon, to }) => (
                <Link
                  key={label}
                  to={to}
                  aria-label={`ServiceLane on ${label}`}
                  className="p-2 rounded-lg bg-white/10 text-[#EAF2E9] hover:bg-[#F5C542] hover:text-[#17231C] transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </Link>
              ))}
            </div>
          </div>

          {/* Column 2: Company */}
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide mb-4">Company</h3>
            <ul className="space-y-2.5 text-sm text-[#EAF2E9]/80">
              <li><Link to="/about" className="hover:text-[#F5C542] transition-colors">About ServiceLane</Link></li>
              <li><Link to="/contact" className="hover:text-[#F5C542] transition-colors">Contact Us</Link></li>
              <li><Link to="/#how-it-works" className="hover:text-[#F5C542] transition-colors">How It Works</Link></li>
              <li><Link to="/contact?topic=careers" className="hover:text-[#F5C542] transition-colors">Careers</Link></li>
              <li><Link to="/custom-cleaning" className="hover:text-[#F5C542] transition-colors">Custom Cleaning Quotes</Link></li>
            </ul>
          </div>

          {/* Column 3: Services */}
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide mb-4">Services</h3>
            <ul className="space-y-2.5 text-sm text-[#EAF2E9]/80">
              <li><Link to="/services/appliance-repair" className="hover:text-[#F5C542] transition-colors">AC & Appliance</Link></li>
              <li><Link to="/services/cleaning-pest" className="hover:text-[#F5C542] transition-colors">Cleaning & Pest Control</Link></li>
              <li><Link to="/services/instant-help" className="hover:text-[#F5C542] transition-colors">On-Demand Domestic Help</Link></li>
              <li><Link to="/services/electrician" className="hover:text-[#F5C542] transition-colors">Electrician</Link></li>
              <li><Link to="/services/plumber" className="hover:text-[#F5C542] transition-colors">Plumbing</Link></li>
              <li><Link to="/services/carpenter" className="hover:text-[#F5C542] transition-colors">Carpentry</Link></li>
              <li><Link to="/services/painting-walls" className="hover:text-[#F5C542] transition-colors">Painting</Link></li>
              <li><Link to="/services/construction-renovation" className="hover:text-[#F5C542] transition-colors">Construction & Renovation</Link></li>
            </ul>
          </div>

          {/* Column 4: Customer Support */}
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide mb-4">Customer Support</h3>
            <ul className="space-y-2.5 text-sm text-[#EAF2E9]/80">
              <li><Link to="/contact" className="hover:text-[#F5C542] transition-colors">Help Centre</Link></li>
              <li><Link to="/#faqs" className="hover:text-[#F5C542] transition-colors">FAQs</Link></li>
              <li><Link to="/my-bookings" className="hover:text-[#F5C542] transition-colors">Booking Support</Link></li>
              <li><Link to="/about#policies" className="hover:text-[#F5C542] transition-colors">Cancellation Policy</Link></li>
              <li><Link to="/request-quote" className="hover:text-[#F5C542] transition-colors">Request a Project Quote</Link></li>
            </ul>
          </div>

          {/* Column 5: Legal */}
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide mb-4">Legal</h3>
            <ul className="space-y-2.5 text-sm text-[#EAF2E9]/80">
              <li><Link to="/about#privacy" className="hover:text-[#F5C542] transition-colors">Privacy Policy</Link></li>
              <li><Link to="/about#terms" className="hover:text-[#F5C542] transition-colors">Terms & Conditions</Link></li>
              <li><Link to="/about#refund" className="hover:text-[#F5C542] transition-colors">Refund Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#EAF2E9]/70">
          <p>© {new Date().getFullYear()} ServiceLane Home Care. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <p>Payments are processed securely by Razorpay.</p>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/25 text-[#EAF2E9] text-xs font-semibold hover:bg-[#F5C542] hover:text-[#17231C] hover:border-[#F5C542] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Admin Console
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
