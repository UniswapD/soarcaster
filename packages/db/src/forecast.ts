import { db } from './client';
import { forecasts, sites } from './schema';

const WINDY_URL = 'https://api.windy.com/api/point-forecast/v2';

function msToKt(ms: number): number { return ms * 1.94384; }

function uvToWind(u: number, v: number) {
  const speed = Math.sqrt(u*u + v*v);
  let dir = (270 - Math.atan2(v, u) * 180 / Math.PI) % 360;
  return { speed, dir: dir < 0 ? dir + 360 : dir };
}

export async function fetchForecastForSite(siteId: string, lat: number, lon: number): Promise<number> {
  const key = process.env.WINDY_API_KEY;
  if (!key) throw new Error('WINDY_API_KEY not set');

  const res = await fetch(WINDY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lat, lon, model: 'gfs', parameters: ['wind', 'windGust'], levels: ['surface'], key }),
  });

  if (!res.ok) throw new Error(`Windy API ${res.status}`);
  const data = await res.json();
  
  const ts = data.ts as number[];
  const u = data['wind_u-surface'] as number[];
  const v = data['wind_v-surface'] as number[];
  const g = data['gust-surface'] as number[];

  let count = 0;
  const now = new Date();

  for (let i = 0; i < ts.length; i++) {
    const t = new Date(ts[i]);
    if (t < now) continue;
    const w = uvToWind(u[i], v[i]);
    await db.insert(forecasts).values({
      site_id: siteId, provider: 'windy', timestamp_hour: t,
      wind_dir_deg: Math.round(w.dir), wind_speed_kt: Math.round(msToKt(w.speed)*10)/10,
      wind_gust_kt: Math.round(msToKt(g[i])*10)/10, fetched_at: now,
    }).onConflictDoUpdate({
      target: [forecasts.site_id, forecasts.provider, forecasts.timestamp_hour],
      set: { wind_dir_deg: Math.round(w.dir), wind_speed_kt: Math.round(msToKt(w.speed)*10)/10, wind_gust_kt: Math.round(msToKt(g[i])*10)/10, fetched_at: now },
    });
    count++;
  }
  return count;
}

export async function fetchAllForecasts() {
  console.log('Fetching Windy forecasts...');
  const all = await db.select().from(sites);
  for (const s of all) {
    try {
      const n = await fetchForecastForSite(s.id, s.launch_lat, s.launch_lon);
      console.log(`  ✓ ${s.name}: ${n} hrs`);
      await new Promise(r => setTimeout(r, 500));
    } catch (e) { console.error(`  ✗ ${s.name}: ${e}`); }
  }
  console.log('Done!');
}
