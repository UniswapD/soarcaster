'use client';
import { useState, useEffect, useMemo } from 'react';

type FlyState = 'perfect' | 'flyable' | 'marginal' | 'avoid';
type PGRating = 'PG2' | 'PG3' | 'PG4' | 'PG5';

interface HourlyData { timestamp: string; wind_speed_kt: number; wind_gust_kt: number; wind_dir_deg: number; temp_c: number|null; cloud_cover_pct: number|null; rain_mm: number|null; score: number; state: FlyState; }
interface SiteResult {
  site: { id: string; name: string; slug: string; region: string; rating_min: string; lat: number; lon: number; ideal_deg_ui: number; airspace_ceiling_ft: number };
  current: { timestamp: string; wind_dir_deg: number; wind_speed_kt: number; wind_gust_kt: number; temp_c: number|null; humidity_pct: number|null; cloud_cover_pct: number|null; rain_mm: number|null };
  best: { timestamp: string; wind_dir_deg: number; wind_speed_kt: number; wind_gust_kt: number };
  score: { state: FlyState; score: number; reasons: { type: string; message: string }[]; off_axis_deg: number };
  hourly: HourlyData[];
}

const STATE_CONFIG: Record<FlyState, { gradient: string; border: string; text: string; bg: string; icon: string; label: string }> = {
  perfect: { gradient: 'from-emerald-500/30 via-emerald-500/10 to-transparent', border: 'glow-border-perfect', text: 'text-emerald-400', bg: 'bg-emerald-500', icon: '✦', label: 'PERFECT' },
  flyable: { gradient: 'from-cyan-500/30 via-cyan-500/10 to-transparent', border: 'glow-border-flyable', text: 'text-cyan-400', bg: 'bg-cyan-500', icon: '●', label: 'FLYABLE' },
  marginal: { gradient: 'from-amber-500/25 via-amber-500/8 to-transparent', border: 'glow-border-marginal', text: 'text-amber-400', bg: 'bg-amber-500', icon: '▲', label: 'MARGINAL' },
  avoid: { gradient: 'from-red-500/20 via-red-500/5 to-transparent', border: 'glow-border-avoid', text: 'text-red-400', bg: 'bg-red-500', icon: '✕', label: 'AVOID' },
};

const RING_COLORS: Record<FlyState, string> = { perfect: '#10b981', flyable: '#06b6d4', marginal: '#f59e0b', avoid: '#ef4444' };
const compass = (d: number) => ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(d/22.5)%16];
const fmtTime = (t: string) => new Date(t).toLocaleTimeString('en-AU', { hour: 'numeric', hour12: true }).replace(' ', '').toLowerCase();
const fmtHour = (t: string) => new Date(t).getHours();

function ScoreRing({ score, state, size = 88 }: { score: number; state: FlyState; size?: number }) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = RING_COLORS[state];
  
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg className="-rotate-90 w-full h-full" viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={`ring-grad-${state}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="1" />
            <stop offset="100%" stopColor={color} stopOpacity="0.6" />
          </linearGradient>
          <filter id={`glow-${state}`}>
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke={`url(#ring-grad-${state})`} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset} filter={`url(#glow-${state})`} className="transition-all duration-1000 ease-out" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tracking-tight" style={{ color }}>{score}</span>
      </div>
    </div>
  );
}

function WindCompass({ dir, ideal, speed, gust }: { dir: number; ideal: number; speed: number; gust: number }) {
  const diffRaw = ((dir - ideal + 540) % 360) - 180;
  const isOnAxis = Math.abs(diffRaw) <= 20;
  
  return (
    <div className="flex items-center gap-4">
      <div className="relative w-16 h-16">
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="compass-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.1)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.02)" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill="url(#compass-grad)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
          {['N','E','S','W'].map((label, i) => (
            <text key={label} x="32" y="8" fill="rgba(255,255,255,0.3)" fontSize="6" fontWeight="600" textAnchor="middle" transform={`rotate(${i*90} 32 32)`}>{label}</text>
          ))}
          <g transform={`rotate(${ideal} 32 32)`}>
            <path d="M32 10 L35 22 L32 19 L29 22 Z" fill="rgba(255,255,255,0.15)" />
          </g>
          <g transform={`rotate(${dir} 32 32)`}>
            <path d="M32 8 L36 24 L32 20 L28 24 Z" fill={isOnAxis ? '#10b981' : '#06b6d4'} filter="url(#glow-flyable)" />
          </g>
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-[10px] font-bold font-mono text-white/60">{compass(dir)}</span>
        </div>
      </div>
      <div className="text-right">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-bold font-mono tracking-tight">{speed.toFixed(0)}</span>
          <span className="text-sm text-white/40">kt</span>
        </div>
        <div className="text-sm text-white/50">
          G<span className="font-mono font-medium">{gust.toFixed(0)}</span>
          <span className="text-white/30 ml-2">{compass(dir)}</span>
        </div>
      </div>
    </div>
  );
}

