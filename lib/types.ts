// Shared types for Campus Table

export type DropStatus = 
  | 'OPEN'
  | 'THRESHOLD_REACHED'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'MERGED'
  | 'CANCELLED';

export interface PriceTier {
  minStudents: number;
  pricePerPerson: number;
}

export interface CurrentPricing {
  currentPrice: number;
  currentCount: number;
  nextTier: PriceTier | null;
  studentsToNextTier: number | null;
}

export type EventType =
  | 'drop_viewed'
  | 'joined'
  | 'left'
  | 'threshold_reached'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'collected'
  | 'expired'
  | 'merged'
  | 'cancelled'
  | 'issue_reported'
  | 'survey_submitted';

export type DataSourceBadge = 'LIVE MCP' | 'SEEDED' | 'SIMULATED';

export interface DemoAction {
  type: 'simulate_joins' | 'fast_forward' | 'trigger_failure' | 'reset';
  payload?: any;
}

export interface ItemSummary {
  menuItemId: string;
  name: string;
  quantity: number;
  dietary: string[];
}
