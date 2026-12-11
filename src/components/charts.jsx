/* Small SVG charts, drawn at the card's real pixel width. Every point has a keyboard stop and a tooltip. */
import {useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import {fmt, niceStep} from '../data/seed.js';

let setTip = () => {};
const show = (e, tip) => {
  const r = e.clientX == null ? e.currentTarget.getBoundingClientRect() : null;
  setTip({...tip, x: r ? r.left + r.width / 2 : e.clientX, y: r ? r.top + Math.min(40, r.height / 2) : e.clientY});
};
export const hideTip = () => setTip(null);
export function TipHost() {
  const [tip, set] = useState(null), ref = useRef(null);
  useEffect(() => { setTip = set; }, []);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    el.style.left = Math.max(8, Math.min(tip.x + 14, document.documentElement.clientWidth - el.offsetWidth - 8)) + 'px';
    el.style.top = Math.max(8, tip.y - el.offsetHeight - 10) + 'px';
  });
  if (!tip) return null;
  return <div ref={ref} className="tip tip--card"><b className="tip__t">{tip.title}</b>
    {tip.rows.map(([c, l, v], i) => <span className="tip__r" key={i}>{c && <i className="cc-key" style={{background: c}} />}<span>{l}</span><b>{v}</b></span>)}</div>;
}
const hit = (title, rows, onIn, onOut) => ({
  className: 'hit', tabIndex: 0, role: 'img', 'aria-label': `${title}: ${rows.map(r => r[1] + ' ' + r[2]).join(', ')}`,
  onMouseMove: e => { onIn?.(); show(e, {title, rows}); }, onFocus: e => { onIn?.(); show(e, {title, rows}); },
  onMouseLeave: () => { onOut?.(); hideTip(); }, onBlur: () => { onOut?.(); hideTip(); },
});

function useSize() {
  const ref = useRef(null), [size, set] = useState([0, 0]);
  useLayoutEffect(() => {
    const el = ref.current, read = () => set(([w, h]) => el.clientWidth === w && el.clientHeight === h ? [w, h] : [el.clientWidth, el.clientHeight]);
    read(); const o = new ResizeObserver(read); o.observe(el); return () => o.disconnect();
  }, []);
  return [ref, ...size];
}

/* smooth curve that never overshoots its points (monotone cubic), so a line never dips below zero */
function monoPath(P) {
  const n = P.length; if (n < 2) return n ? `M${P[0][0]} ${P[0][1]}` : '';
  const dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = P[i + 1][0] - P[i][0]; m[i] = (P[i + 1][1] - P[i][1]) / dx[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!m[i]) { t[i] = t[i + 1] = 0; continue; } const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b; if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; } }
  let d = `M${P[0][0]} ${P[0][1]}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${P[i][0] + h} ${P[i][1] + h * t[i]} ${P[i + 1][0] - h} ${P[i + 1][1] - h * t[i + 1]} ${P[i + 1][0]} ${P[i + 1][1]}`; }
  return d;
}
const roundTop = (x, y, w, h) => { const r = Math.min(4, h, w / 2); return `M${x} ${y + h}V${y + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y + h}z`; };
const Fade = ({id, color, from, to}) => <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={from} /><stop offset="1" stopColor={color} stopOpacity={to} /></linearGradient>;

