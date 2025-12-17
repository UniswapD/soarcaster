import { angleDifference, isAngleInRange, angleDistanceToRange } from './angles';

export type PGRating = 'PG2' | 'PG3' | 'PG4' | 'PG5';
export type FlyState = 'perfect' | 'flyable' | 'marginal' | 'avoid';

export interface ScoreReason {
  type: 'info' | 'warning' | 'danger';
  message: string;
}

export interface DirectionTolerance {
  min_deg: number;
  max_deg: number;
  note?: string;
}

export interface HardNoSector {
  min_deg: number;
  max_deg: number;
  note?: string;
}

export interface SiteData {
  id: string;
  name: string;
  rating_min: PGRating;
  ideal_deg_ui: number;
  dir_range_min_deg?: number | null;
  dir_range_max_deg?: number | null;
  tolerances?: DirectionTolerance[] | null;
  hard_no_sectors?: HardNoSector[] | null;
  min_soar_kt?: number | null;
  max_kt_pg2?: number | null;
  max_kt_pg3?: number | null;
  max_kt_pg4?: number | null;
  max_kt_pg5?: number | null;
  requires_supervision?: boolean | null;
  requires_radio?: boolean | null;
  requires_induction?: boolean | null;
}

export interface ForecastData {
  wind_dir_deg: number;
  wind_speed_kt: number;
  wind_gust_kt: number;
}

export interface UserThresholds {
  min_wind_kt: number;
  max_wind_kt: number;
  max_gust_kt: number;
  max_gust_spread_kt: number;
  max_off_axis_deg: number;
}

export interface ScoreResult {
  state: FlyState;
  score: number;
  reasons: ScoreReason[];
  off_axis_deg: number;
}

export const DEFAULT_THRESHOLDS: Record<PGRating, UserThresholds> = {
  PG2: { min_wind_kt: 8, max_wind_kt: 15, max_gust_kt: 20, max_gust_spread_kt: 8, max_off_axis_deg: 30 },
  PG3: { min_wind_kt: 8, max_wind_kt: 18, max_gust_kt: 23, max_gust_spread_kt: 10, max_off_axis_deg: 35 },
  PG4: { min_wind_kt: 6, max_wind_kt: 22, max_gust_kt: 28, max_gust_spread_kt: 12, max_off_axis_deg: 40 },
  PG5: { min_wind_kt: 5, max_wind_kt: 25, max_gust_kt: 32, max_gust_spread_kt: 15, max_off_axis_deg: 45 },
};

const RATING_ORDER: Record<PGRating, number> = { PG2: 2, PG3: 3, PG4: 4, PG5: 5 };

export function meetsRatingRequirement(pilotRating: PGRating, siteMin: PGRating): boolean {
  return RATING_ORDER[pilotRating] >= RATING_ORDER[siteMin];
}

function getSiteMaxWind(site: SiteData, rating: PGRating): number | null {
  switch (rating) {
    case 'PG2': return site.max_kt_pg2 ?? null;
    case 'PG3': return site.max_kt_pg3 ?? null;
    case 'PG4': return site.max_kt_pg4 ?? null;
    case 'PG5': return site.max_kt_pg5 ?? null;
  }
}

function calculateOffAxis(site: SiteData, windDir: number): number {
  if (site.dir_range_min_deg != null && site.dir_range_max_deg != null) {
    return angleDistanceToRange(windDir, site.dir_range_min_deg, site.dir_range_max_deg);
  }
  return angleDifference(windDir, site.ideal_deg_ui);
}

function isInHardNoSector(site: SiteData, windDir: number): { inHardNo: boolean; note?: string } {
  if (!site.hard_no_sectors || site.hard_no_sectors.length === 0) return { inHardNo: false };
  for (const sector of site.hard_no_sectors) {
    if (isAngleInRange(windDir, sector.min_deg, sector.max_deg)) {
      return { inHardNo: true, note: sector.note };
    }
  }
  return { inHardNo: false };
}

function isInToleranceZone(site: SiteData, windDir: number): boolean {
  if (!site.tolerances || site.tolerances.length === 0) return false;
  for (const tol of site.tolerances) {
    if (isAngleInRange(windDir, tol.min_deg, tol.max_deg)) return true;
  }
  return false;
}

