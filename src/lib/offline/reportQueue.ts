import { get, set } from 'idb-keyval';
import type { HazardCategory, HazardSeverity, SideOfRoad } from '@/types/roadsense';
import { createClient } from '@/lib/supabase/client';

const QUEUE_KEY = 'roadsense_offline_report_queue_v1';

export interface QueuedReport {
  clientReportId: string;
  lat: number;
  lng: number;
  accuracyM: number | null;
  category: HazardCategory;
  severity: HazardSeverity;
  address: string;
  landmark: string | null;
  sideOfRoad: SideOfRoad | null;
  note: string | null;
  photoBlob: Blob | null;
  photoMime: string | null;
  createdAt: string;
}

export async function getQueuedReports(): Promise<QueuedReport[]> {
  try {
    return ((await get(QUEUE_KEY)) as QueuedReport[] | undefined) ?? [];
  } catch {
    return [];
  }
}

export async function enqueueReport(report: QueuedReport): Promise<void> {
  const existing = await getQueuedReports();
  await set(QUEUE_KEY, [...existing, report]);
}

export async function removeQueuedReport(clientReportId: string): Promise<void> {
  const existing = await getQueuedReports();
  await set(
    QUEUE_KEY,
    existing.filter((r) => r.clientReportId !== clientReportId),
  );
}

export async function submitOrQueueReport(
  report: QueuedReport,
): Promise<{ status: 'sent'; merged: boolean; hazardId: string } | { status: 'queued' }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await enqueueReport(report);
    return { status: 'queued' };
  }

  try {
    const res = await sendReportToSupabase(report);
    return { status: 'sent', ...res };
  } catch {
    await enqueueReport(report);
    return { status: 'queued' };
  }
}

async function sendReportToSupabase(
  report: QueuedReport,
): Promise<{ merged: boolean; hazardId: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');

  let photoPath: string | null = null;
  if (report.photoBlob) {
    const ext = report.photoMime === 'image/webp' ? 'webp' : 'jpg';
    const path = `${user.id}/${report.clientReportId}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from('report-photos')
      .upload(path, report.photoBlob, {
        contentType: report.photoMime || 'image/webp',
        upsert: true,
      });
    if (!uploadErr) photoPath = path;
  }

  const { data, error } = await supabase.rpc('submit_report', {
    p_lat: report.lat,
    p_lng: report.lng,
    p_category: report.category,
    p_severity: report.severity,
    p_address: report.address,
    p_landmark: report.landmark,
    p_side_of_road: report.sideOfRoad,
    p_note: report.note,
    p_photo_path: photoPath,
    p_accuracy_m: report.accuracyM,
    p_source: 'rider',
    p_client_report_id: report.clientReportId,
  });

  if (error) throw error;
  const payload = data as { hazard_id: string; merged: boolean };
  return { hazardId: payload.hazard_id, merged: Boolean(payload.merged) };
}

export async function flushOfflineReportQueue(): Promise<number> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;
  const queue = await getQueuedReports();
  if (queue.length === 0) return 0;

  let sent = 0;
  for (const item of queue) {
    try {
      await sendReportToSupabase(item);
      await removeQueuedReport(item.clientReportId);
      sent += 1;
    } catch {
      // Leave in queue for next online retry
      break;
    }
  }
  return sent;
}
