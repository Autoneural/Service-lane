import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, Phone, MapPin, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead, buildBreadcrumbSchema, buildLocalBusinessSchema } from '../components/SeoHead';
import { storefront } from '../services/api';
import { isValidEmail, isValidIndianMobile } from '../utils/marketplace';

const TOPIC_PARAM_MAP: Record<string, string> = {
  careers: 'Partnership & Careers',
  cleaning: 'Custom Cleaning Quote',
  renovation: 'Construction & Renovation',
  feedback: 'General Feedback',
  support: 'Booking Support',
};

export const ContactPage: React.FC = () => {
  const { addToast } = useApp();
  const [searchParams] = useSearchParams();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(() => {
    const param = searchParams.get('topic')?.toLowerCase() ?? '';
    return TOPIC_PARAM_MAP[param] ?? 'Booking Support';
  });

  useEffect(() => {
    const param = searchParams.get('topic')?.toLowerCase() ?? '';
    if (param && TOPIC_PARAM_MAP[param]) {
      setTopic(TOPIC_PARAM_MAP[param]);
    }
  }, [searchParams]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!isValidIndianMobile(mobile)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please enter a message (minimum 10 characters).');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const result = await storefront.submitContact({ name: name.trim(), mobile, email, subject: topic, message: message.trim() });
      setSent(true);
      setReference(result.lead.referenceNumber);
      addToast('Message received', `Reference ${result.lead.referenceNumber} — our team will call you back.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      <SeoHead
        title="Contact ServiceLane — Booking Support, Quotes & Careers"
        description="Reach ServiceLane customer support at info@servicelane.in, official.servicelane15@gmail.com, or +91 74391 19231 for booking help, villa cleaning quotes, and home renovation enquiries."
        canonicalPath="/contact"
        schemaGraph={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Contact', path: '/contact' },
          ]),
          {
            '@type': 'ContactPage',
            name: 'Contact ServiceLane',
            url: 'https://servicelane.in/contact',
            mainEntity: buildLocalBusinessSchema(),
          },
        ]}
      />
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-semibold text-[#245B40]">Help Centre & Inquiries</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17231C]">
          Contact ServiceLane
        </h1>
        <p className="text-sm sm:text-base text-[#526258] leading-relaxed">
          Have a question about standard bookings, large-property custom cleaning, residential construction, or partnerships? Reach out below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-[#153F2D] text-white p-6 sm:p-8 space-y-6">
            <h2 className="font-display text-xl font-bold">Contact Details</h2>
            <div className="space-y-4 text-sm text-[#EAF2E9]">
              <p className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#F5C542] shrink-0 mt-0.5" />
                <span>
                  <strong className="block text-white">Customer Support Helpline</strong>
                  <a href="tel:+917439119231" className="hover:text-[#F5C542] transition-colors">+91 74391 19231</a>
                </span>
              </p>
              <p className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#F5C542] shrink-0 mt-0.5" />
                <span>
                  <strong className="block text-white">Email Support</strong>
                  <a href="mailto:info@servicelane.in" className="block hover:text-[#F5C542] transition-colors">info@servicelane.in</a>
                  <a href="mailto:official.servicelane15@gmail.com" className="block text-[#EAF2E9]/85 hover:text-[#F5C542] transition-colors">official.servicelane15@gmail.com</a>
                </span>
              </p>
              <p className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#F5C542] shrink-0 mt-0.5" />
                <span>
                  <strong className="block text-white">Office Address</strong>
                  Sector II, Salt Lake, Kolkata, West Bengal — 700064
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {sent ? (
            <div className="rounded-2xl bg-white border border-[#153F2D]/25 p-8 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF2E9] text-[#153F2D] flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#17231C]">
                Message Received
              </h2>
              <p className="text-sm text-[#526258] leading-relaxed">
                Thank you, {name}. Your inquiry regarding <strong>{topic}</strong> has been logged with our team.
                {reference && (
                  <>
                    {' '}
                    Your reference number is <strong className="text-[#153F2D]">{reference}</strong>.
                  </>
                )}{' '}
                We will get back to you on {mobile}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setMessage('');
                }}
                className="px-5 py-2.5 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40]"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl bg-white border border-[#E5EAE3] p-6 sm:p-8 space-y-5"
            >
              <h2 className="font-display text-xl font-bold text-[#17231C]">Send Us a Message</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ct-name" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="ct-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ct-mobile" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    id="ct-mobile"
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="ct-email" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="ct-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ct-topic" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                    Topic
                  </label>
                  <select
                    id="ct-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="Booking Support">Booking Support</option>
                    <option value="Custom Cleaning Quote">Custom Cleaning Quote</option>
                    <option value="Construction & Renovation">Construction & Renovation</option>
                    <option value="Careers / Partner Onboarding">Careers / Partner Onboarding</option>
                    <option value="General Inquiry">General Inquiry</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ct-msg" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                  Message *
                </label>
                <textarea
                  id="ct-msg"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us how we can assist you..."
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Sending…' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
