import {
  CategoryMeta,
  CivicIssue,
  ImpactMetrics,
  IssueCategory,
  PriorityBreakdown,
  PriorityTier,
  RoutingDestination,
  TriagedIssue,
} from '../types';

export const CATEGORY_META: Record<IssueCategory, CategoryMeta> = {
  infrastructure: {
    id: 'infrastructure',
    label: 'Infrastructure & Potholes',
    shortLabel: 'Infrastructure',
    color: '#EA580C',
    bgLight: '#FFF7ED',
    borderLight: '#FDBA74',
    description: 'Road potholes, cracked sidewalks, storm drains, and curb damage.',
  },
  streetlights: {
    id: 'streetlights',
    label: 'Streetlights & Visibility',
    shortLabel: 'Streetlights',
    color: '#CA8A04',
    bgLight: '#FEFCE8',
    borderLight: '#FDE047',
    description: 'Dark intersections, flickering lamps, and broken pedestrian signals.',
  },
  transit: {
    id: 'transit',
    label: 'Transit & Bike Lanes',
    shortLabel: 'Transit / Bike',
    color: '#2563EB',
    bgLight: '#EFF6FF',
    borderLight: '#93C5FD',
    description: 'Blocked bikeways, bus shelter repairs, and crosswalk markings.',
  },
  park_safety: {
    id: 'park_safety',
    label: 'Park Safety & Trails',
    shortLabel: 'Park Safety',
    color: '#16A34A',
    bgLight: '#F0FDF4',
    borderLight: '#86EFAC',
    description: 'Fallen branches, playground hazards, trail washouts, and water fountains.',
  },
  mutual_aid: {
    id: 'mutual_aid',
    label: 'Community Mutual Aid',
    shortLabel: 'Mutual Aid',
    color: '#9333EA',
    bgLight: '#FAF5FF',
    borderLight: '#D8B4FE',
    description: 'Neighbor support requests, pantry restocks, tool sharing, and senior rides.',
  },
};

export const ALL_CATEGORIES: IssueCategory[] = [
  'infrastructure',
  'streetlights',
  'transit',
  'park_safety',
  'mutual_aid',
];

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

/**
 * Computes a transparent, deterministic priority score from:
 * - Severity (1..5): 12 pts per level (max 60)
 * - Community Upvotes: 2 pts per upvote, capped at 30 pts
 * - Age (unresolved time): 1.5 pts per day open, capped at 18 pts
 * - Safety Urgency Bonus: +8 pts for severity >= 4 in physical safety categories
 */
export function computePriorityScore(
  issue: CivicIssue,
  nowMs: number = Date.now(),
): PriorityBreakdown {
  const clampedSeverity = Math.max(1, Math.min(5, Math.round(issue.severity)));
  const safeUpvotes = Math.max(0, Math.floor(issue.upvotes));

  const createdMs = Date.parse(issue.createdAt);
  const referenceMs =
    issue.status === 'resolved' && issue.resolvedAt
      ? Date.parse(issue.resolvedAt)
      : nowMs;

  const elapsedMs =
    Number.isFinite(createdMs) && Number.isFinite(referenceMs)
      ? Math.max(0, referenceMs - createdMs)
      : 0;

  const ageHours = Number((elapsedMs / MS_PER_HOUR).toFixed(1));
  const ageDays = elapsedMs / MS_PER_DAY;

  const severityPoints = clampedSeverity * 12;
  const upvotePoints = Math.min(safeUpvotes * 2, 30);
  const agePoints = Number(Math.min(ageDays * 1.5, 18).toFixed(1));

  const isPhysicalHazardCategory =
    issue.category === 'infrastructure' ||
    issue.category === 'streetlights' ||
    issue.category === 'park_safety';

  const urgencyBonus = clampedSeverity >= 4 && isPhysicalHazardCategory ? 8 : 0;

  const totalScore = Number(
    (severityPoints + upvotePoints + agePoints + urgencyBonus).toFixed(1),
  );

  let tier: PriorityTier = 'Low';
  if (totalScore >= 75) {
    tier = 'Critical';
  } else if (totalScore >= 55) {
    tier = 'High';
  } else if (totalScore >= 35) {
    tier = 'Medium';
  }

  return {
    severityPoints,
    upvotePoints,
    agePoints,
    urgencyBonus,
    totalScore,
    tier,
    ageHours,
  };
}

/**
 * Automatically routes an issue to the appropriate municipal department
 * or community volunteer group based on category and severity.
 */
