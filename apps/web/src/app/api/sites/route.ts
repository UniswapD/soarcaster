import { NextResponse } from 'next/server';
import { db, sites, forecasts } from '@soarcaster/db';
import { eq, gte, lte, and, asc } from 'drizzle-orm';
import { scoreSite, SiteData, ForecastData, PGRating, DEFAULT_THRESHOLDS } from '@soarcaster/engine';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rating = (searchParams.get('rating') || 'PG3') as PGRating;
  const region = searchParams.get('region') || 'all';
  const timeframe = searchParams.get('timeframe') || 'now';

  const allSites = await db.select().from(sites);
  const filteredSites = region === 'all' 
    ? allSites 
    : allSites.filter(s => s.region === region);

  const now = new Date();
  let startTime: Date;
  let endTime: Date;

  if (timeframe === 'now') {
    startTime = now;
    endTime = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  } else if (timeframe === 'today') {
    startTime = now;
    endTime = new Date(now);
    endTime.setHours(23, 59, 59, 999);
  } else {
    startTime = new Date(now);
    startTime.setDate(startTime.getDate() + 1);
    startTime.setHours(6, 0, 0, 0);
    endTime = new Date(startTime);
    endTime.setHours(18, 0, 0, 0);
  }

  const results = [];

  for (const site of filteredSites) {
    const siteForecasts = await db
      .select()
      .from(forecasts)
      .where(
        and(
          eq(forecasts.site_id, site.id),
          gte(forecasts.timestamp_hour, startTime),
          lte(forecasts.timestamp_hour, endTime)
        )
      )
      .orderBy(asc(forecasts.timestamp_hour));

    if (siteForecasts.length === 0) continue;

    const siteData: SiteData = {
      id: site.id,
      name: site.name,
      rating_min: site.rating_min as PGRating,
      ideal_deg_ui: site.ideal_deg_ui,
      dir_range_min_deg: site.dir_range_min_deg,
      dir_range_max_deg: site.dir_range_max_deg,
      tolerances: site.tolerances as any,
      hard_no_sectors: site.hard_no_sectors as any,
      min_soar_kt: site.min_soar_kt,
      max_kt_pg2: site.max_kt_pg2,
      max_kt_pg3: site.max_kt_pg3,
      max_kt_pg4: site.max_kt_pg4,
      max_kt_pg5: site.max_kt_pg5,
      requires_supervision: site.requires_supervision,
      requires_radio: site.requires_radio,
      requires_induction: site.requires_induction,
    };

    let bestScore = -1;
    let bestHour = siteForecasts[0];
    let bestResult = null;

    for (const fc of siteForecasts) {
      const forecast: ForecastData = {
        wind_dir_deg: fc.wind_dir_deg,
        wind_speed_kt: fc.wind_speed_kt,
        wind_gust_kt: fc.wind_gust_kt,
      };

      const result = scoreSite(siteData, forecast, rating);
      
      if (result.score > bestScore) {
        bestScore = result.score;
        bestHour = fc;
        bestResult = result;
      }
    }

    if (bestResult) {
      results.push({
        site: {
          id: site.id,
          name: site.name,
          slug: site.slug,
          region: site.region,
          rating_min: site.rating_min,
          ideal_deg_ui: site.ideal_deg_ui,
          lat: site.launch_lat,
          lon: site.launch_lon,
        },
        forecast: {
          timestamp: bestHour.timestamp_hour,
          wind_dir_deg: bestHour.wind_dir_deg,
          wind_speed_kt: bestHour.wind_speed_kt,
          wind_gust_kt: bestHour.wind_gust_kt,
        },
        score: bestResult,
      });
    }
  }

  results.sort((a, b) => {
    const stateOrder = { perfect: 0, flyable: 1, marginal: 2, avoid: 3 };
    const stateDiff = stateOrder[a.score.state] - stateOrder[b.score.state];
    if (stateDiff !== 0) return stateDiff;
    return b.score.score - a.score.score;
  });

  const regions = [...new Set(allSites.map(s => s.region))].sort();

  return NextResponse.json({ results, regions, rating, timeframe });
}
