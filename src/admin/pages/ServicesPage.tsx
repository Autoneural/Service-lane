import React, { useCallback, useEffect, useState } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { adminApi, formatINR } from '../../services/api';
import type { AdminService } from '../adminTypes';
import { Badge, Button, ErrorState, Field, PageHeader, PageLoader, Panel, inputClass } from '../components/ui';

export const AdminServicesPage: React.FC = () => {
  const [services, setServices] = useState<AdminService[]>([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [editing, setEditing] = useState<AdminService | null>(null);
  const [price, setPrice] = useState('');
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setError('');
    adminApi
      .get<{ services: AdminService[] }>('/admin/services')
      .then((result) => setServices(result.services))
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load catalogue'));
  }, []);

  useEffect(load, [load]);

  const categories = [...new Set(services.map((s) => s.categoryName))].sort();
  const filtered = services.filter((service) => {
    if (category !== 'all' && service.categorySlug !== category) return false;
    if (!search.trim()) return true;
    const needle = search.toLowerCase();
    return service.name.toLowerCase().includes(needle) || service.categoryName.toLowerCase().includes(needle);
  });

  const openEdit = (service: AdminService) => {
    setEditing(service);
    setPrice(service.effectivePricePaise ? String(service.effectivePricePaise / 100) : '');
    setLabel(service.priceLabel ?? '');
  };

  const saveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminApi.patch(`/admin/services/${editing.slug}`, {
        demoPriceRupees: Number(price) || 0,
        priceLabel: label.trim() || undefined,
      });
      setEditing(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save price');
    } finally {
      setSaving(false);
    }
  };

  const resetOverride = async (service: AdminService) => {
    setSaving(true);
    try {
      await adminApi.del(`/admin/services/${service.slug}/override`);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset price');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Catalogue"
        subtitle={`${services.length} services · ${services.filter((s) => s.overridden).length} price overrides applied`}
      />

      {error && <ErrorState message={error} onRetry={load} />}

      <Panel>
        <div className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-[#E5EAE3]">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA79F]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputClass} w-auto`}>
            <option value="all">All categories</option>
            {categories.map((name) => {
              const slug = services.find((s) => s.categoryName === name)?.categorySlug ?? name;
              return (
                <option key={name} value={slug}>
                  {name}
                </option>
              );
            })}
          </select>
        </div>

        {!services.length && !error && <PageLoader />}

        {filtered.length > 0 && (
          <div className="overflow-x-auto max-h-[70vh]">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="text-left text-[11px] uppercase tracking-wide text-[#7A8A80] border-b border-[#E5EAE3]">
                  <th className="px-5 py-3 font-semibold">Service</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Model</th>
                  <th className="px-5 py-3 font-semibold text-right">Price</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAE3]">
                {filtered.map((service) => (
                  <tr key={service.slug} className="hover:bg-[#F7F8F4] transition-colors">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#17231C] text-[13px]">{service.name}</p>
                      {service.overridden && (
                        <span className="text-[11px] text-[#153F2D] font-semibold">admin price applied</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#526258]">{service.categoryName}</td>
                    <td className="px-5 py-3">
                      <Badge className="bg-gray-50 text-gray-600 border-gray-200">{service.bookingModel}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right font-bold tabular-nums text-[13px]">
                      {service.effectivePriceFormatted ?? service.priceLabel ?? 'On request'}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => openEdit(service)}>
                        Set price
                      </Button>{' '}
                      {service.overridden && (
                        <Button
                          variant="ghost"
                          className="px-3 py-1.5 text-xs"
                          disabled={saving}
                          onClick={() => resetOverride(service)}
                          title="Reset to catalogue price"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {services.length > 0 && filtered.length === 0 && (
          <p className="px-5 py-8 text-sm text-[#7A8A80] text-center">No services match that search.</p>
        )}
      </Panel>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#17231C]/45" onClick={() => setEditing(null)} aria-hidden="true" />
          <form
            onSubmit={saveOverride}
            role="dialog"
            aria-modal="true"
            className="relative bg-white rounded-2xl border border-[#E5EAE3] shadow-2xl w-full max-w-md p-5 space-y-4"
          >
            <div>
              <h2 className="text-sm font-bold text-[#17231C]">Set price</h2>
              <p className="text-[11px] text-[#7A8A80] mt-0.5">
                {editing.name} · currently {editing.effectivePriceFormatted ?? 'on request'}
              </p>
            </div>
            <Field label="Price (₹)" htmlFor="svc-price" hint="Overrides the catalogue price on the storefront.">
              <input
                id="svc-price"
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Price label (optional)" htmlFor="svc-label" hint='Shown instead of a number, e.g. "From ₹499".'>
              <input
                id="svc-label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="From ₹499"
                className={inputClass}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save price'}
              </Button>
            </div>
            <p className="text-[11px] text-[#9AA79F] text-right">
              {formatINR(Math.round(Number(price || 0) * 100))} per unit
            </p>
          </form>
        </div>
      )}
    </div>
  );
};