import type { AuthUser } from './auth';
import { all, get, run } from './db';
import { newId, nowIso } from './util';

export function logActivity(input: {
  actor?: AuthUser;
  entityType?: string;
  entityId?: string;
  action: string;
  meta?: Record<string, unknown>;
}): void {
  run(
    `INSERT INTO activity_log (id, actor_id, actor_name, entity_type, entity_id, action, meta_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId('act'),
      input.actor?.id ?? null,
      input.actor?.name ?? (input.actor ? undefined : 'System') ?? null,
      input.entityType ?? null,
      input.entityId ?? null,
      input.action,
      input.meta ? JSON.stringify(input.meta) : null,
      nowIso(),
    ],
  );
}

export interface ActivityRow {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  entity_type: string | null;
  entity_id: string | null;
  action: string;
  meta_json: string | null;
  created_at: string;
}

export interface ActivityDTO {
  id: string;
  actorId: string | null;
  actorName: string;
  entityType: string | null;
  entityId: string | null;
  action: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export function recentActivity(limit = 20): ActivityDTO[] {
  return all<ActivityRow>('SELECT * FROM activity_log ORDER BY created_at DESC LIMIT ?', [limit]).map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    actorName: row.actor_name ?? 'System',
    entityType: row.entity_type,
    entityId: row.entity_id,
    action: row.action,
    meta: row.meta_json ? (JSON.parse(row.meta_json) as Record<string, unknown>) : {},
    createdAt: row.created_at,
  }));
}

export function activityCountSince(sinceIso: string): number {
  const row = get<{ n: number }>('SELECT COUNT(*) AS n FROM activity_log WHERE created_at >= ?', [sinceIso]);
  return Number(row?.n ?? 0);
}

export { run as logRun };