export function routeIssue(issue: CivicIssue): RoutingDestination {
  switch (issue.category) {
    case 'infrastructure':
      if (issue.severity >= 4) {
        return {
          department: 'Public Works — Rapid Road Repair Unit',
          unitType: 'Municipal Department',
          slaHours: 24,
          queueCode: 'DPW-RAPID',
          contactChannel: 'rapid-repair@peninsula.gov',
        };
      }
      return {
        department: 'Department of Public Works (Streets)',
        unitType: 'Municipal Department',
        slaHours: 72,
        queueCode: 'DPW-STREETS',
        contactChannel: 'streets@peninsula.gov',
      };

    case 'streetlights':
      return {
        department: 'Municipal Utilities & Grid Lighting',
        unitType: 'Municipal Department',
        slaHours: issue.severity >= 4 ? 24 : 48,
        queueCode: 'UTIL-LIGHT',
        contactChannel: 'lighting@peninsula.gov',
      };

    case 'transit':
      return {
        department: 'Dept. of Transportation — Mobility & Bikeways',
        unitType: 'Municipal Department',
        slaHours: issue.severity >= 4 ? 36 : 72,
        queueCode: 'DOT-MOBILITY',
        contactChannel: 'mobility@peninsula.gov',
      };

    case 'park_safety':
      if (issue.severity >= 4) {
        return {
          department: 'Parks & Recreation — Safety Rangers',
          unitType: 'Municipal Department',
          slaHours: 18,
          queueCode: 'PARKS-SAFE',
          contactChannel: 'rangers@peninsula.gov',
        };
      }
      return {
        department: 'Parks Maintenance & Trail Stewards',
        unitType: 'Volunteer Network',
        slaHours: 48,
        queueCode: 'VOL-TRAILS',
        contactChannel: 'stewards@peninsulaparks.org',
      };

    case 'mutual_aid':
      return {
        department: 'Peninsula Mutual Aid Volunteer Network',
        unitType: 'Volunteer Network',
        slaHours: issue.severity >= 4 ? 12 : 36,
        queueCode: 'AID-NEIGHBOR',
        contactChannel: 'dispatch@peninsulamutualaid.org',
      };
  }
}

/**
 * Evaluates and sorts issues by active status first (open/in_progress before resolved),
 * then by descending Priority Score, then by descending upvotes, then newest first.
 */
export function triageAndSortIssues(
  issues: CivicIssue[],
  nowMs: number = Date.now(),
): TriagedIssue[] {
  return issues
    .map((issue) => ({
      issue,
      priority: computePriorityScore(issue, nowMs),
      routing: routeIssue(issue),
    }))
    .sort((a, b) => {
      const aResolved = a.issue.status === 'resolved' ? 1 : 0;
      const bResolved = b.issue.status === 'resolved' ? 1 : 0;
      if (aResolved !== bResolved) {
        return aResolved - bResolved;
      }
      if (b.priority.totalScore !== a.priority.totalScore) {
        return b.priority.totalScore - a.priority.totalScore;
      }
      if (b.issue.upvotes !== a.issue.upvotes) {
        return b.issue.upvotes - a.issue.upvotes;
      }
      return Date.parse(b.issue.createdAt) - Date.parse(a.issue.createdAt);
    });
}

/**
 * Computes community impact metrics for the Impact Dashboard.
 */
