'use client';
import { useState, useEffect } from 'react';

type FlyState = 'perfect' | 'flyable' | 'marginal' | 'avoid';
type PGRating = 'PG2' | 'PG3' | 'PG4' | 'PG5';

interface HourlyData { timestamp: string; wind_speed_kt: number; wind_gust_kt: number; score: number; state: FlyState; }
interface SiteResult {
  site: { id: string; name: string; region: string; rating_min: string; lat: number; lon: number; ideal_deg_ui: number };
  current: { timestamp: string; wind_dir_deg: number; wind_speed_kt: number; wind_gust_kt: number };
  best: { timestamp: string; wind_dir_deg: number; wind_speed_kt: number; wind_gust_kt: number };
  score: { state: FlyState; score: number; reasons: { type: string; message: string }[]; off_axis_deg: number };
  hourly: HourlyData[];
}

const CARD: Record<FlyState, string> = { perfect: 'card-perfect', flyable: 'card-flyable', marginal: 'card-marginal', avoid: 'card-avoid' };
const RING: Record<FlyState, string> = { perfect: '#00ff88', flyable: '#00d4ff', marginal: '#ffaa00', avoid: '#ff4466' };
const BG: Record<FlyState, string> = { perfect: 'bg-[#00ff88]', flyable: 'bg-[#00d4ff]', marginal: 'bg-[#ffaa00]', avoid: 'bg-[#ff4466]' };
const SEC: Record<FlyState, { c: string; i: string; t: string }> = {
  perfect: { c: 'text-[#00ff88]', i: '◆', t: 'PERFECT' }, flyable: { c: 'text-[#00d4ff]', i: '●', t: 'FLYABLE' },
  marginal: { c: 'text-[#ffaa00]', i: '▲', t: 'MARGINAL' }, avoid: { c: 'text-[#ff4466]', i: '✕', t: 'AVOID' }
};
const comp = (d: number) => ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(d/22.5)%16];
const fmt = (t: string) => new Date(t).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true });