/* bars (stacked, or side by side with group) and smooth lines on one set of axes */
/* soFar: the last label is a period still running ("so far", "to date"); its bar is faded, its line dashed, and it is labelled */
export function Combo({labels, bars = [], lines = [], axis, title, rows, int, fill, group, height = 220, label, soFar}) {
  const [ref, w, h] = useSize(), [on, setOn] = useState(null), uid = useId().replace(/:/g, '');
  const W = w || 600, B = fill ? Math.max(200, h - 26) : height, n = labels.length, top = 10, padL = 44, bw = (W - padL) / n;
  const total = i => group ? Math.max(0, ...bars.map(b => b.values[i])) : bars.reduce((s, b) => s + b.values[i], 0);
  const raw = Math.max(int ? 4 : 1, ...labels.map((_, i) => total(i)), ...lines.flatMap(l => l.values));
  let step = niceStep(raw / 4); if (int) step = Math.max(1, Math.ceil(step));
  const max = step * 4, Y = v => top + (B - top) * (1 - v / max), X = i => padL + (i + .5) * bw;
  const every = (W < 420 && n > 6) || bw < 34 ? 2 : 1, gw = Math.min(bw * .56, 34), part = i => soFar && i === n - 1, extra = soFar ? 13 : 0;
  const tt = i => title(i) + (part(i) ? ', ' + soFar : '');
  return (
    <div ref={ref} className={`chart${fill ? ' db-fill' : ''}`}><svg viewBox={`0 0 ${W} ${B + 26 + extra}`} role="group" aria-label={label}>
      <defs>{bars.map((b, j) => <Fade key={j} id={`${uid}b${j}`} color={b.color} from={1} to={.4} />)}{lines.map((l, j) => <Fade key={j} id={`${uid}l${j}`} color={l.color} from={.3} to={0} />)}</defs>
      {[0, 1, 2, 3, 4].map(k => <g key={k}><line x1={padL} x2={W} y1={Y(step * k)} y2={Y(step * k)} stroke="var(--line)" strokeDasharray={k ? '2 4' : undefined} />
        <text x={padL - 8} y={Y(step * k) + 4} textAnchor="end" fontSize="11" fill="var(--mute)">{axis(step * k)}</text></g>)}
      {labels.map((l, i) => { let base = 0; return <g key={l} style={{'--i': i}} className={part(i) ? 'is-sofar' : undefined}>
        {bars.map((b, j) => {
          const v = b.values[i]; if (v <= 0) return null;
          if (group) { const gwid = Math.min(bw * .72 / bars.length, 22), x0 = X(i) - (bars.length * gwid + (bars.length - 1) * 3) / 2; return <path key={j} className="col" d={roundTop(x0 + j * (gwid + 3), Y(v), gwid, B - Y(v))} fill={`url(#${uid}b${j})`} />; }
          const y0 = Y(base), y1 = Y(base + v); base += v;
          return bars.slice(j + 1).some(x => x.values[i] > 0) ? <rect key={j} className="col" x={X(i) - gw / 2} y={y1} width={gw} height={y0 - y1} fill={`url(#${uid}b${j})`} />
            : <path key={j} className="col" d={roundTop(X(i) - gw / 2, y1, gw, y0 - y1)} fill={`url(#${uid}b${j})`} />;
        })}
        {(i % every === 0 || part(i)) && <text x={X(i)} y={B + 18} textAnchor="middle" fontSize="11" fill="var(--mute)">{l}</text>}
        {part(i) && <text className="sofar-l" x={X(i)} y={B + 31} textAnchor="middle" fontSize="10" fill="var(--mute)">{soFar}</text>}
      </g>; })}
      {lines.map((l, j) => { const P = l.values.map((v, i) => [X(i), Y(v)]), cut = soFar && n > 2, d = monoPath(cut ? P.slice(0, -1) : P), tail = cut ? `M${P[n - 2][0]} ${P[n - 2][1]}L${P[n - 1][0]} ${P[n - 1][1]}` : ''; return <g key={j}>
        <path className="ar" d={`${d}${cut ? `L${P[n - 1][0]} ${P[n - 1][1]}` : ''}L${X(n - 1)} ${B}L${X(0)} ${B}Z`} fill={`url(#${uid}l${j})`} />
        <path className="ln" pathLength="1" d={d} fill="none" stroke={l.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {cut && <path className="sofar-ln" d={tail} fill="none" stroke={l.color} strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" />}
        <path className="flow" pathLength="1" d={d} stroke={l.color} />
        {P.map((p, i) => <circle key={i} className="pt" cx={p[0]} cy={p[1]} r={on === i ? 5.5 : i === n - 1 ? 4 : 0} fill={part(i) ? 'var(--surface)' : l.color} stroke={part(i) ? l.color : 'var(--surface)'} strokeWidth="2" />)}
      </g>; })}
      {on != null && lines.length > 0 && <line x1={X(on)} x2={X(on)} y1={top} y2={B} stroke="var(--mute)" />}
      {labels.map((l, i) => <rect key={l} x={padL + i * bw} y="0" width={bw} height={B + 26 + extra} fill="transparent" {...hit(tt(i), rows(i), () => setOn(i), () => setOn(null))} />)}
    </svg></div>
  );
}

/* small line for a summary card: items [{v, label, title, rows}], the last point ringed */
export function Spark({items, color = 'var(--series-b)', bare, soFar}) {
  const [ref, w] = useSize(), [on, setOn] = useState(null), uid = useId().replace(/:/g, '');
  const W = w || 260, H = 52, n = items.length, bw = W / n, lo = Math.min(...items.map(x => x.v)), hi = Math.max(lo + 1, ...items.map(x => x.v));
  const X = i => (i + .5) * bw, Y = v => 6 + (H - 10) * (1 - (v - lo) / (hi - lo)), P = items.map((x, i) => [X(i), Y(x.v)]), cut = soFar && n > 2, d = monoPath(cut ? P.slice(0, -1) : P);
  const tail = cut ? `M${P[n - 2][0]} ${P[n - 2][1]}L${P[n - 1][0]} ${P[n - 1][1]}` : '', part = i => soFar && i === n - 1;
  return (
    <div ref={ref} className="chart db-spark"><svg viewBox={`0 0 ${W} ${H + (bare ? 4 : 16)}`} role="group">
      <defs><Fade id={uid} color={color} from={.3} to={0} /></defs>
      <path className="ar" d={`${d}${cut ? `L${P[n - 1][0]} ${P[n - 1][1]}` : ''}L${X(n - 1)} ${H}L${X(0)} ${H}Z`} fill={`url(#${uid})`} />
      <path className="ln" pathLength="1" d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      {cut && <path className="sofar-ln" d={tail} fill="none" stroke={color} strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" />}
      <path className="flow" pathLength="1" d={d} stroke={color} />
      {items.map((x, i) => <g key={x.label}>
        <circle className="pt" cx={P[i][0]} cy={P[i][1]} r={on === i ? 4.5 : i === n - 1 ? 3.5 : 0} fill={part(i) ? 'var(--surface)' : color} stroke={part(i) ? color : 'var(--surface)'} strokeWidth="2" />
        {!bare && (W >= 240 || n <= 6 || i % 2 === 0) && <text x={X(i)} y={H + 13} textAnchor="middle" fontSize="10" fill="var(--mute)">{x.label}</text>}
        <rect x={i * bw} y="0" width={bw} height={H + 16} fill="transparent" {...hit(x.title + (part(i) ? ', ' + soFar : ''), x.rows, () => setOn(i), () => setOn(null))} />
      </g>)}
    </svg></div>
  );
}

/* ring with a linked legend: items [{label, color, v, href}] */
export function Donut({items, center, sub}) {
  const tot = items.reduce((s, x) => s + x.v, 0), R = 52, C = 2 * Math.PI * R, pc = v => tot ? Math.round(v / tot * 100) : 0;
  const gap = items.filter(x => x.v).length > 1 ? 2 : 0;
  if (!tot) return <p className="cc-empty">Nothing matches these filters.</p>;
  let off = 0;
  return (
    <div className="db-donut">
      <svg viewBox="0 0 140 140" role="group" aria-label={`${center} ${sub}`}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="var(--track)" strokeWidth="18" />
        {items.map((x, i) => { if (!x.v) return null; const len = x.v / tot * C, at = off; off += len;
          return <circle key={x.label} cx="70" cy="70" r={R} fill="none" stroke={x.color} strokeWidth="18" strokeDasharray={`${Math.max(.5, len - gap)} ${C}`} strokeDashoffset={-at} transform="rotate(-90 70 70)" style={{'--i': i}}
            {...hit(x.label, [[x.color, 'Claims', fmt(x.v)], ['', 'Share', pc(x.v) + '%']])} className="hit arc" />; })}
        <text x="70" y="72" textAnchor="middle" fontSize="24" fontWeight="600" fill="var(--ink)">{center}</text>
        <text x="70" y="90" textAnchor="middle" fontSize="10" fill="var(--mute)">{sub.toUpperCase()}</text>
      </svg>
      <div className="db-donut__leg">{items.map(x => <a key={x.label} href={x.href}><i className="cc-key" style={{background: x.color}} /><span>{x.label}</span><b>{fmt(x.v)}</b><em>{pc(x.v)}%</em></a>)}</div>
    </div>
  );
}

/* ranked progress rows: items [name, value, colour, extra] */
export function HBars({items, format, onPick}) {
  const list = items.filter(i => i[1] > 0);
  if (!list.length) return <p className="cc-empty">Nothing matches these filters.</p>;
  const max = Math.max(...list.map(i => i[1]), 1);
  return <div className="cc-rows">{list.map(([n, v, c, extra], i) => {
    const text = format(v) + (extra ? ' · ' + extra : ''), Tag = onPick ? 'button' : 'div';
    return <Tag key={n} className="r" style={{'--i': i}} type={onPick ? 'button' : undefined} onClick={onPick && (() => onPick(items.findIndex(x => x[0] === n)))}>
      <span className="r__top"><span className="n">{n}</span><span className="v">{text}</span></span>
      <span className="cc-bar"><span style={{width: v / max * 100 + '%', '--c': c || undefined}} /></span>
    </Tag>;
  })}</div>;
}
/* a half-circle of ticks, filled up to pct (0 to 100) */
export function TickGauge({pct, color, label}) {
  const n = 42, r = 140, cx = 150, cy = 150;
  return <svg key={pct} className="tickg" viewBox="0 0 300 158" role="img" aria-label={label}>{Array.from({length: n}, (_, i) => {
    const a = Math.PI + (i + .5) / n * Math.PI, c = Math.cos(a), s = Math.sin(a), on = (i + .5) / n <= pct / 100;
    return <line key={i} className={on ? 'tickg__on' : undefined} style={on ? {animationDelay: `${i * 16}ms`} : undefined}
      x1={cx + c * (r - 28)} y1={cy + s * (r - 28)} x2={cx + c * r} y2={cy + s * r} stroke={on ? color : 'var(--track)'} strokeWidth="6" strokeLinecap="round" />;
  })}</svg>;
}
export const Legend = ({items}) => <div className="cc-legend">{items.map(([l, c]) => <span key={l}><i className="cc-key" style={{background: c}} />{l}</span>)}</div>;
