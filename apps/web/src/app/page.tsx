'use client';

import { useState, useEffect } from 'react';

type FlyState = 'perfect' | 'flyable' | 'marginal' | 'avoid';
type PGRating = 'PG2' | 'PG3' | 'PG4' | 'PG5';

interface SiteResult {
  site: {
    id: string;
    name: string;
    slug: string;
    region: string;
    rating_min: string;
    ideal_deg_ui: number;
    lat: number;
    lon: number;
  };
  forecast: {
    timestamp: string;
    wind_dir_deg: number;
    wind_speed_kt: number;
    wind_gust_kt: number;
  };
  score: {
    state: FlyState;
    score: number;
    reasons: { type: string; message: string }[];
    off_axis_deg: number;
  };
}

const STATE_COLORS: Record<FlyState, string> = {
  perfect: 'bg-green-500',
  flyable: 'bg-blue-500',
  marginal: 'bg-amber-500',
  avoid: 'bg-red-500',
};

const STATE_LABELS: Record<FlyState, string> = {
  perfect: 'Perfect',
  flyable: 'Flyable',
  marginal: 'Marginal',
  avoid: 'Avoid',
};

function degToCompass(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

function SiteCard({ result, expanded, onToggle }: { result: SiteResult; expanded: boolean; onToggle: () => void }) {
  const { site, forecast, score } = result;
  const time = new Date(forecast.timestamp).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' });
  
  const warnings = score.reasons.filter(r => r.type === 'warning' || r.type === 'danger');
  const infos = score.reasons.filter(r => r.type === 'info');

  return (
    <div className="bg-zinc-900 rounded-lg border border-zinc-800 overflow-hidden">
      <button onClick={onToggle} className="w-full p-4 text-left hover:bg-zinc-800/50 transition">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className={`px-2 py-1 rounded text-sm font-medium text-white ${STATE_COLORS[score.state]}`}>
              {STATE_LABELS[score.state]}
            </span>
            <div>
              <h3 className="font-semibold">{site.name}</h3>
              <p className="text-sm text-zinc-400">{site.region} · {site.rating_min}+</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{score.score}</div>
            <div className="text-sm text-zinc-400">
              {degToCompass(forecast.wind_dir_deg)} {forecast.wind_speed_kt.toFixed(0)}kt
              <span className="text-zinc-500"> G{forecast.wind_gust_kt.toFixed(0)}</span>
            </div>
          </div>
        </div>
        
        {warnings.length > 0 && (
          <div className="mt-2 text-sm text-amber-400">
            {warnings.length} flag{warnings.length > 1 ? 's' : ''}: {warnings.map(w => w.message).join(', ')}
          </div>
        )}
      </button>
      
      {expanded && (
        <div className="px-4 pb-4 border-t border-zinc-800 pt-3 space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-zinc-500">Best time:</span> {time}
            </div>
            <div>
              <span className="text-zinc-500">Off-axis:</span> {score.off_axis_deg}°
            </div>
            <div>
              <span className="text-zinc-500">Ideal dir:</span> {degToCompass(site.ideal_deg_ui)} ({site.ideal_deg_ui}°)
            </div>
            <div>
              <span className="text-zinc-500">Wind:</span> {forecast.wind_dir_deg}°
            </div>
          </div>
          
          {score.reasons.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs text-zinc-500 uppercase">Details</p>
              {score.reasons.map((r, i) => (
                <div key={i} className={`text-sm ${r.type === 'danger' ? 'text-red-400' : r.type === 'warning' ? 'text-amber-400' : 'text-zinc-400'}`}>
                  • {r.message}
                </div>
              ))}
            </div>
          )}
          
          <div className="flex gap-2 pt-2">
            
              href={`https://www.google.com/maps/dir/?api=1&destination=${site.lat},${site.lon}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 text-sm bg-zinc-800 hover:bg-zinc-700 rounded transition"
            >
              Directions
            </a>
            
              href={`https://www.windy.com/${site.lat}/${site.lon}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 text-sm bg-zinc-800 hover:bg-zinc-700 rounded transition"
            >
              Windy
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [rating, setRating] = useState<PGRating>('PG3');
  const [timeframe, setTimeframe] = useState('now');
  const [region, setRegion] = useState('all');
  const [results, setResults] = useState<SiteResult[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/sites?rating=${rating}&timeframe=${timeframe}&region=${region}`)
      .then(res => res.json())
      .then(data => {
        setResults(data.results);
        setRegions(data.regions);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [rating, timeframe, region]);

  const grouped = {
    perfect: results.filter(r => r.score.state === 'perfect'),
    flyable: results.filter(r => r.score.state === 'flyable'),
    marginal: results.filter(r => r.score.state === 'marginal'),
    avoid: results.filter(r => r.score.state === 'avoid'),
  };

  return (
    <main className="max-w-2xl mx-auto p-4 pb-16">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">SoarCaster</h1>
        <p className="text-zinc-400">NSW Coastal Paragliding Conditions</p>
      </header>

      {/* Rating Tabs */}
      <div className="flex gap-1 mb-4 bg-zinc-900 p-1 rounded-lg">
        {(['PG2', 'PG3', 'PG4', 'PG5'] as PGRating[]).map(r => (
          <button
            key={r}
            onClick={() => setRating(r)}
            className={`flex-1 py-2 rounded text-sm font-medium transition ${rating === r ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'}`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Time Tabs */}
      <div className="flex gap-1 mb-4 bg-zinc-900 p-1 rounded-lg">
        {[
          { key: 'now', label: 'Now' },
          { key: 'today', label: 'Today' },
          { key: 'tomorrow', label: 'Tomorrow' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTimeframe(t.key)}
            className={`flex-1 py-2 rounded text-sm font-medium transition ${timeframe === t.key ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Region Filter */}
      <div className="mb-6">
        <select
          value={region}
          onChange={e => setRegion(e.target.value)}
          className="w-full p-2 bg-zinc-900 border border-zinc-800 rounded-lg text-sm"
        >
          <option value="all">All Regions</option>
          {regions.map(r => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      {/* Results */}
      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading conditions...</div>
      ) : results.length === 0 ? (
        <div className="text-center py-12 text-zinc-500">No sites found</div>
      ) : (
        <div className="space-y-6">
          {grouped.perfect.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-green-400 mb-3">Perfect Conditions</h2>
              <div className="space-y-2">
                {grouped.perfect.map(r => (
                  <SiteCard key={r.site.id} result={r} expanded={expanded === r.site.id} onToggle={() => setExpanded(expanded === r.site.id ? null : r.site.id)} />
                ))}
              </div>
            </section>
          )}
          
          {grouped.flyable.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-blue-400 mb-3">Flyable</h2>
              <div className="space-y-2">
                {grouped.flyable.map(r => (
                  <SiteCard key={r.site.id} result={r} expanded={expanded === r.site.id} onToggle={() => setExpanded(expanded === r.site.id ? null : r.site.id)} />
                ))}
              </div>
            </section>
          )}
          
          {grouped.marginal.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-amber-400 mb-3">Marginal</h2>
              <div className="space-y-2">
                {grouped.marginal.map(r => (
                  <SiteCard key={r.site.id} result={r} expanded={expanded === r.site.id} onToggle={() => setExpanded(expanded === r.site.id ? null : r.site.id)} />
                ))}
              </div>
            </section>
          )}
          
          {grouped.avoid.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-red-400 mb-3">Avoid</h2>
              <div className="space-y-2">
                {grouped.avoid.map(r => (
                  <SiteCard key={r.site.id} result={r} expanded={expanded === r.site.id} onToggle={() => setExpanded(expanded === r.site.id ? null : r.site.id)} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