function Ring({ s, st }: { s: number; st: FlyState }) {
  const c = 2 * Math.PI * 28, o = c - (s / 100) * c;
  return (<div className="relative w-16 h-16"><svg className="-rotate-90 w-full h-full" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" /><circle cx="32" cy="32" r="28" fill="none" stroke={RING[st]} strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={o} /></svg><div className="absolute inset-0 flex items-center justify-center"><span className="text-xl font-bold" style={{ color: RING[st] }}>{s}</span></div></div>);
}

function Chart({ h }: { h: HourlyData[] }) {
  const mx = Math.max(...h.map(x => x.wind_gust_kt), 20);
  return (<div className="mt-3 flex items-end gap-0.5 h-16">{h.map((x, i) => (<div key={i} className="flex-1 flex flex-col items-center"><div className="w-full relative h-12"><div className="absolute bottom-0 w-full bg-white/10 rounded-t" style={{ height: `${(x.wind_gust_kt/mx)*100}%` }} /><div className={`absolute bottom-0 w-full rounded-t ${BG[x.state]}`} style={{ height: `${(x.wind_speed_kt/mx)*100}%` }} /></div><span className="text-[8px] text-white/20">{new Date(x.timestamp).getHours()}</span></div>))}</div>);
}

function Card({ r, op, tog }: { r: SiteResult; op: boolean; tog: () => void }) {
  const w = r.score.reasons.filter(x => x.type !== 'info');
  return (<div className={`glass rounded-2xl overflow-hidden ${CARD[r.score.state]}`}><button onClick={tog} className="w-full p-4 text-left hover:bg-white/[0.02]"><div className="flex items-center gap-4"><Ring s={r.score.score} st={r.score.state} /><div className="flex-1 min-w-0"><div className="flex items-center gap-2 mb-1"><span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase text-black ${BG[r.score.state]}`}>{r.score.state}</span><span className="text-[10px] text-white/30">{r.site.rating_min}+</span></div><h3 className="font-semibold text-white truncate">{r.site.name}</h3><p className="text-sm text-white/40">{r.site.region}</p></div><div className="text-right"><div className="text-xl font-bold font-mono">{r.current.wind_speed_kt.toFixed(0)}<span className="text-sm text-white/40">kt</span></div><div className="text-xs text-white/40">{comp(r.current.wind_dir_deg)} G{r.current.wind_gust_kt.toFixed(0)}</div></div></div>{w.length > 0 && <div className="mt-2 text-xs text-[#ffaa00]">{w.map(x => x.message).join(' · ')}</div>}</button>{op && <div className="px-4 pb-4 border-t border-white/5"><div className="grid grid-cols-4 gap-2 mt-3">{[['Now', fmt(r.current.timestamp), ''], ['Best', fmt(r.best.timestamp), 'text-[#00ff88]'], ['Off', r.score.off_axis_deg + '°', ''], ['Ideal', comp(r.site.ideal_deg_ui), '']].map(([l, v, c]) => <div key={l} className="glass rounded-lg p-2 text-center"><p className="text-[8px] uppercase text-white/30">{l}</p><p className={`font-mono font-bold ${c}`}>{v}</p></div>)}</div>{r.hourly.length > 1 && <Chart h={r.hourly} />}<div className="grid grid-cols-2 gap-2 mt-3"><a href={`https://maps.google.com/maps?daddr=${r.site.lat},${r.site.lon}`} target="_blank" className="btn-glass rounded-lg py-2 text-center text-sm">📍 Directions</a><a href={`https://windy.com/${r.site.lat}/${r.site.lon}`} target="_blank" className="btn-glass rounded-lg py-2 text-center text-sm">🌊 Windy</a></div></div>}</div>);
}

export default function Home() {
  const [rat, setRat] = useState<PGRating>('PG3');
  const [tf, setTf] = useState('now');
  const [reg, setReg] = useState('all');
  const [res, setRes] = useState<SiteResult[]>([]);
  const [regs, setRegs] = useState<string[]>([]);
  const [load, setLoad] = useState(true);
  const [exp, setExp] = useState<string | null>(null);

  useEffect(() => { setLoad(true); fetch(`/api/sites?rating=${rat}&timeframe=${tf}&region=${reg}`).then(r => r.json()).then(d => { setRes(d.results || []); setRegs(d.regions || []); setLoad(false); }).catch(() => setLoad(false)); }, [rat, tf, reg]);

  const g: Record<FlyState, SiteResult[]> = { perfect: res.filter(r => r.score.state === 'perfect'), flyable: res.filter(r => r.score.state === 'flyable'), marginal: res.filter(r => r.score.state === 'marginal'), avoid: res.filter(r => r.score.state === 'avoid') };

  return (<main className="min-h-screen pb-20"><header className="sticky top-0 z-50 glass border-b border-white/5"><div className="max-w-2xl mx-auto px-4 py-4"><div className="flex justify-between mb-4"><div><h1 className="text-2xl font-bold gradient-text">SoarCaster</h1><p className="text-xs text-white/30">NSW Paragliding</p></div><div className="text-[10px] text-white/20 text-right">ECMWF</div></div><div className="grid grid-cols-4 gap-2 mb-3">{(['PG2','PG3','PG4','PG5'] as PGRating[]).map(r => <button key={r} onClick={() => setRat(r)} className={`btn-glass rounded-lg py-2 text-sm font-semibold ${rat === r ? 'active' : 'text-white/40'}`}>{r}</button>)}</div><div className="grid grid-cols-3 gap-2 mb-3">{[['now','Now'],['today','Today'],['tomorrow','Tomorrow']].map(([k,l]) => <button key={k} onClick={() => setTf(k)} className={`btn-glass rounded-lg py-2 text-sm ${tf === k ? 'active' : 'text-white/40'}`}>{l}</button>)}</div><select value={reg} onChange={e => setReg(e.target.value)} className="w-full p-2.5 glass rounded-lg text-sm bg-transparent"><option value="all" className="bg-[#0a0a12]">All Regions</option>{regs.map(r => <option key={r} value={r} className="bg-[#0a0a12]">{r}</option>)}</select></div></header><div className="max-w-2xl mx-auto px-4 py-6 space-y-6">{load ? <p className="text-center text-white/30 py-12">Loading...</p> : res.length === 0 ? <p className="text-center text-white/30 py-12">No sites</p> : (['perfect','flyable','marginal','avoid'] as FlyState[]).map(st => g[st].length === 0 ? null : <section key={st}><div className="flex items-center gap-2 mb-3"><span className={SEC[st].c}>{SEC[st].i}</span><h2 className={`text-sm font-bold uppercase ${SEC[st].c}`}>{SEC[st].t}</h2><span className="text-xs text-white/20">({g[st].length})</span></div><div className="space-y-3">{g[st].map(r => <Card key={r.site.id} r={r} op={exp === r.site.id} tog={() => setExp(exp === r.site.id ? null : r.site.id)} />)}</div></section>)}</div><footer className="fixed bottom-0 inset-x-0 glass border-t border-white/5 py-2 text-center text-[10px] text-white/30">⚠️ Always verify on-site</footer></main>);
}
