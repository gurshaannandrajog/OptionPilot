import { isTimestamp, isUtcBoundary, observationTime, utcDurations } from './contracts';
import type { Observation, Purpose } from './contracts';
import { positiveInteger } from './registry';
import type { QueryPort, QueryResult } from './repository';

type AlignmentRequest = {
  readonly seriesId: string;
  readonly targetMs: number;
  readonly asOfMs?: number;
  readonly purpose: Purpose;
  readonly signal?: AbortSignal;
} & (
  | { readonly match: 'exact'; readonly durationMs: number }
  | { readonly match: 'latest'; readonly maxAgeMs: number }
);

export type Alignment =
  | { readonly status: 'available'; readonly observation: Observation; readonly ageMs: number;
      readonly evidence: QueryResult }
  | { readonly status: 'missing' | 'unsupported' | 'invalid'; readonly reason: string; readonly evidence?: QueryResult };

const earliestMs = -8_640_000_000_000_000;

export async function alignObservation(port: QueryPort, request: AlignmentRequest): Promise<Alignment> {
  const { seriesId, targetMs, asOfMs = targetMs, purpose, signal } = request;
  if (!isTimestamp(targetMs) || !isTimestamp(targetMs + 1)
    || (request.match === 'latest' ? !positiveInteger(request.maxAgeMs)
      : !utcDurations.includes(request.durationMs) || !isUtcBoundary(targetMs, request.durationMs))) {
    return { status: 'invalid', reason: 'invalid-alignment' };
  }

  const evidence = await port.latest({
    seriesId, purpose, signal, asOfMs,
    fromMs: request.match === 'exact' ? targetMs : earliestMs, toMs: targetMs + 1,
  });
  if (evidence.status === 'unsupported' || evidence.status === 'invalid') {
    return { status: evidence.status, reason: evidence.reasons[0], evidence };
  }

  const interval = evidence.source?.series.interval;
  if (request.match === 'exact' && (interval?.kind !== 'utc' || interval.durationMs !== request.durationMs)) {
    return { status: 'unsupported', reason: 'incompatible-interval', evidence };
  }

  const observation = evidence.observations[0];
  if (!observation) return { status: 'missing', reason: evidence.reasons.includes('availability-unknown')
    ? 'availability-unknown' : 'no-observations', evidence };
  const ageMs = targetMs - observationTime(observation);
  if (request.match === 'latest' && ageMs > request.maxAgeMs) {
    return { status: 'missing', reason: 'maximum-age-exceeded' };
  }
  return { status: 'available', observation, ageMs, evidence };
}
