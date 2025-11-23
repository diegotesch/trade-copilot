export interface Candle {
  id?: number;
  symbol: string;
  interval: string;
  open_time: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
}

export type IndicatorBundle = Record<string, number | { middle: number; upper: number; lower: number }>;

export interface WsUpdatePayload {
  type: "update";
  symbol: string;
  interval: string;
  at: string;
  candle: Candle;
  indicators: IndicatorBundle;
}

export interface MetricsSnapshot {
  http: Record<string, {
    count: number;
    errors: number;
    avgMs: number;
    maxMs: number;
  }>;
  cache: {
    hits: number;
    misses: number;
    namespaces: Record<string, { hits: number; misses: number }>;
  };
  db: {
    count: number;
    avgMs: number;
    maxMs: number;
  };
  timestamp: string;
}

