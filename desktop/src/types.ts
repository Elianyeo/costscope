export type TokenTotals = {
  input: number;
  cacheWrite: number;
  cacheRead: number;
  output: number;
  thinking: number;
};

export type RankedRow = {
  key: string;
  requests: number;
  cost: number;
  input: number;
  cacheWrite: number;
  cacheRead: number;
  output: number;
};

export type DayRow = RankedRow & { day: string };

export type ScanResult = {
  requests: number;
  totalCost: number;
  totals: TokenTotals;
  cacheHitRate: number;
  byModel: RankedRow[];
  byProject: RankedRow[];
  byDay: DayRow[];
  topRequests: unknown[];
  unpricedModels: string[];
};

export type ScanWarning = { file: string; reason: string; message: string };

export type SourceStatus = {
  key: string;
  label: string;
  files: number;
  records: number;
  state: 'ok' | 'empty' | 'no-files' | 'read-error' | 'partial';
};

export type PricingIssue = { model: string; reason: string; missing: string[] };

export type ScanMeta = {
  files: number;
  sources: string;
  adapter: string;
  since: string | null;
  locale: string;
  currency: string;
  fxRate: number;
  warnings: ScanWarning[];
  sourceStatus: SourceStatus[];
  pricingIssues: PricingIssue[];
};

export type ScanResponse = { result: ScanResult; meta: ScanMeta };

export type ScanOptions = {
  adapter?: string;
  source?: string | null;
  since?: string | null;
  locale?: string;
};

export type SourceInfo = { key: string; label: string };

export interface CostscopeApi {
  scan(options: ScanOptions): Promise<ScanResponse>;
  selectDirectory(): Promise<string | null>;
  exportReport(format: 'json' | 'svg'): Promise<string | null>;
  sources(): Promise<SourceInfo[]>;
  version(): Promise<string>;
}

declare global {
  interface Window {
    costscope: CostscopeApi;
  }
}
