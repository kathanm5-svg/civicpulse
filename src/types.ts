export type IssueCategory =
  | 'infrastructure'
  | 'streetlights'
  | 'transit'
  | 'park_safety'
  | 'mutual_aid';

export type IssueStatus = 'open' | 'in_progress' | 'resolved';

export type PriorityTier = 'Critical' | 'High' | 'Medium' | 'Low';

export interface MapCoordinates {
  /** Horizontal SVG coordinate in [0, 800] */
  x: number;
  /** Vertical SVG coordinate in [0, 520] */
  y: number;
}

export interface CivicIssue {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  /** 1 (Minor) to 5 (Critical Hazard) */
  severity: 1 | 2 | 3 | 4 | 5;
  status: IssueStatus;
  upvotes: number;
  coords: MapCoordinates;
  locationLabel: string;
  reporterName: string;
  /** ISO-8601 timestamp */
  createdAt: string;
  /** ISO-8601 timestamp when resolved, if applicable */
  resolvedAt?: string;
  /** Optional base64 data URL or image URL for photo attachment */
  photoDataUrl?: string;
  /** True when created offline and awaiting sync */
  pendingSync?: boolean;
}

export interface PriorityBreakdown {
  severityPoints: number;
  upvotePoints: number;
  agePoints: number;
  urgencyBonus: number;
  totalScore: number;
  tier: PriorityTier;
  ageHours: number;
}

export interface RoutingDestination {
  department: string;
  unitType: 'Municipal Department' | 'Volunteer Network';
  slaHours: number;
  queueCode: string;
  contactChannel: string;
}

export interface TriagedIssue {
  issue: CivicIssue;
  priority: PriorityBreakdown;
  routing: RoutingDestination;
}

export interface CategoryMeta {
  id: IssueCategory;
  label: string;
  shortLabel: string;
  color: string;
  bgLight: string;
  borderLight: string;
  description: string;
}

export interface ImpactMetrics {
  totalIssues: number;
  openCount: number;
  inProgressCount: number;
  resolvedCount: number;
  resolutionRatePct: number;
  avgResponseHours: number | null;
  totalUpvotes: number;
  pendingOfflineCount: number;
  byCategory: Record<
    IssueCategory,
    {
      total: number;
      open: number;
      inProgress: number;
      resolved: number;
    }
  >;
  byDepartment: Array<{
    department: string;
    unitType: 'Municipal Department' | 'Volunteer Network';
    activeCount: number;
    resolvedCount: number;
  }>;
  byTier: Record<PriorityTier, number>;
}
