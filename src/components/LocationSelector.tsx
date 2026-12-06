import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, X, Check, Home } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SERVICEABLE_CITIES } from '../data/storefrontData';
import { isValidPinCode } from '../utils/marketplace';

interface LocationSelectorProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({ isOpen, onClose }) => {
  const { location, setLocation, savedAddresses, config } = useApp();
  const [city, setCity] = useState(location.city);
  const [locality, setLocality] = useState(location.locality);
  const [pinCode, setPinCode] = useState(location.pinCode);
  const [error, setError] = useState('');

  const availableCities = useMemo(() => {
    const configured = config?.serviceableCities;
    if (!configured || configured.length === 0) return SERVICEABLE_CITIES;
    const filtered = SERVICEABLE_CITIES.filter((c) => configured.includes(c.city));
    return filtered.length > 0 ? filtered : SERVICEABLE_CITIES;
  }, [config?.serviceableCities]);

  useEffect(() => {
    if (!isOpen) return;
    setCity(location.city);
    setLocality(location.locality);
    setPinCode(location.pinCode);
    setError('');
  }, [isOpen, location.city, location.locality, location.pinCode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const selectedCityInfo = availableCities.find((c) => c.city === city);

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const match = availableCities.find((c) => c.city === nextCity);
    if (match) {
      setLocality(match.localities[0]);
      setPinCode(match.defaultPin);
    }
    setError('');
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim() || !locality.trim()) {
      setError('Please enter both city and area or locality.');
      return;
    }
    if (!isValidPinCode(pinCode)) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }
    setLocation({
      city: city.trim(),
      locality: locality.trim(),
      pinCode: pinCode.trim(),
      label: `${locality.trim()}, ${city.trim()}`,
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#0D1E16]/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="animate-sl-scale-in relative z-10 w-full max-w-lg rounded-2xl bg-white border border-[#E5EAE3] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAE3]">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-[#153F2D]" aria-hidden="true" />
            <h2 id="location-modal-title" className="text-lg font-bold text-[#17231C]">
              Select Service Location
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location selector"
            className="p-2 rounded-lg text-[#526258] hover:bg-[#F7F8F4] hover:text-[#17231C] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {savedAddresses.length > 0 && (
          <>
          <div>
            <h3 className="text-sm font-semibold text-[#17231C] mb-3">Saved Addresses</h3>
            <div className="space-y-2">
              {savedAddresses.map((addr) => {
                const isSelected =
                  location.city === addr.city &&
                  location.locality === addr.locality &&
                  location.pinCode === addr.pinCode;
                return (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setLocation({
                        city: addr.city,
                        locality: addr.locality,
                        pinCode: addr.pinCode,
                        addressLine: addr.addressLine,
                        label: addr.label,
                      });
                      onClose();
                    }}
                    className={`w-full text-left flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                      isSelected
                        ? 'border-[#153F2D] bg-[#EAF2E9]'
                        : 'border-[#E5EAE3] hover:border-[#245B40]/50 hover:bg-[#F7F8F4]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Home className="w-4 h-4 text-[#153F2D] shrink-0 mt-1" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold text-[#17231C]">{addr.label}</p>
                        <p className="text-xs text-[#526258] mt-0.5">
                          {addr.addressLine}, {addr.locality}, {addr.city} — {addr.pinCode}
                        </p>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#153F2D] shrink-0 mt-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-[#E5EAE3]" />
          </>
          )}

          <form onSubmit={handleApplyCustom} className="space-y-4">
            <h3 className="text-sm font-semibold text-[#17231C]">Enter City, Locality & PIN Code</h3>

            <div>
              <label htmlFor="loc-city" className="block text-xs font-medium text-[#526258] mb-1.5">
                City
              </label>
              <select
                id="loc-city"
                value={city}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C] focus:border-[#153F2D] focus:outline-none"
              >
                {availableCities.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="loc-locality" className="block text-xs font-medium text-[#526258] mb-1.5">
                  Area / Locality
                </label>
                <input
                  id="loc-locality"
                  type="text"
                  value={locality}
                  onChange={(e) => {
                    setLocality(e.target.value);
                    setError('');
                  }}
                  placeholder="e.g. Salt Lake"
                  className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C] focus:border-[#153F2D] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="loc-pin" className="block text-xs font-medium text-[#526258] mb-1.5">
                  PIN Code
                </label>
                <input
                  id="loc-pin"
                  type="text"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => {
                    setPinCode(e.target.value.replace(/\D/g, ''));
                    setError('');
                  }}
                  placeholder="6-digit PIN"
                  className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums focus:border-[#153F2D] focus:outline-none"
                />
              </div>
            </div>

            {selectedCityInfo && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedCityInfo.localities.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLocality(loc)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors ${
                      locality === loc
                        ? 'bg-[#153F2D] text-white border-[#153F2D]'
                        : 'bg-[#F7F8F4] text-[#17231C] border-[#E5EAE3] hover:border-[#245B40]'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            )}

            {error && <p className="text-xs font-medium text-red-700">{error}</p>}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-[#E5EAE3] text-sm font-medium text-[#17231C] hover:bg-[#F7F8F4] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40] transition-colors"
              >
                Confirm Location
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
