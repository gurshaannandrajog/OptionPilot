import type { IRange, Time } from 'lightweight-charts';
import { workspaceMark } from '../workspaceDiagnostics';

type Listener<T> = (origin: string, value: T) => void;

function channel<T>() {
  const listeners = new Set<Listener<T>>();
  return {
    publish(origin: string, value: T) { for (const listener of listeners) listener(origin, value); },
    subscribe(listener: Listener<T>) {
      listeners.add(listener);
      workspaceMark('chart-subscribed');
      return () => { if (listeners.delete(listener)) workspaceMark('chart-unsubscribed'); };
    },
  };
}

export function chartSync() {
  return { range: channel<IRange<Time>>(), crosshair: channel<Time | undefined>() };
}
export type ChartSync = ReturnType<typeof chartSync>;
