import { db } from './client';
import { forecasts, sites } from './schema';

const OPENMETEO_URL = 'https://api.open-meteo.com/v1/ecmwf';

export async function fetchForecastForSite(siteId: string, lat: number, lon: number): Promise<number> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    hourly: 'wind_speed_10m,wind_gusts_10m,wind_direction_10m,temperature_2m,relative_humidity_2m,cloud_cover,precipitation,surface_pressure',
    wind_speed_unit: 'kn',
    forecast_days: '3',
  });

  const res = await fetch(`${OPENMETEO_URL}?${params}`);
  if (!res.ok) throw new Error(`Open-Meteo error ${res.status}`);
  
  const data = await res.json();
  const h = data.hourly;
  
  let count = 0;
  const now = new Date();

  for (let i = 0; i < h.time.length; i++) {
    const timestamp = new Date(h.time[i] + 'Z');
    if (timestamp < new Date(now.getTime() - 2 * 60 * 60 * 1000)) continue;
    if (h.wind_speed_10m[i] === null) continue;

    await db.insert(forecasts).values({
      site_id: siteId,
      provider: 'ecmwf',
      timestamp_hour: timestamp,
      wind_dir_deg: Math.round(h.wind_direction_10m[i] || 0),
      wind_speed_kt: Math.round(h.wind_speed_10m[i] * 10) / 10,
      wind_gust_kt: Math.round(h.wind_gusts_10m[i] * 10) / 10,
      temp_c: h.temperature_2m[i] != null ? Math.round(h.temperature_2m[i] * 10) / 10 : null,
      humidity_pct: h.relative_humidity_2m[i] != null ? Math.round(h.relative_humidity_2m[i]) : null,
      cloud_cover_pct: h.cloud_cover[i] != null ? Math.round(h.cloud_cover[i]) : null,
      rain_mm: h.precipitation[i] != null ? Math.round(h.precipitation[i] * 10) / 10 : null,
      pressure_hpa: h.surface_pressure[i] != null ? Math.round(h.surface_pressure[i] * 10) / 10 : null,
      fetched_at: now,
    }).onConflictDoUpdate({
      target: [forecasts.site_id, forecasts.provider, forecasts.timestamp_hour],
      set: {
        wind_dir_deg: Math.round(h.wind_direction_10m[i] || 0),
        wind_speed_kt: Math.round(h.wind_speed_10m[i] * 10) / 10,
        wind_gust_kt: Math.round(h.wind_gusts_10m[i] * 10) / 10,
        temp_c: h.temperature_2m[i] != null ? Math.round(h.temperature_2m[i] * 10) / 10 : null,
        humidity_pct: h.relative_humidity_2m[i] != null ? Math.round(h.relative_humidity_2m[i]) : null,
        cloud_cover_pct: h.cloud_cover[i] != null ? Math.round(h.cloud_cover[i]) : null,
        rain_mm: h.precipitation[i] != null ? Math.round(h.precipitation[i] * 10) / 10 : null,
        pressure_hpa: h.surface_pressure[i] != null ? Math.round(h.surface_pressure[i] * 10) / 10 : null,
        fetched_at: now,
      },
    });
    count++;
  }
  return count;
}

export async function fetchAllForecasts() {
  console.log('Fetching ECMWF forecasts (full weather data)...');
  const all = await db.select().from(sites);
  for (const s of all) {
    try {
      const n = await fetchForecastForSite(s.id, s.launch_lat, s.launch_lon);
      console.log(`  ✓ ${s.name}: ${n} hrs`);
      await new Promise(r => setTimeout(r, 250));
    } catch (e) { console.error(`  ✗ ${s.name}: ${e}`); }
  }
  console.log('Done!');
}
