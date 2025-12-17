// Site rating levels
export type PGRating = 'PG2' | 'PG3' | 'PG4' | 'PG5';

// Forecast state - primary indicator for pilots
export type FlyState = 'perfect' | 'flyable' | 'marginal' | 'avoid';

// Wind direction source tracking (truth-first)
export type IdealSource = 'stated' | 'derived_midpoint';

// Tolerance zone for wind direction
export interface DirectionTolerance {
  min_deg: number;
  max_deg: number;
  note?: string;
}

// Hard-no sector (e.g., rotor risk)
export interface HardNoSector {
  min_deg: number;
  max_deg: number;
  note?: string;
}

// Site definition (truth-first data model)
export interface Site {
  id: string;
  name: string;
  slug: string;
  region: string;
  
  // Location
  launch_lat: number;
  launch_lon: number;
  launch_elevation_m?: number;
  landing_lat?: number;
  landing_lon?: number;
  
  // Rating
  rating_min: PGRating;
  
  // Wind direction truth
  ideal_deg_ui: number;  // Integer for UI display
  ideal_source: IdealSource;
  dir_range_min_deg?: number;
  dir_range_max_deg?: number;
  tolerances?: DirectionTolerance[];
  hard_no_sectors?: HardNoSector[];
  
  // Wind speed constraints (knots)
  min_soar_kt?: number;
  max_kt_pg2?: number;
  max_kt_pg3?: number;
  max_kt_pg4?: number;
  max_kt_pg5?: number;
  
  // Requirements
  requires_supervision?: boolean;
  requires_radio?: boolean;
  requires_induction?: boolean;
  
  // Info
  hazards?: string;
  source_links?: string[];
}

// Hourly forecast data
export interface ForecastHour {
  timestamp: Date;
  wind_dir_deg: number;
  wind_speed_kt: number;
  wind_gust_kt: number;
  temperature_c?: number;
  provider: string;
}

// Scoring reason (human readable)
export interface ScoreReason {
  type: 'info' | 'warning' | 'danger';
  message: string;
}

// Scored result for a site at a specific hour
export interface SiteScore {
  site_id: string;
  hour: Date;
  rating: PGRating;
  state: FlyState;
  score: number;  // 0-100, secondary to state
  reasons: ScoreReason[];
  wind_dir_deg: number;
  wind_speed_kt: number;
  wind_gust_kt: number;
  off_axis_deg?: number;
  best_window_start?: Date;
  best_window_end?: Date;
}

// User-adjustable thresholds
export interface UserThresholds {
  min_wind_kt: number;
  max_wind_kt: number;
  max_gust_kt: number;
  max_gust_spread_kt: number;
  max_off_axis_deg: number;
}

// Default thresholds per rating
export const DEFAULT_THRESHOLDS: Record<PGRating, UserThresholds> = {
  PG2: {
    min_wind_kt: 8,
    max_wind_kt: 15,
    max_gust_kt: 20,
    max_gust_spread_kt: 8,
    max_off_axis_deg: 30,
  },
  PG3: {
    min_wind_kt: 8,
    max_wind_kt: 18,
    max_gust_kt: 23,
    max_gust_spread_kt: 10,
    max_off_axis_deg: 35,
  },
  PG4: {
    min_wind_kt: 6,
    max_wind_kt: 22,
    max_gust_kt: 28,
    max_gust_spread_kt: 12,
    max_off_axis_deg: 40,
  },
  PG5: {
    min_wind_kt: 5,
    max_wind_kt: 25,
    max_gust_kt: 32,
    max_gust_spread_kt: 15,
    max_off_axis_deg: 45,
  },
};
