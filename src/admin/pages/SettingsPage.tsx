import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, KeyRound } from 'lucide-react';
import { adminApi } from '../../services/api';
import type { SettingsResponse } from '../adminTypes';
import { Badge, Button, ErrorState, Field, PageHeader, PageLoader, Panel, PanelHeader, inputClass } from '../components/ui';

const LABELS: Record<string, string> = {
  storeName: 'Store name',
  supportEmail: 'Support email',
  supportPhone: 'Support phone',
  taxPercent: 'Tax (%)',
  serviceableCities: 'Serviceable cities',
  onlinePaymentsEnabled: 'Online payments',
  codEnabled: 'Cash after service',
};

export const AdminSettingsPage: React.FC = () => {
  const [data, setData] = useState<SettingsResponse | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [paymentMode, setPaymentMode] = useState<'live' | 'simulated' | null>(null);

  const load = useCallback(() => {
    setError('');
    adminApi
      .get<SettingsResponse>('/admin/settings')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load settings'));
    adminApi
      .get<{ paymentMode: 'live' | 'simulated' }>('/config')
      .then((config) => setPaymentMode(config.paymentMode))
      .catch(() => undefined);
  }, []);

  useEffect(load, [load]);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!data) return;
    const form = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {};
    for (const key of data.editableKeys) {
      const raw = form.get(key);
      if (raw === null) continue;
      if (key === 'taxPercent') body[key] = Number(raw);
      else if (key === 'serviceableCities') body[key] = String(raw).split(',').map((s) => s.trim()).filter(Boolean);
      else if (key === 'onlinePaymentsEnabled' || key === 'codEnabled') body[key] = raw === 'on' || raw === '1';
      else body[key] = String(raw);
    }

    setSaving(true);
    setSaved(false);
    try {
      const result = await adminApi.patch<{ settings: Record<string, string> }>('/admin/settings', body);
      setData((current) => (current ? { ...current, settings: result.settings } : current));
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <PageLoader label="Loading settings…" />;

  const cities = (() => {
    try {
      const parsed = JSON.parse(data.settings.serviceableCities ?? '[]');
      return Array.isArray(parsed) ? parsed.join(', ') : '';
    } catch {
      return data.settings.serviceableCities ?? '';
    }
  })();

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" subtitle="Store details, tax and payment preferences." />

      {error && <ErrorState message={error} onRetry={load} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel className="lg:col-span-2">
          <PanelHeader title="Store" />
          <form onSubmit={save} className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={LABELS.storeName} htmlFor="st-storeName">
                <input
                  id="st-storeName"
                  name="storeName"
                  defaultValue={data.settings.storeName}
                  className={inputClass}
                />
              </Field>
              <Field label={LABELS.taxPercent} htmlFor="st-taxPercent" hint="Applied to priced bookings at checkout.">
                <input
                  id="st-taxPercent"
                  name="taxPercent"
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  defaultValue={data.settings.taxPercent}
                  className={inputClass}
                />
              </Field>
              <Field label={LABELS.supportEmail} htmlFor="st-supportEmail">
                <input
                  id="st-supportEmail"
                  name="supportEmail"
                  type="email"
                  defaultValue={data.settings.supportEmail}
                  className={inputClass}
                />
              </Field>
              <Field label={LABELS.supportPhone} htmlFor="st-supportPhone">
                <input
                  id="st-supportPhone"
                  name="supportPhone"
                  defaultValue={data.settings.supportPhone}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field
              label={LABELS.serviceableCities}
              htmlFor="st-cities"
              hint="Comma separated — these appear in the city selector."
            >
              <input id="st-cities" name="serviceableCities" defaultValue={cities} className={inputClass} />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-2.5 rounded-xl border border-[#E5EAE3] px-4 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="onlinePaymentsEnabled"
                  defaultChecked={data.settings.onlinePaymentsEnabled === '1'}
                  className="w-4 h-4 accent-[#153F2D]"
                />
                <span className="text-sm text-[#17231C]">Accept online payments</span>
              </label>
              <label className="flex items-center gap-2.5 rounded-xl border border-[#E5EAE3] px-4 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="codEnabled"
                  defaultChecked={data.settings.codEnabled === '1'}
                  className="w-4 h-4 accent-[#153F2D]"
                />
                <span className="text-sm text-[#17231C]">Allow cash after service</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-3">
              {saved && <span className="text-xs font-semibold text-[#153F2D]">Saved</span>}
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </form>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <PanelHeader title="Payments" />
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#526258]">Razorpay mode</span>
                <Badge
                  className={
                    paymentMode === 'live'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }
                >
                  {paymentMode === 'live' ? 'Live' : 'Test mode'}
                </Badge>
              </div>
              {paymentMode && (
                <div className="rounded-xl bg-[#F7F8F4] border border-[#E5EAE3] p-3.5 text-xs text-[#526258] space-y-1.5">
                  <p className="flex items-center gap-1.5 font-semibold text-[#17231C]">
                    <CreditCard className="w-3.5 h-3.5" />
                    {paymentMode === 'live' ? 'Live keys configured' : 'No live keys yet'}
                  </p>
                  <p>
                    {paymentMode === 'live'
                      ? 'Customers are charged through Razorpay and payments verify against real signatures.'
                      : 'Payments run in simulation: orders are created locally, checkout is stubbed, and the whole flow is demoable end to end.'}
                  </p>
                </div>
              )}
              <p className="flex items-start gap-1.5 text-[11px] text-[#9AA79F]">
                <KeyRound className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                Keys live in the server <code className="font-mono">.env</code> as RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
                and RAZORPAY_WEBHOOK_SECRET. Add them and restart the API to go live.
              </p>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Account" />
            <div className="p-5">
              <ChangePassword />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
};

const ChangePassword: React.FC = () => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await adminApi.post('/admin/auth/change-password', { currentPassword: current, newPassword: next });
      setMessage('Password updated.');
      setCurrent('');
      setNext('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Current password" htmlFor="pw-current">
        <input
          id="pw-current"
          type="password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className={inputClass}
          required
        />
      </Field>
      <Field label="New password" htmlFor="pw-next" hint="At least 8 characters.">
        <input
          id="pw-next"
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className={inputClass}
          minLength={8}
          required
        />
      </Field>
      {message && <p className="text-xs font-semibold text-[#153F2D]">{message}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <Button type="submit" variant="secondary" disabled={saving} className="w-full">
        {saving ? 'Updating…' : 'Change password'}
      </Button>
    </form>
  );
};