export function scoreSite(
  site: SiteData,
  forecast: ForecastData,
  pilotRating: PGRating,
  thresholds?: Partial<UserThresholds>
): ScoreResult {
  const reasons: ScoreReason[] = [];
  let score = 100;
  let hardAvoid = false;
  const t: UserThresholds = { ...DEFAULT_THRESHOLDS[pilotRating], ...thresholds };

  if (!meetsRatingRequirement(pilotRating, site.rating_min)) {
    reasons.push({ type: 'danger', message: `Site requires ${site.rating_min} minimum (you: ${pilotRating})` });
    hardAvoid = true;
  }

  const hardNoCheck = isInHardNoSector(site, forecast.wind_dir_deg);
  if (hardNoCheck.inHardNo) {
    reasons.push({ type: 'danger', message: hardNoCheck.note || 'Wind in hard-no sector' });
    hardAvoid = true;
  }

  if (forecast.wind_gust_kt > t.max_gust_kt) {
    reasons.push({ type: 'danger', message: `Gusts ${forecast.wind_gust_kt.toFixed(0)}kt exceed max ${t.max_gust_kt}kt` });
    hardAvoid = true;
  }

  const siteMaxWind = getSiteMaxWind(site, pilotRating);
  if (siteMaxWind && forecast.wind_speed_kt > siteMaxWind) {
    reasons.push({ type: 'danger', message: `Wind ${forecast.wind_speed_kt.toFixed(0)}kt exceeds site max ${siteMaxWind}kt for ${pilotRating}` });
    hardAvoid = true;
  }

  if (forecast.wind_speed_kt > t.max_wind_kt) {
    reasons.push({ type: 'danger', message: `Wind ${forecast.wind_speed_kt.toFixed(0)}kt exceeds max ${t.max_wind_kt}kt` });
    hardAvoid = true;
  }

  const offAxis = calculateOffAxis(site, forecast.wind_dir_deg);

  if (offAxis > t.max_off_axis_deg) {
    reasons.push({ type: 'danger', message: `Off-axis ${offAxis.toFixed(0)}° exceeds max ${t.max_off_axis_deg}°` });
    hardAvoid = true;
  }

  if (hardAvoid) {
    return { state: 'avoid', score: 0, reasons, off_axis_deg: offAxis };
  }

  if (offAxis > 0) {
    const dirPenalty = Math.pow(offAxis / t.max_off_axis_deg, 1.5) * 40;
    score -= dirPenalty;
    if (offAxis > t.max_off_axis_deg * 0.7) {
      reasons.push({ type: 'warning', message: `Off-axis ${offAxis.toFixed(0)}°` });
    } else if (offAxis > t.max_off_axis_deg * 0.4) {
      reasons.push({ type: 'info', message: `Off-axis ${offAxis.toFixed(0)}°` });
    }
  }

  if (offAxis > 0 && isInToleranceZone(site, forecast.wind_dir_deg)) {
    score += 10;
    reasons.push({ type: 'info', message: 'Within tolerance zone' });
  }

  const gustSpread = forecast.wind_gust_kt - forecast.wind_speed_kt;
  if (gustSpread > t.max_gust_spread_kt * 0.8) {
    const spreadPenalty = Math.pow(gustSpread / t.max_gust_spread_kt, 2) * 25;
    score -= spreadPenalty;
    reasons.push({ type: 'warning', message: `Gust spread +${gustSpread.toFixed(0)}kt` });
  } else if (gustSpread > t.max_gust_spread_kt * 0.5) {
    const spreadPenalty = (gustSpread / t.max_gust_spread_kt) * 10;
    score -= spreadPenalty;
    reasons.push({ type: 'info', message: `Gust spread +${gustSpread.toFixed(0)}kt` });
  }

  const effectiveMinWind = site.min_soar_kt ?? t.min_wind_kt;
  if (forecast.wind_speed_kt < effectiveMinWind) {
    const deficit = effectiveMinWind - forecast.wind_speed_kt;
    const windPenalty = Math.pow(deficit / effectiveMinWind, 1.5) * 35;
    score -= windPenalty;
    reasons.push({ type: 'warning', message: `Light wind ${forecast.wind_speed_kt.toFixed(0)}kt (need ${effectiveMinWind}kt to soar)` });
  } else if (forecast.wind_speed_kt < effectiveMinWind * 1.2) {
    reasons.push({ type: 'info', message: `Marginal soaring wind ${forecast.wind_speed_kt.toFixed(0)}kt` });
  }

  if (site.requires_supervision) reasons.push({ type: 'info', message: 'Supervision required' });
  if (site.requires_radio) reasons.push({ type: 'info', message: 'Radio required' });
  if (site.requires_induction) reasons.push({ type: 'info', message: 'Site induction required' });

  score = Math.max(0, Math.min(100, Math.round(score)));

  const warningCount = reasons.filter(r => r.type === 'warning').length;
  const dangerCount = reasons.filter(r => r.type === 'danger').length;

  let state: FlyState;
  if (dangerCount > 0) state = 'avoid';
  else if (score >= 85 && warningCount === 0) state = 'perfect';
  else if (score >= 60 && warningCount <= 1) state = 'flyable';
  else if (score >= 40 || warningCount >= 2) state = 'marginal';
  else state = 'avoid';

  return { state, score, reasons, off_axis_deg: offAxis };
}
