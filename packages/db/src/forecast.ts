import { db } from './client';
import { forecasts, sites } from './schema';
import { eq, and } from 'drizzle-orm';

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';

interface OpenMeteoResponse {
  hourly: {
    time: string[];
    wind_speed_10m: number[];
    wind_direction_10m: number[];
    wind_gusts_10m: number[];
    temperature_2m: number[];
  };
}

function kmhToKnots(kmh: number): number {
  return kmh * 0.539957;
}

export async function fetchForecastForSite(siteId: string, lat: number, lon: number): Promise<number> {
  const url = new URL(OPEN_METEO_URL);
  url.searchParams.set('latitude', lat.toString());
  url.searchParams.set('longitude', lon.toString());
  url.searchParams.set('hourly', 'wind_speed_10m,wind_direction_10m,wind_gusts_10m,temperature_2m');
  url.searchParams.set('wind_speed_unit', 'kmh');
  url.searchParams.set('timezone', 'Australia/Sydney');
  url.searchParams.set('forecast_days', '3');

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`Open-Meteo API error: ${response.status}`);
  }

  const data: OpenMeteoResponse = await response.json();
  const { time, wind_speed_10m, wind_direction_10m, wind_gusts_10m, temperature_2m } = data.hourly;

  let insertedCount = 0;
  const now = new Date();

  for (let i = 0; i < time.length; i++) {
    const timestamp = new Date(time[i]);
    if (timestamp < now) continue;

    const windSpeedKt = kmhToKnots(wind_speed_10m[i]);
    const windGustKt = kmhToKnots(wind_gusts_10m[i]);
    const windDir = wind_direction_10m[i];
    const tempC = temperature_2m[i];

    await db
      .insert(forecasts)
      .values({
        site_id: siteId,
        provider: 'open-meteo',
        timestamp_hour: timestamp,
        wind_dir_deg: Math.round(windDir),
        wind_speed_kt: Math.round(windSpeedKt * 10) / 10,
        wind_gust_kt: Math.round(windGustKt * 10) / 10,
        temperature_c: tempC,
        fetched_at: now,
      })
      .onConflictDoUpdate({
        target: [forecasts.site_id, forecasts.provider, forecasts.timestamp_hour],
        set: {
          wind_dir_deg: Math.round(windDir),
          wind_speed_kt: Math.round(windSpeedKt * 10) / 10,
          wind_gust_kt: Math.round(windGustKt * 10) / 10,
          temperature_c: tempC,
          fetched_at: now,
        },
      });

    insertedCount++;
  }

  return insertedCount;
}

export async function fetchAllForecasts(): Promise<void> {
  console.log('Fetching forecasts for all sites...');
  
  const allSites = await db.select().from(sites);
  
  for (const site of allSites) {
    try {
      const count = await fetchForecastForSite(site.id, site.launch_lat, site.launch_lon);
      console.log(`  ✓ ${site.name}: ${count} hours`);
      await new Promise(r => setTimeout(r, 200));
    } catch (err) {
      console.error(`  ✗ ${site.name}: ${err}`);
    }
  }
  
  console.log('Done!');
}
