'use client';
import { useState, useEffect } from 'react';

type FlyState = 'perfect' | 'flyable' | 'marginal' | 'avoid';
type PGRating = 'PG2' | 'PG3' | 'PG4' | 'PG5';

interface SiteResult {
  site: { id: string; name: string; region: string; rating_min: string; lat: number; lon: number; };
  forecast: { timestamp: string; wind_dir_deg: number; wind_speed_kt: number; wind_gust_kt: number; };
  score: { state: FlyState; score: number; reasons: { type: string; message: string }[]; off_axis_deg: number; };
}

const GLOW: Record<FlyState, string> = { perfect: 'glow-perfect', flyable: 'glow-flyable', marginal: 'glow-marginal', avoid: 'glow-avoid' };
const PILL_BG: Record<FlyState, string> = { perfect: 'bg-emerald-500', flyable: 'bg-blue-500', marginal: 'bg-amber-500', avoid: 'bg-red-500' };
const SECTION_COLOR: Record<FlyState, string> = { perfect: 'text-emerald-400', flyable: 'text-blue-400', marginal: 'text-amber-400', avoid: 'text-red-400' };
const RING_COLOR: Record<FlyState, string> = { perfect: '#10b981', flyable: '#3b82f6', marginal: '#f59e0b', avoid: '#ef4444' };

function compass(deg: number) { return ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(deg/22.5)%16]; }

function ScoreRing({ score, state }: { score: number; state: FlyState }) {
  const c = 2 * Math.PI * 20, offset = c - (score / 100) * c;
  return (
    <div className="relative w-14 h-14">
      <svg className="-rotate-90 w-14 h-14" viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
        <circle cx="24" cy="24" r="20" fill="none" stroke={RING_COLOR[state]} strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={offset} className="transition-all duration-500" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-lg font-bold">{score}</span>
    </div>
  );
}

function Card({ r, open, toggle }: { r: SiteResult; open: boolean; toggle: () => void }) {
  const warns = r.score.reasons.filter(x => x.type !== 'info');
  const infos = r.score.reasons.filter(x => x.type === 'info');
  const time = new Date(r.forecast.timestamp).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' });
  return (
    <div className={`glass rounded-2xl overflow-hidden transition-all ${GLOW[r.score.state]}`}>
      <button onClick={toggle} className="w-full p-4 text-left hover:bg-white/5 transition">
        <div className="flex items-center gap-4">
          <ScoreRing score={r.score.score} state={r.score.state} />
          <div className="flex-1 min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold text-white mb-1 ${PILL_BG[r.score.state]}`}>
              {r.score.state.charAt(0).toUpperCase() + r.score.state.slice(1)}
            </span>
            <h3 className="font-semibold text-white truncate">{r.site.name}</h3>
            <p className="text-sm text-zinc-500">{r.site.region} · {r.site.rating_min}+</p>
          </div>
          <div className="text-right">
            <div className="text-lg font-bold">{r.forecast.wind_speed_kt.toFixed(0)}<span className="text-zinc-500 text-sm">kt</span></div>
            <div className="text-xs text-zinc-500">{compass(r.forecast.wind_dir_deg)} G{r.forecast.wind_gust_kt.toFixed(0)}</div>
          </div>
        </div>
        {warns.length > 0 && <p className="mt-2 text-sm text-amber-400">{warns.map(w => w.message).join(' · ')}</p>}
      </button>
      {open && (
        <div className="px-4 pb-4 border-t border-white/5 pt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="glass rounded-lg p-2"><span className="text-zinc-500 text-xs">Best time</span><p className="font-medium">{time}</p></div>
            <div className="glass rounded-lg p-2"><span className="text-zinc-500 text-xs">Off-axis</span><p className="font-medium">{r.score.off_axis_deg}°</p></div>
          </div>
          {infos.length > 0 && <div className="text-sm text-zinc-400 space-y-1">{infos.map((i,idx) => <p key={idx}>• {i.message}</p>)}</div>}
          <div className="flex gap-2">
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${r.site.lat},${r.site.lon}`} target="_blank" className="flex-1 text-center py-2 glass rounded-lg text-sm hover:bg-white/10">Directions</a>
            <a href={`https://www.windy.com/${r.site.lat}/${r.site.lon}`} target="_blank" className="flex-1 text-center py-2 glass rounded-lg text-sm hover:bg-white/10">Windy</a>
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
      .then(r => r.json())
      .then(d => { setResults(d.results || []); setRegions(d.regions || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [rating, timeframe, region]);

  const g = { perfect: results.filter(r => r.score.state === 'perfect'), flyable: results.filter(r => r.score.state === 'flyable'), marginal: results.filter(r => r.score.state === 'marginal'), avoid: results.filter(r => r.score.state === 'avoid') };
  const sections: { k: FlyState; t: string; e: string }[] = [{ k: 'perfect', t: 'Perfect', e: '✨' }, { k: 'flyable', t: 'Flyable', e: '👍' }, { k: 'marginal', t: 'Marginal', e: '⚠️' }, { k: 'avoid', t: 'Avoid', e: '🚫' }];

  return (
    <main className="min-h-screen pb-20">
      <header className="sticky top-0 z-50 glass border-b border-white/5">
        <div className="max-w-xl mx-auto px-4 py-4 space-y-3">
          <div className="flex items-center justify-between">
            <div><h1 className="text-xl font-bold">🪂 SoarCaster</h1><p className="text-xs text-zinc-500">NSW Coastal Paragliding</p></div>
          </div>
          <div className="flex gap-1 p-1 glass rounded-xl">
            {(['PG2','PG3','PG4','PG5'] as PGRating[]).map(r => <button key={r} onClick={() => setRating(r)} className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${rating === r ? 'bg-white/10 text-white' : 'text-zinc-500'}`}>{r}</button>)}
          </div>
          <div className="flex gap-1 p-1 glass rounded-xl">
            {[{k:'now',l:'Now'},{k:'today',l:'Today'},{k:'tomorrow',l:'Tomorrow'}].map(t => <button key={t.k} onClick={() => setTimeframe(t.k)} className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${timeframe === t.k ? 'bg-white/10 text-white' : 'text-zinc-500'}`}>{t.l}</button>)}
          </div>
          <select value={region} onChange={e => setRegion(e.target.value)} className="w-full p-2.5 glass rounded-xl text-sm bg-transparent">
            <option value="all" className="bg-zinc-900">All Regions</option>
            {regions.map(r => <option key={r} value={r} className="bg-zinc-900">{r}</option>)}
          </select>
        </div>
      </header>
      <div className="max-w-xl mx-auto px-4 py-6 space-y-6">
        {loading ? <p className="text-center text-zinc-500 py-12">Loading...</p> : results.length === 0 ? <p className="text-center text-zinc-500 py-12">No sites found</p> : sections.map(s => g[s.k].length === 0 ? null : (
          <section key={s.k}>
            <h2 className={`text-base font-semibold mb-3 ${SECTION_COLOR[s.k]}`}>{s.e} {s.t} <span className="text-zinc-600 font-normal">({g[s.k].length})</span></h2>
            <div className="space-y-3">{g[s.k].map(r => <Card key={r.site.id} r={r} open={expanded === r.site.id} toggle={() => setExpanded(expanded === r.site.id ? null : r.site.id)} />)}</div>
          </section>
        ))}
      </div>
      <footer className="fixed bottom-0 inset-x-0 glass border-t border-white/5 py-2 text-center text-xs text-zinc-600">⚠️ Verify conditions on-site. For planning only.</footer>
    </main>
  );
}
