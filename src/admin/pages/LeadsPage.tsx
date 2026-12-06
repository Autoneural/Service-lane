import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { adminApi, formatINR, formatDate, timeAgo } from '../../services/api';
import type { LeadDTO, LeadsResponse, TeamMember } from '../adminTypes';
import { LEAD_STAGE_STYLES, LEAD_TYPE_LABELS } from '../adminTypes';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Field,
  PageHeader,
  PageLoader,
  Pagination,
  Panel,
  inputClass,
} from '../components/ui';

const STAGES = ['new', 'contacted', 'quoted', 'won', 'lost'] as const;

export const AdminLeadsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<LeadsResponse | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [selected, setSelected] = useState<LeadDTO | null>(null);
  const [saving, setSaving] = useState(false);

  const stage = params.get('stage') ?? 'all';
  const type = params.get('type') ?? 'all';
  const page = Number(params.get('page') ?? 1) || 1;

  const load = useCallback(() => {
    setError('');
    const query = new URLSearchParams({ page: String(page), limit: '50' });
    if (stage !== 'all') query.set('stage', stage);
    if (type !== 'all') query.set('type', type);
    const q = params.get('q');
    if (q) query.set('q', q);

    adminApi
      .get<LeadsResponse>(`/admin/leads?${query}`)
      .then((result) => {
        setData(result);
        setSelected((current) => (current ? result.leads.find((l) => l.id === current.id) ?? null : null));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load leads'));
  }, [page, stage, type, params]);

  useEffect(load, [load]);
  useEffect(() => {
    adminApi
      .get<{ team: TeamMember[] }>('/admin/auth/team')
      .then((r) => setTeam(r.team))
      .catch(() => undefined);
  }, []);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };

  const patchLead = async (id: string, body: Record<string, unknown>) => {
    setSaving(true);
    try {
      await adminApi.patch(`/admin/leads/${id}`, body);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads & CRM"
        subtitle={
          data
            ? `${data.pagination.total} leads · ${formatINR(data.pipeline.reduce((sum, row) => sum + row.valuePaise, 0))} in pipeline`
            : 'Every quote request and enquiry lands here.'
        }
      />

      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {STAGES.map((value) => {
            const row = data.pipeline.find((p) => p.stage === value);
            const active = stage === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => updateParam('stage', active ? 'all' : value)}
                className={`rounded-2xl border p-4 text-left transition-colors ${
                  active ? 'border-[#153F2D] bg-[#EAF2E9]' : 'border-[#E5EAE3] bg-white hover:border-[#245B40]/40'
                }`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A8A80]">{value}</p>
                <p className="text-xl font-bold text-[#17231C] tabular-nums mt-1">{row?.count ?? 0}</p>
                <p className="text-[11px] text-[#526258] tabular-nums">{formatINR(row?.valuePaise ?? 0)}</p>
              </button>
            );
          })}
        </div>
      )}

      <Panel>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParam('q', search.trim());
          }}
          className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-[#E5EAE3]"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA79F]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, name, mobile or email"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select value={type} onChange={(e) => updateParam('type', e.target.value)} className={`${inputClass} w-auto`}>
            <option value="all">All types</option>
            {Object.entries(LEAD_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-xl bg-[#153F2D] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#245B40]">
            Search
          </button>
        </form>

        {error && (
          <div className="p-5">
            <ErrorState message={error} onRetry={load} />
          </div>
        )}
        {!data && !error && <PageLoader />}
        {data && data.leads.length === 0 && <EmptyState title="No leads found" description="Adjust the filters to see more." />}

        {data && data.leads.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-[#7A8A80] border-b border-[#E5EAE3]">
                    <th className="px-5 py-3 font-semibold">Lead</th>
                    <th className="px-5 py-3 font-semibold">Type</th>
                    <th className="px-5 py-3 font-semibold">Stage</th>
                    <th className="px-5 py-3 font-semibold">Value</th>
                    <th className="px-5 py-3 font-semibold">Assignee</th>
                    <th className="px-5 py-3 font-semibold">Updated</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE3]">
                  {data.leads.map((lead) => (
                    <tr
                      key={lead.id}
                      className={`hover:bg-[#F7F8F4] transition-colors cursor-pointer ${
                        selected?.id === lead.id ? 'bg-[#EAF2E9]/60' : ''
                      }`}
                      onClick={() => setSelected(lead)}
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#17231C]">{lead.name}</p>
                        <p className="text-[11px] text-[#7A8A80] font-mono">
                          {lead.referenceNumber} · {lead.mobile}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#526258]">{LEAD_TYPE_LABELS[lead.type] ?? lead.type}</td>
                      <td className="px-5 py-3.5">
                        <Badge className={LEAD_STAGE_STYLES[lead.stage] ?? ''}>{lead.stage}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs tabular-nums font-semibold">
                        {lead.valueEstimateFormatted ?? '—'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#526258]">{lead.assigneeName ?? 'Unassigned'}</td>
                      <td className="px-5 py-3.5 text-[11px] text-[#7A8A80]">{timeAgo(lead.updatedAt)}</td>
                      <td className="px-5 py-3.5 text-[11px] text-[#7A8A80]">{lead.notesCount} notes</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={data.pagination.page}
              pages={data.pagination.pages}
              total={data.pagination.total}
              onChange={(next) => updateParam('page', String(next))}
            />
          </>
        )}
      </Panel>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#17231C]/45" onClick={() => setSelected(null)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selected.referenceNumber}
            className="relative bg-white rounded-2xl border border-[#E5EAE3] shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col"
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#E5EAE3]">
              <div>
                <p className="text-sm font-bold text-[#17231C]">{selected.name}</p>
                <p className="text-[11px] text-[#7A8A80] font-mono">{selected.referenceNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#526258] hover:bg-[#F7F8F4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] text-[#7A8A80]">Mobile</p>
                  <p className="tabular-nums">{selected.mobile}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7A8A80]">Email</p>
                  <p>{selected.email || '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7A8A80]">City</p>
                  <p>{selected.city || '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7A8A80]">Created</p>
                  <p>{formatDate(selected.createdAt)}</p>
                </div>
              </div>

              <div className="bg-[#F7F8F4] rounded-xl p-3.5">
                <p className="text-[11px] text-[#7A8A80] mb-1.5">Enquiry</p>
                <p className="text-xs text-[#17231C] leading-relaxed">{selected.summary}</p>
              </div>

              {selected.mediaNames.length > 0 && (
                <div>
                  <p className="text-[11px] text-[#7A8A80] mb-1.5">Attachments</p>
                  <ul className="text-xs text-[#526258] space-y-0.5">
                    {selected.mediaNames.map((name) => (
                      <li key={name}>· {name}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Field label="Stage" htmlFor="lead-stage">
                  <select
                    id="lead-stage"
                    value={selected.stage}
                    disabled={saving}
                    onChange={(e) => patchLead(selected.id, { stage: e.target.value })}
                    className={inputClass}
                  >
                    {STAGES.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Assigned to" htmlFor="lead-assignee">
                  <select
                    id="lead-assignee"
                    value={selected.assignedTo ?? ''}
                    disabled={saving}
                    onChange={(e) => patchLead(selected.id, { assignedTo: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Unassigned</option>
                    {team.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field label="Estimated value (₹)" htmlFor="lead-value" hint={selected.valueEstimateFormatted ?? 'No value set'}>
                <input
                  key={`val-${selected.id}`}
                  id="lead-value"
                  type="number"
                  min="0"
                  defaultValue={selected.valueEstimatePaise ? selected.valueEstimatePaise / 100 : ''}
                  disabled={saving}
                  onBlur={(e) => {
                    const rupees = Number(e.target.value) || 0;
                    if (rupees * 100 !== (selected.valueEstimatePaise ?? 0)) patchLead(selected.id, { valueEstimateRupees: rupees });
                  }}
                  className={inputClass}
                />
              </Field>

              {selected.stage === 'lost' && (
                <Field label="Lost reason" htmlFor="lead-lost">
                  <input
                    key={`lost-${selected.id}`}
                    id="lead-lost"
                    defaultValue={selected.lostReason ?? ''}
                    disabled={saving}
                    onBlur={(e) => patchLead(selected.id, { lostReason: e.target.value })}
                    placeholder="e.g. chose a competitor"
                    className={inputClass}
                  />
                </Field>
              )}
            </div>

            <div className="px-5 py-4 border-t border-[#E5EAE3] flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};