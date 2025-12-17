import {
  pgTable,
  uuid,
  text,
  varchar,
  integer,
  real,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// Sites table - truth-first data model
export const sites = pgTable('sites', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  region: varchar('region', { length: 100 }).notNull(),
  launch_lat: real('launch_lat').notNull(),
  launch_lon: real('launch_lon').notNull(),
  launch_elevation_m: integer('launch_elevation_m'),
  landing_lat: real('landing_lat'),
  landing_lon: real('landing_lon'),
  rating_min: varchar('rating_min', { length: 10 }).notNull(),
  ideal_deg_ui: integer('ideal_deg_ui').notNull(),
  ideal_source: varchar('ideal_source', { length: 50 }).notNull(),
  dir_range_min_deg: integer('dir_range_min_deg'),
  dir_range_max_deg: integer('dir_range_max_deg'),
  tolerances: jsonb('tolerances'),
  hard_no_sectors: jsonb('hard_no_sectors'),
  min_soar_kt: real('min_soar_kt'),
  max_kt_pg2: real('max_kt_pg2'),
  max_kt_pg3: real('max_kt_pg3'),
  max_kt_pg4: real('max_kt_pg4'),
  max_kt_pg5: real('max_kt_pg5'),
  requires_supervision: boolean('requires_supervision').default(false),
  requires_radio: boolean('requires_radio').default(false),
  requires_induction: boolean('requires_induction').default(false),
  hazards: text('hazards'),
  source_links: jsonb('source_links'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('sites_region_idx').on(table.region),
  index('sites_rating_idx').on(table.rating_min),
]);

// Forecasts table
export const forecasts = pgTable('forecasts', {
  id: uuid('id').defaultRandom().primaryKey(),
  site_id: uuid('site_id').references(() => sites.id).notNull(),
  provider: varchar('provider', { length: 50 }).notNull(),
  timestamp_hour: timestamp('timestamp_hour').notNull(),
  wind_dir_deg: integer('wind_dir_deg').notNull(),
  wind_speed_kt: real('wind_speed_kt').notNull(),
  wind_gust_kt: real('wind_gust_kt').notNull(),
  temperature_c: real('temperature_c'),
  model_run_time: timestamp('model_run_time'),
  fetched_at: timestamp('fetched_at').defaultNow().notNull(),
}, (table) => [
  index('forecasts_site_idx').on(table.site_id),
  index('forecasts_timestamp_idx').on(table.timestamp_hour),
  uniqueIndex('forecasts_unique_idx').on(table.site_id, table.provider, table.timestamp_hour),
]);

// Scores table
export const scores = pgTable('scores', {
  id: uuid('id').defaultRandom().primaryKey(),
  site_id: uuid('site_id').references(() => sites.id).notNull(),
  rating: varchar('rating', { length: 10 }).notNull(),
  settings_hash: varchar('settings_hash', { length: 64 }),
  timestamp_hour: timestamp('timestamp_hour').notNull(),
  state: varchar('state', { length: 20 }).notNull(),
  score: integer('score').notNull(),
  reasons: jsonb('reasons').notNull(),
  wind_dir_deg: integer('wind_dir_deg').notNull(),
  wind_speed_kt: real('wind_speed_kt').notNull(),
  wind_gust_kt: real('wind_gust_kt').notNull(),
  off_axis_deg: integer('off_axis_deg'),
  best_window_start: timestamp('best_window_start'),
  best_window_end: timestamp('best_window_end'),
  computed_at: timestamp('computed_at').defaultNow().notNull(),
}, (table) => [
  index('scores_site_idx').on(table.site_id),
  index('scores_timestamp_idx').on(table.timestamp_hour),
  index('scores_state_idx').on(table.state),
  uniqueIndex('scores_unique_idx').on(table.site_id, table.rating, table.settings_hash, table.timestamp_hour),
]);

export type SiteRecord = typeof sites.$inferSelect;
export type NewSiteRecord = typeof sites.$inferInsert;
export type ForecastRecord = typeof forecasts.$inferSelect;
export type NewForecastRecord = typeof forecasts.$inferInsert;
export type ScoreRecord = typeof scores.$inferSelect;
export type NewScoreRecord = typeof scores.$inferInsert;
