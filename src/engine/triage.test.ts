import { describe, expect, it } from 'vitest';
import { CivicIssue } from '../types';
import {
  computeImpactMetrics,
  computePriorityScore,
  exportIssuesToCSV,
  exportIssuesToJSON,
  routeIssue,
  triageAndSortIssues,
} from './triage';

const FIXED_NOW = Date.parse('2026-12-09T12:00:00.000Z');

function makeIssue(overrides: Partial<CivicIssue> = {}): CivicIssue {
  return {
    id: 'iss-test-1',
    title: 'Test Issue',
    description: 'Test description',
    category: 'infrastructure',
    severity: 3,
    status: 'open',
    upvotes: 5,
    coords: { x: 400, y: 260 },
    locationLabel: 'Oak St & 4th Ave',
    reporterName: 'Alex',
    createdAt: '2026-12-07T12:00:00.000Z', // 2 days old
    ...overrides,
  };
}

describe('CivicPulse Priority Triage Engine', () => {
  it('computes transparent priority breakdown from severity, upvotes, age, and urgency bonus', () => {
    const issue = makeIssue({
      category: 'infrastructure',
      severity: 4, // 4 * 12 = 48
      upvotes: 10, // 10 * 2 = 20
      createdAt: '2026-12-05T12:00:00.000Z', // 4 days * 1.5 = 6
      // urgency bonus: severity >= 4 + infrastructure = +8
    });

    const result = computePriorityScore(issue, FIXED_NOW);
    expect(result.severityPoints).toBe(48);
    expect(result.upvotePoints).toBe(20);
    expect(result.agePoints).toBe(6);
    expect(result.urgencyBonus).toBe(8);
    expect(result.totalScore).toBe(82);
    expect(result.tier).toBe('Critical');
    expect(result.ageHours).toBe(96);
  });

  it('caps upvote points at 30 and age points at 18 so stale/viral minor issues stay bounded', () => {
    const issue = makeIssue({
      category: 'mutual_aid',
      severity: 1, // 12
      upvotes: 99, // capped at 30
      createdAt: '2026-10-01T12:00:00.000Z', // > 60 days, capped at 18
    });

    const result = computePriorityScore(issue, FIXED_NOW);
    expect(result.severityPoints).toBe(12);
    expect(result.upvotePoints).toBe(30);
    expect(result.agePoints).toBe(18);
    expect(result.urgencyBonus).toBe(0);
    expect(result.totalScore).toBe(60);
    expect(result.tier).toBe('High');
  });

  it('routes issues to the correct municipal department or volunteer network based on category and severity', () => {
    expect(routeIssue(makeIssue({ category: 'infrastructure', severity: 5 })).queueCode).toBe(
      'DPW-RAPID',
    );
    expect(routeIssue(makeIssue({ category: 'infrastructure', severity: 2 })).queueCode).toBe(
      'DPW-STREETS',
    );
    expect(routeIssue(makeIssue({ category: 'streetlights', severity: 4 })).slaHours).toBe(24);
    expect(routeIssue(makeIssue({ category: 'transit', severity: 3 })).queueCode).toBe(
      'DOT-MOBILITY',
    );
    expect(routeIssue(makeIssue({ category: 'park_safety', severity: 4 })).unitType).toBe(
      'Municipal Department',
    );
    expect(routeIssue(makeIssue({ category: 'park_safety', severity: 2 })).unitType).toBe(
      'Volunteer Network',
    );
    expect(routeIssue(makeIssue({ category: 'mutual_aid', severity: 5 })).queueCode).toBe(
      'AID-NEIGHBOR',
    );
  });

  it('sorts active issues ahead of resolved issues and orders by descending priority score', () => {
    const lowOpen = makeIssue({ id: 'low-open', severity: 1, upvotes: 1, status: 'open' });
    const highOpen = makeIssue({ id: 'high-open', severity: 5, upvotes: 12, status: 'open' });
    const highResolved = makeIssue({
      id: 'high-resolved',
      severity: 5,
      upvotes: 20,
      status: 'resolved',
      resolvedAt: '2026-12-08T12:00:00.000Z',
    });

    const sorted = triageAndSortIssues([lowOpen, highResolved, highOpen], FIXED_NOW);
    expect(sorted.map((item) => item.issue.id)).toEqual([
      'high-open',
      'low-open',
      'high-resolved',
    ]);
  });

  it('computes impact metrics including resolution rate and average response time', () => {
    const issues: CivicIssue[] = [
      makeIssue({
        id: '1',
        status: 'resolved',
        createdAt: '2026-12-07T00:00:00.000Z',
        resolvedAt: '2026-12-07T12:00:00.000Z', // 12 hours
        upvotes: 4,
      }),
      makeIssue({
        id: '2',
        status: 'resolved',
        createdAt: '2026-12-06T00:00:00.000Z',
        resolvedAt: '2026-12-07T12:00:00.000Z', // 36 hours
        upvotes: 6,
      }),
      makeIssue({
        id: '3',
        status: 'open',
        upvotes: 10,
        pendingSync: true,
      }),
      makeIssue({
        id: '4',
        status: 'in_progress',
        upvotes: 5,
      }),
    ];

    const metrics = computeImpactMetrics(issues, FIXED_NOW);
    expect(metrics.totalIssues).toBe(4);
    expect(metrics.resolvedCount).toBe(2);
    expect(metrics.openCount).toBe(1);
    expect(metrics.inProgressCount).toBe(1);
    expect(metrics.resolutionRatePct).toBe(50);
    expect(metrics.avgResponseHours).toBe(24);
    expect(metrics.totalUpvotes).toBe(25);
    expect(metrics.pendingOfflineCount).toBe(1);
  });

  it('exports valid CSV with escaped commas/quotes and valid structured JSON', () => {
    const issue = makeIssue({
      id: 'exp-1',
      title: 'Pothole, "deep" curb hazard',
      locationLabel: 'Main St, North',
    });

    const csv = exportIssuesToCSV([issue], FIXED_NOW);
    expect(csv).toContain('Priority Score');
    expect(csv).toContain('"Pothole, ""deep"" curb hazard"');
    expect(csv).toContain('"Main St, North"');

    const jsonStr = exportIssuesToJSON([issue], FIXED_NOW);
    const parsed = JSON.parse(jsonStr);
    expect(parsed.platform).toBe('CivicPulse');
    expect(parsed.summary.totalIssues).toBe(1);
    expect(parsed.issues[0].routing.queueCode).toBe('DPW-STREETS');
  });
});
