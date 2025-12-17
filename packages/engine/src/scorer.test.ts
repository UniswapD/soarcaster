import { scoreSite, SiteData, ForecastData } from './scorer';

const baseSite: SiteData = {
  id: 'test-site',
  name: 'Test Site',
  rating_min: 'PG2',
  ideal_deg_ui: 90,
};

describe('scoreSite', () => {
  test('perfect conditions', () => {
    const forecast: ForecastData = { wind_dir_deg: 90, wind_speed_kt: 12, wind_gust_kt: 15 };
    const result = scoreSite(baseSite, forecast, 'PG2');
    expect(result.state).toBe('perfect');
    expect(result.score).toBeGreaterThanOrEqual(85);
  });

  test('off-axis within tolerance = flyable', () => {
    const forecast: ForecastData = { wind_dir_deg: 110, wind_speed_kt: 12, wind_gust_kt: 15 };
    const result = scoreSite(baseSite, forecast, 'PG2');
    expect(result.state).toBe('flyable');
    expect(result.off_axis_deg).toBe(20);
  });

  test('off-axis beyond max = avoid', () => {
    const forecast: ForecastData = { wind_dir_deg: 150, wind_speed_kt: 12, wind_gust_kt: 15 };
    const result = scoreSite(baseSite, forecast, 'PG2');
    expect(result.state).toBe('avoid');
  });

  test('hard-no sector = avoid', () => {
    const site: SiteData = { ...baseSite, hard_no_sectors: [{ min_deg: 200, max_deg: 220, note: 'Rotor' }] };
    const forecast: ForecastData = { wind_dir_deg: 210, wind_speed_kt: 12, wind_gust_kt: 15 };
    const result = scoreSite(site, forecast, 'PG2');
    expect(result.state).toBe('avoid');
  });

  test('gusts above max = avoid', () => {
    const forecast: ForecastData = { wind_dir_deg: 90, wind_speed_kt: 15, wind_gust_kt: 25 };
    const result = scoreSite(baseSite, forecast, 'PG2');
    expect(result.state).toBe('avoid');
  });

  test('PG2 pilot at PG4 site = avoid', () => {
    const site: SiteData = { ...baseSite, rating_min: 'PG4' };
    const forecast: ForecastData = { wind_dir_deg: 90, wind_speed_kt: 12, wind_gust_kt: 15 };
    const result = scoreSite(site, forecast, 'PG2');
    expect(result.state).toBe('avoid');
  });

  test('uses range when available', () => {
    const site: SiteData = { ...baseSite, dir_range_min_deg: 90, dir_range_max_deg: 180 };
    const forecast: ForecastData = { wind_dir_deg: 135, wind_speed_kt: 12, wind_gust_kt: 15 };
    const result = scoreSite(site, forecast, 'PG2');
    expect(result.off_axis_deg).toBe(0);
  });
});