export function computeImpactMetrics(
  issues: CivicIssue[],
  nowMs: number = Date.now(),
): ImpactMetrics {
  const byCategory: ImpactMetrics['byCategory'] = {
    infrastructure: { total: 0, open: 0, inProgress: 0, resolved: 0 },
    streetlights: { total: 0, open: 0, inProgress: 0, resolved: 0 },
    transit: { total: 0, open: 0, inProgress: 0, resolved: 0 },
    park_safety: { total: 0, open: 0, inProgress: 0, resolved: 0 },
    mutual_aid: { total: 0, open: 0, inProgress: 0, resolved: 0 },
  };

  const byTier: Record<PriorityTier, number> = {
    Critical: 0,
    High: 0,
    Medium: 0,
    Low: 0,
  };

  const deptMap = new Map<
    string,
    {
      department: string;
      unitType: 'Municipal Department' | 'Volunteer Network';
      activeCount: number;
      resolvedCount: number;
    }
  >();

  let openCount = 0;
  let inProgressCount = 0;
  let resolvedCount = 0;
  let totalUpvotes = 0;
  let pendingOfflineCount = 0;

  let totalResolutionHours = 0;
  let resolvedWithDurationCount = 0;

  for (const issue of issues) {
    totalUpvotes += issue.upvotes;
    if (issue.pendingSync) {
      pendingOfflineCount += 1;
    }

    const catBucket = byCategory[issue.category];
    catBucket.total += 1;

    if (issue.status === 'open') {
      openCount += 1;
      catBucket.open += 1;
    } else if (issue.status === 'in_progress') {
      inProgressCount += 1;
      catBucket.inProgress += 1;
    } else {
      resolvedCount += 1;
      catBucket.resolved += 1;
      if (issue.resolvedAt) {
        const start = Date.parse(issue.createdAt);
        const end = Date.parse(issue.resolvedAt);
        if (Number.isFinite(start) && Number.isFinite(end) && end >= start) {
          totalResolutionHours += (end - start) / MS_PER_HOUR;
          resolvedWithDurationCount += 1;
        }
      }
    }

    const priority = computePriorityScore(issue, nowMs);
    if (issue.status !== 'resolved') {
      byTier[priority.tier] += 1;
    }

    const routing = routeIssue(issue);
    const existingDept = deptMap.get(routing.department) ?? {
      department: routing.department,
      unitType: routing.unitType,
      activeCount: 0,
      resolvedCount: 0,
    };
    if (issue.status === 'resolved') {
      existingDept.resolvedCount += 1;
    } else {
      existingDept.activeCount += 1;
    }
    deptMap.set(routing.department, existingDept);
  }

  const totalIssues = issues.length;
  const resolutionRatePct =
    totalIssues > 0 ? Math.round((resolvedCount / totalIssues) * 100) : 0;

  const avgResponseHours =
    resolvedWithDurationCount > 0
      ? Number((totalResolutionHours / resolvedWithDurationCount).toFixed(1))
      : null;

  const byDepartment = Array.from(deptMap.values()).sort(
    (a, b) => b.activeCount + b.resolvedCount - (a.activeCount + a.resolvedCount),
  );

  return {
    totalIssues,
    openCount,
    inProgressCount,
    resolvedCount,
    resolutionRatePct,
    avgResponseHours,
    totalUpvotes,
    pendingOfflineCount,
    byCategory,
    byDepartment,
    byTier,
  };
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an exportable CSV community report with priority scores and routed departments.
 */
export function exportIssuesToCSV(
  issues: CivicIssue[],
  nowMs: number = Date.now(),
): string {
  const triaged = triageAndSortIssues(issues, nowMs);
  const headers = [
    'ID',
    'Title',
    'Category',
    'Status',
    'Severity (1-5)',
    'Upvotes',
    'Priority Score',
    'Priority Tier',
    'Routed Department',
    'Unit Type',
    'SLA (Hours)',
    'Location',
    'Map X',
    'Map Y',
    'Created At',
    'Resolved At',
    'Pending Offline Sync',
  ];

  const rows = triaged.map(({ issue, priority, routing }) =>
    [
      issue.id,
      issue.title,
      CATEGORY_META[issue.category].label,
      issue.status,
      issue.severity,
      issue.upvotes,
      priority.totalScore,
      priority.tier,
      routing.department,
      routing.unitType,
      routing.slaHours,
      issue.locationLabel,
      issue.coords.x,
      issue.coords.y,
      issue.createdAt,
      issue.resolvedAt ?? '',
      issue.pendingSync ? 'Yes' : 'No',
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}

/**
 * Generates an exportable structured JSON community report with summary metrics and triaged issues.
 */
export function exportIssuesToJSON(
  issues: CivicIssue[],
  nowMs: number = Date.now(),
): string {
  const triaged = triageAndSortIssues(issues, nowMs);
  const metrics = computeImpactMetrics(issues, nowMs);

  const report = {
    generatedAt: new Date(nowMs).toISOString(),
    platform: 'CivicPulse',
    summary: {
      totalIssues: metrics.totalIssues,
      openCount: metrics.openCount,
      inProgressCount: metrics.inProgressCount,
      resolvedCount: metrics.resolvedCount,
      resolutionRatePct: metrics.resolutionRatePct,
      avgResponseHours: metrics.avgResponseHours,
      totalUpvotes: metrics.totalUpvotes,
    },
    issues: triaged.map(({ issue, priority, routing }) => ({
      ...issue,
      photoDataUrl: issue.photoDataUrl ? '[attached-image]' : undefined,
      priority,
      routing,
    })),
  };

  return JSON.stringify(report, null, 2);
}

/**
 * Infers a human-readable neighborhood zone name from SVG map coordinates.
 */
export function getNeighborhoodZone(x: number, y: number): string {
  if (x >= 470 && x <= 740 && y >= 60 && y <= 240) {
    return 'Maple Park & East Trails';
  }
  if (x >= 80 && x <= 320 && y >= 60 && y <= 220) {
    return 'Northside Residential & School Zone';
  }
  if (x >= 260 && x <= 540 && y >= 220 && y <= 360) {
    return 'Midtown Civic Square & El Camino';
  }
  if (y > 360) {
    return 'South Peninsula Transit Corridor';
  }
  return 'Westside Neighborhood Grid';
}
