import { db } from './client';
import { forecasts, sites } from './schema';

const OPENMETEO_URL = 'https://api.open-meteo.com/v1/ecmwf';

export async function fetchForecastForSite(siteId: string, lat: number, lon: number): Promise<number> {
  const url = `${OPENMETEO_URL}?latitude=${lat}&longitude=${lon}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m&wind_speed_unit=kn&forecast_days=3`;
  
  const res = await fetch(url);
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
      fetched_at: now,
    }).onConflictDoUpdate({
      target: [forecasts.site_id, forecasts.provider, forecasts.timestamp_hour],
      set: {
        wind_dir_deg: Math.round(h.wind_direction_10m[i] || 0),
        wind_speed_kt: Math.round(h.wind_speed_10m[i] * 10) / 10,
        wind_gust_kt: Math.round(h.wind_gusts_10m[i] * 10) / 10,
        fetched_at: now,
      },
    });
    count++;
  }
  return count;
}

export async function fetchAllForecasts() {
  console.log('Fetching ECMWF forecasts (UTC)...');
  const all = await db.select().from(sites);
  for (const s of all) {
    try {
      const n = await fetchForecastForSite(s.id, s.launch_lat, s.launch_lon);
      console.log(`  ✓ ${s.name}: ${n} hrs`);
      await new Promise(r => setTimeout(r, 200));
    } catch (e) { console.error(`  ✗ ${s.name}: ${e}`); }
  }
  console.log('Done!');
}
