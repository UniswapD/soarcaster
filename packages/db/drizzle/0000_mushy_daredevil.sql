CREATE TABLE "forecasts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"provider" varchar(50) NOT NULL,
	"timestamp_hour" timestamp NOT NULL,
	"wind_dir_deg" integer NOT NULL,
	"wind_speed_kt" real NOT NULL,
	"wind_gust_kt" real NOT NULL,
	"temperature_c" real,
	"model_run_time" timestamp,
	"fetched_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"rating" varchar(10) NOT NULL,
	"settings_hash" varchar(64),
	"timestamp_hour" timestamp NOT NULL,
	"state" varchar(20) NOT NULL,
	"score" integer NOT NULL,
	"reasons" jsonb NOT NULL,
	"wind_dir_deg" integer NOT NULL,
	"wind_speed_kt" real NOT NULL,
	"wind_gust_kt" real NOT NULL,
	"off_axis_deg" integer,
	"best_window_start" timestamp,
	"best_window_end" timestamp,
	"computed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"region" varchar(100) NOT NULL,
	"launch_lat" real NOT NULL,
	"launch_lon" real NOT NULL,
	"launch_elevation_m" integer,
	"landing_lat" real,
	"landing_lon" real,
	"rating_min" varchar(10) NOT NULL,
	"ideal_deg_ui" integer NOT NULL,
	"ideal_source" varchar(50) NOT NULL,
	"dir_range_min_deg" integer,
	"dir_range_max_deg" integer,
	"tolerances" jsonb,
	"hard_no_sectors" jsonb,
	"min_soar_kt" real,
	"max_kt_pg2" real,
	"max_kt_pg3" real,
	"max_kt_pg4" real,
	"max_kt_pg5" real,
	"requires_supervision" boolean DEFAULT false,
	"requires_radio" boolean DEFAULT false,
	"requires_induction" boolean DEFAULT false,
	"hazards" text,
	"source_links" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "sites_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "scores_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "forecasts_site_idx" ON "forecasts" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "forecasts_timestamp_idx" ON "forecasts" USING btree ("timestamp_hour");--> statement-breakpoint
CREATE UNIQUE INDEX "forecasts_unique_idx" ON "forecasts" USING btree ("site_id","provider","timestamp_hour");--> statement-breakpoint
CREATE INDEX "scores_site_idx" ON "scores" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "scores_timestamp_idx" ON "scores" USING btree ("timestamp_hour");--> statement-breakpoint
CREATE INDEX "scores_state_idx" ON "scores" USING btree ("state");--> statement-breakpoint
CREATE UNIQUE INDEX "scores_unique_idx" ON "scores" USING btree ("site_id","rating","settings_hash","timestamp_hour");--> statement-breakpoint
CREATE INDEX "sites_region_idx" ON "sites" USING btree ("region");--> statement-breakpoint
CREATE INDEX "sites_rating_idx" ON "sites" USING btree ("rating_min");