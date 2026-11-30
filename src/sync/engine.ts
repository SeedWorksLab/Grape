import {
  acknowledgeCloud, applyCloudPage, cloudCursor, pendingCloudRecords,
} from '../database/cloud';
import { recordKey, validateRemote, type PendingRecord } from './contract';

export interface SyncTransport {
  rpc: (name: 'grape_sync_pull' | 'grape_sync_push', args: Record<string, unknown>, signal: AbortSignal) => Promise<unknown>;
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid cloud response');
  return value as Record<string, unknown>;
}
function check(signal: AbortSignal) {
  if (signal.aborted) throw new Error('Cloud sync cancelled');
}
export async function synchronize(owner: string, transport: SyncTransport, signal: AbortSignal): Promise<void> {
  // Bounded per run; a later run resumes from durable cursor/baselines.
  for (let page = 0; page < 100; page++) {
    check(signal);
    const before = await cloudCursor(owner);
    const response = object(await transport.rpc('grape_sync_pull', { p_cursor: before }, signal));
    check(signal);
    if (!Array.isArray(response.records) || response.records.length > 32 ||
        !Number.isSafeInteger(response.cursor) || (response.cursor as number) < before ||
        typeof response.more !== 'boolean') throw new Error('Invalid cloud page');
    const records = response.records.map(validateRemote);
    let previous = before;
    for (const record of records) {
      if (record.revision <= previous || record.revision > (response.cursor as number)) throw new Error('Invalid cloud order');
      previous = record.revision;
    }
    if (response.more && (!records.length || response.cursor === before)) throw new Error('Cloud cursor stalled');
    await applyCloudPage(owner, records, response.cursor as number);
    if (!response.more) break;
    if (page === 99) throw new Error('More cloud data remains; sync again');
  }
  for (let batch = 0; batch < 100; batch++) {
    check(signal);
    const pending = await pendingCloudRecords(owner);
    if (!pending.length) return;
    const raw = await transport.rpc('grape_sync_push', { p_changes: pending }, signal);
    check(signal);
    if (!Array.isArray(raw) || raw.length !== pending.length) throw new Error('Invalid cloud acknowledgements');
    // Validate the entire response before touching baselines.
    const acknowledgements = raw.map((item, index) => {
      const response = object(item);
      const sent: PendingRecord = pending[index];
      if (response.accepted === true) {
        const record = validateRemote({ ...sent, revision: response.revision });
        if (response.kind !== sent.kind || response.id !== sent.id ||
            record.revision < sent.expected_revision) throw new Error('Mismatched acknowledgement');
        return { accepted: true as const, record, sent };
      }
      if (response.accepted !== false) throw new Error('Invalid conflict');
      const record = validateRemote(response.record);
      if (recordKey(record) !== recordKey(sent)) throw new Error('Mismatched conflict');
      return { accepted: false as const, record, sent };
    });
    for (const acknowledgement of acknowledgements) {
      check(signal);
      if (acknowledgement.accepted) await acknowledgeCloud(owner, acknowledgement.sent, acknowledgement.record.revision);
      else await applyCloudPage(owner, [acknowledgement.record], await cloudCursor(owner));
    }
  }
  throw new Error('More local data remains; sync again');
}