function WeatherChip({ icon, value, unit, warn }: { icon: string; value: string|number; unit?: string; warn?: boolean }) {
  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium ${warn ? 'bg-amber-500/20 text-amber-300' : 'bg-white/[0.04] text-white/70'}`}>
      <span className="text-sm">{icon}</span>
      <span className="font-mono">{value}</span>
      {unit && <span className="text-white/40">{unit}</span>}
    </div>
  );
}

function HourlyChart({ hourly, expanded }: { hourly: HourlyData[]; expanded: boolean }) {
  const maxGust = Math.max(...hourly.map(h => h.wind_gust_kt), 20);
  const daylight = { start: 6, end: 20 };
  
  return (
    <div className={`mt-5 transition-all duration-500 ${expanded ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden'}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-medium text-white/40 uppercase tracking-wider">Hourly Forecast</span>
        <div className="flex items-center gap-4 text-[10px] text-white/40">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-gradient-to-t from-cyan-600 to-cyan-400"></span>Wind</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-white/20"></span>Gust</span>
        </div>
      </div>
      <div className="relative">
        <div className="flex items-end gap-[2px] h-20">
          {hourly.map((h, i) => {
            const hour = fmtHour(h.timestamp);
            const isDaylight = hour >= daylight.start && hour < daylight.end;
            const gustHeight = (h.wind_gust_kt / maxGust) * 100;
            const windHeight = (h.wind_speed_kt / maxGust) * 100;
            const barColor = h.state === 'perfect' ? 'from-emerald-600 to-emerald-400' : h.state === 'flyable' ? 'from-cyan-600 to-cyan-400' : h.state === 'marginal' ? 'from-amber-600 to-amber-400' : 'from-red-600 to-red-400';
            
            return (
              <div key={i} className="flex-1 flex flex-col items-center group cursor-pointer">
                <div className={`w-full relative h-16 rounded-t ${!isDaylight ? 'opacity-50' : ''}`}>
                  <div className="absolute bottom-0 inset-x-0 bg-white/[0.08] rounded-t transition-all" style={{ height: `${gustHeight}%` }} />
                  <div className={`absolute bottom-0 inset-x-0 bg-gradient-to-t ${barColor} rounded-t transition-all`} style={{ height: `${windHeight}%` }} />
                </div>
                <span className={`text-[9px] mt-1 font-mono ${isDaylight ? 'text-white/40' : 'text-white/20'}`}>{hour}</span>
                
                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 glass rounded-lg px-3 py-2 text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none z-20 shadow-xl">
                  <div className="font-semibold text-white">{fmtTime(h.timestamp)}</div>
                  <div className="text-white/70 font-mono">{h.wind_speed_kt.toFixed(0)}kt G{h.wind_gust_kt.toFixed(0)}</div>
                  {h.temp_c != null && <div className="text-white/50">{h.temp_c}°C</div>}
                  {h.rain_mm != null && h.rain_mm > 0 && <div className="text-blue-400">🌧 {h.rain_mm}mm</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SiteCard({ result, isExpanded, onToggle }: { result: SiteResult; isExpanded: boolean; onToggle: () => void }) {
  const cfg = STATE_CONFIG[result.score.state];
  const warnings = result.score.reasons.filter(r => r.type !== 'info');
  const gustSpread = result.current.wind_gust_kt - result.current.wind_speed_kt;
  const hasRain = result.current.rain_mm != null && result.current.rain_mm > 0;
  
  return (
    <div className={`relative rounded-3xl overflow-hidden transition-premium ${cfg.border}`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${cfg.gradient} pointer-events-none`} />
      <div className="relative glass">
        <button onClick={onToggle} className="w-full p-5 text-left transition-colors hover:bg-white/[0.02]">
          <div className="flex items-start gap-5">
            <ScoreRing score={result.score.score} state={result.score.state} />
            
            <div className="flex-1 min-w-0 pt-1">
              <div className="flex items-center gap-2 mb-2">
                <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${cfg.text} bg-white/[0.08]`}>
                  {result.score.state}
                </span>
                <span className="text-[11px] text-white/30 font-mono">{result.site.rating_min}+</span>
                {hasRain && <span className="text-blue-400 text-xs">🌧️</span>}
              </div>
              <h3 className="text-xl font-semibold text-white truncate mb-1">{result.site.name}</h3>
              <p className="text-sm text-white/40">{result.site.region}</p>
            </div>
            
            <WindCompass dir={result.current.wind_dir_deg} ideal={result.site.ideal_deg_ui} speed={result.current.wind_speed_kt} gust={result.current.wind_gust_kt} />
          </div>
          
          <div className="flex flex-wrap gap-2 mt-4">
            {result.current.temp_c != null && <WeatherChip icon="🌡" value={result.current.temp_c} unit="°C" />}
            {result.current.humidity_pct != null && <WeatherChip icon="💧" value={result.current.humidity_pct} unit="%" />}
            {result.current.cloud_cover_pct != null && <WeatherChip icon="☁️" value={result.current.cloud_cover_pct} unit="%" />}
            {gustSpread > 7 && <WeatherChip icon="⚠️" value={`+${gustSpread.toFixed(0)}`} unit="kt spread" warn />}
            {hasRain && <WeatherChip icon="🌧" value={result.current.rain_mm!} unit="mm" warn />}
          </div>
          
          {warnings.length > 0 && (
            <p className="mt-3 text-sm text-amber-400/90">{warnings.map(w => w.message).join(' · ')}</p>
          )}
        </button>
        
        <div className={`transition-all duration-500 ease-out overflow-hidden ${isExpanded ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'}`}>
          <div className="px-5 pb-5 border-t border-white/[0.06]">
            <div className="grid grid-cols-4 gap-2 mt-5">
              {[
                { label: 'NOW', value: fmtTime(result.current.timestamp), accent: false },
                { label: 'BEST', value: fmtTime(result.best.timestamp), accent: true },
                { label: 'OFF-AXIS', value: `${result.score.off_axis_deg}°`, accent: false },
                { label: 'IDEAL', value: compass(result.site.ideal_deg_ui), accent: false },
              ].map((item, i) => (
                <div key={i} className="glass-subtle rounded-xl p-3 text-center">
                  <div className="text-[9px] font-medium text-white/30 uppercase tracking-wider mb-1">{item.label}</div>
                  <div className={`text-lg font-bold font-mono ${item.accent ? 'text-emerald-400' : 'text-white'}`}>{item.value}</div>
                </div>
              ))}
            </div>
            
            <HourlyChart hourly={result.hourly} expanded={isExpanded} />
            
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/[0.04] text-[11px] text-white/30">
              <span>Airspace ceiling: {result.site.airspace_ceiling_ft.toLocaleString()}ft AGL</span>
              <span className="font-mono">ECMWF</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mt-4">
              <a href={`https://maps.google.com/maps?daddr=${result.site.lat},${result.site.lon}`} target="_blank" rel="noopener"
                className="btn-premium flex items-center justify-center gap-2 py-3.5 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm font-medium text-white/80">
                <span>📍</span> Directions
              </a>
              <a href={`https://www.windy.com/${result.site.lat}/${result.site.lon}?${result.site.lat},${result.site.lon},12`} target="_blank" rel="noopener"
                className="btn-premium flex items-center justify-center gap-2 py-3.5 rounded-xl bg-white/[0.05] border border-white/[0.08] text-sm font-medium text-white/80">
                <span>🌊</span> Windy
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`btn-premium py-3 rounded-xl text-sm font-semibold transition-all border ${
        active 
          ? 'bg-gradient-to-br from-cyan-500/20 to-cyan-500/5 border-cyan-500/30 text-cyan-400' 
          : 'bg-white/[0.03] border-white/[0.06] text-white/50 hover:text-white/70 hover:bg-white/[0.05]'
      }`}>
      {children}
    </button>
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
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/sites?rating=${rating}&timeframe=${timeframe}&region=${region}`)
      .then(r => r.json())
      .then(d => { 
        setResults(d.results || []); 
        setRegions(d.regions || []); 
        setLoading(false); 
        setLastUpdate(new Date()); 
      })
      .catch(() => setLoading(false));
  }, [rating, timeframe, region]);

  const groups = useMemo(() => ({
    perfect: results.filter(r => r.score.state === 'perfect'),
    flyable: results.filter(r => r.score.state === 'flyable'),
    marginal: results.filter(r => r.score.state === 'marginal'),
    avoid: results.filter(r => r.score.state === 'avoid'),
  }), [results]);

  const stats = useMemo(() => ({
    total: results.length,
    flyable: groups.perfect.length + groups.flyable.length,
  }), [results, groups]);

  return (
    <main className="min-h-screen pb-28">
      <header className="sticky top-0 z-50 glass border-b border-white/[0.06]">
        <div className="max-w-2xl mx-auto px-5 py-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h1 className="text-3xl font-bold gradient-text tracking-tight">SoarCaster</h1>
              <p className="text-sm text-white/40 mt-0.5">NSW Coastal Paragliding Forecast</p>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-medium text-white/30 uppercase tracking-widest">ECMWF</div>
              {lastUpdate && <div className="text-[11px] text-white/20 font-mono mt-0.5">{lastUpdate.toLocaleTimeString()}</div>}
              {stats.flyable > 0 && (
                <div className="text-xs text-emerald-400 font-medium mt-1">{stats.flyable} site{stats.flyable !== 1 ? 's' : ''} flyable</div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 mb-3">
            {(['PG2', 'PG3', 'PG4', 'PG5'] as PGRating[]).map(r => (
              <FilterButton key={r} active={rating === r} onClick={() => setRating(r)}>{r}</FilterButton>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              { k: 'now', l: 'Now', i: '◉' },
              { k: 'today', l: 'Today', i: '◐' },
              { k: 'tomorrow', l: 'Tomorrow', i: '○' },
            ].map(t => (
              <FilterButton key={t.k} active={timeframe === t.k} onClick={() => setTimeframe(t.k)}>
                <span className="mr-2 opacity-60">{t.i}</span>{t.l}
              </FilterButton>
            ))}
          </div>

          <select value={region} onChange={e => setRegion(e.target.value)}
            className="w-full py-3 px-4 rounded-xl bg-white/[0.03] border border-white/[0.08] text-sm text-white/70 font-medium focus:outline-none focus:border-cyan-500/40 cursor-pointer transition-colors">
            <option value="all" className="bg-[#0a0a12]">All Regions</option>
            {regions.map(r => <option key={r} value={r} className="bg-[#0a0a12]">{r}</option>)}
          </select>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-5 py-8">
        {loading ? (
          <div className="space-y-5 stagger-children">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-3xl glass p-5">
                <div className="flex items-center gap-5">
                  <div className="w-[88px] h-[88px] rounded-full bg-white/[0.05] animate-pulse" />
                  <div className="flex-1 space-y-3">
                    <div className="h-4 w-24 bg-white/[0.05] rounded-lg animate-pulse" />
                    <div className="h-6 w-48 bg-white/[0.05] rounded-lg animate-pulse" />
                    <div className="h-4 w-32 bg-white/[0.05] rounded-lg animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-6">🪂</div>
            <p className="text-xl text-white/40 font-medium">No sites match your filters</p>
            <p className="text-sm text-white/25 mt-2">Try adjusting your rating or timeframe</p>
          </div>
        ) : (
          <div className="space-y-10">
            {(['perfect', 'flyable', 'marginal', 'avoid'] as FlyState[]).map(state => {
              if (groups[state].length === 0) return null;
              const cfg = STATE_CONFIG[state];
              return (
                <section key={state}>
                  <div className="flex items-center gap-3 mb-5">
                    <span className={`text-xl ${cfg.text}`}>{cfg.icon}</span>
                    <h2 className={`text-sm font-bold uppercase tracking-widest ${cfg.text}`}>{cfg.label}</h2>
                    <span className="text-xs text-white/25 font-mono">({groups[state].length})</span>
                    <div className="flex-1 h-px bg-gradient-to-r from-white/10 via-white/5 to-transparent" />
                  </div>
                  <div className="space-y-5 stagger-children">
                    {groups[state].map(r => (
                      <SiteCard key={r.site.id} result={r} isExpanded={expanded === r.site.id} onToggle={() => setExpanded(expanded === r.site.id ? null : r.site.id)} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <footer className="fixed bottom-0 inset-x-0 glass border-t border-white/[0.06]">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center justify-between">
          <p className="text-xs text-white/40">⚠️ Always verify conditions on-site before flying</p>
          <p className="text-xs text-white/25 font-mono">v2.0</p>
        </div>
      </footer>
    </main>
  );
}
