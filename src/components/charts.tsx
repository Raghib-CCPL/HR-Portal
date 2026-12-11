/* Charts. Line and bar charts are Recharts, sized to the card's real width; the ranked rows and the tick gauge are plain HTML and SVG.
   Every chart has a keyboard stop per point (Recharts' accessibility layer) and a tooltip card. */
import {useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import {Area, Bar, CartesianGrid, ComposedChart, Line, Tooltip, XAxis, YAxis} from 'recharts';
import {niceStep} from '../data/seed';

/* one tooltip row: [colour, label, value] */
export type TipRow = [string, ReactNode, ReactNode];
/* charts used to share one floating tooltip; Recharts draws its own now, so this only remains for callers that clear it on navigation */
export const hideTip = () => {};
export const TipHost = () => null;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null), [w, set] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current!, read = () => set(el.clientWidth);
    read(); const o = new ResizeObserver(read); o.observe(el); return () => o.disconnect();
  }, []);
  return [ref, w] as const;
}
const Fade = ({id, color, from, to}: {id: string, color: string, from: number, to: number}) =>
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={from} /><stop offset="1" stopColor={color} stopOpacity={to} /></linearGradient>;
const roundTop = (x: number, y: number, w: number, h: number) => { const r = Math.min(4, h, w / 2); return `M${x} ${y + h}V${y + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y + h}z`; };
const TipCard = ({title, rows}: {title: ReactNode, rows: TipRow[]}) =>
  <div className="tip tip--card tip--chart"><b className="tip__t">{title}</b>
    {rows.map(([c, l, v], i) => <span className="tip__r" key={i}>{c && <i className="cc-key" style={{background: c}} />}<span>{l}</span><b>{v}</b></span>)}</div>;
const tipFor = (title: (i: number) => ReactNode, rows: (i: number) => TipRow[]) =>
  ({active, label}: {active?: boolean, label?: string | number}) => {
    if (!active || label == null) return null;
    const i = Number(String(label).split('|')[0]);
    return <TipCard title={title(i)} rows={rows(i)} />;
  };

type Series = {color: string, values: number[], label?: string};
/* bars (stacked, or side by side with group) and smooth lines on one set of axes */
/* soFar: the last label is a period still running ("so far", "to date"); its bar is faded, its line dashed, and it is labelled */
export function Combo({labels, bars = [], lines = [], axis, title, rows, int, fill, group, height = 220, label, soFar}: {
  labels: string[], bars?: Series[], lines?: Series[], axis: (v: number) => string, title: (i: number) => ReactNode, rows: (i: number) => TipRow[],
  int?: boolean, fill?: boolean, group?: boolean, height?: number, label?: string, soFar?: string,
}) {
  const [ref, w] = useWidth(), uid = useId().replace(/:/g, '');
  const W = w || 600, B = fill ? Math.max(200, height) : height, n = labels.length, padL = 44, bw = (W - padL) / n;
  const total = (i: number) => group ? Math.max(0, ...bars.map(b => b.values[i])) : bars.reduce((s, b) => s + b.values[i], 0);
  const raw = Math.max(int ? 4 : 1, ...labels.map((_, i) => total(i)), ...lines.flatMap(l => l.values));
  let step = niceStep(raw / 4); if (int) step = Math.max(1, Math.ceil(step));
  const max = step * 4, every = (W < 420 && n > 6) || bw < 34 ? 2 : 1, extra = soFar ? 13 : 0, part = (i: number) => !!soFar && i === n - 1;
  const cut = !!soFar && n > 2;
  const gw = group ? Math.min(bw * .72 / Math.max(1, bars.length), 22) : Math.min(bw * .56, 34);
  /* one row per label; lines are split so the running period's segment can be dashed */
  const data = labels.map((l, i) => {
    const row: Record<string, number | string | null> = {k: i + '|' + l};
    bars.forEach((b, j) => { row['b' + j] = b.values[i] > 0 ? b.values[i] : null; });
    lines.forEach((ln, j) => { row['a' + j] = ln.values[i]; row['l' + j] = cut && i === n - 1 ? null : ln.values[i]; row['t' + j] = cut && i >= n - 2 ? ln.values[i] : null; });
    return row;
  });
  const Tick = ({x, y, payload}: {x?: number | string, y?: number | string, payload?: {value: string}}) => {
    const [si, l] = String(payload?.value).split('|'), i = Number(si);
    if (i % every !== 0 && !part(i)) return null;
    return <g className={part(i) ? 'is-sofar' : undefined}><text x={x} y={Number(y) + 12} textAnchor="middle" fontSize="11" fill="var(--mute)">{l}</text>
      {part(i) && <text className="sofar-l" x={x} y={Number(y) + 25} textAnchor="middle" fontSize="10" fill="var(--mute)">{soFar}</text>}</g>;
  };
  const barShape = (j: number) => (p: unknown) => {
    const {x, y, width, height: h, index} = p as {x: number, y: number, width: number, height: number, index: number};
    if (!h || h <= 0) return <g />;
    const top = group || !bars.slice(j + 1).some(b => b.values[index] > 0), cls = 'col' + (part(index) ? ' col--sofar' : '');
    return top ? <path className={cls} d={roundTop(x, y, width, h)} fill={`url(#${uid}b${j})`} style={{'--i': index} as CSSProperties} />
      : <rect className={cls} x={x} y={y} width={width} height={h} fill={`url(#${uid}b${j})`} style={{'--i': index} as CSSProperties} />;
  };
  return (
    <div ref={ref} className={`chart chart--rc${fill ? ' db-fill' : ''}`} role="group" aria-label={label} style={{minHeight: B + 26 + extra}}>
      {w > 0 && <ComposedChart width={W} height={B + 26 + extra} data={data} margin={{top: 10, right: 0, bottom: 0, left: 0}} barGap={3} barSize={gw} accessibilityLayer>
        <defs>{bars.map((b, j) => <Fade key={j} id={`${uid}b${j}`} color={b.color} from={1} to={.4} />)}{lines.map((l, j) => <Fade key={j} id={`${uid}l${j}`} color={l.color} from={.3} to={0} />)}</defs>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="2 4" />
        <XAxis dataKey="k" axisLine={{stroke: 'var(--line)'}} tickLine={false} height={26 + extra} interval={0} tick={Tick} padding={bars.length ? undefined : {left: bw / 2, right: bw / 2}} />
        <YAxis width={padL} domain={[0, max]} ticks={[0, 1, 2, 3, 4].map(k => step * k)} tickFormatter={v => axis(Number(v))} axisLine={false} tickLine={false} tick={{fontSize: 11, fill: 'var(--mute)'}} />
        <Tooltip content={tipFor(title, rows)} cursor={lines.length ? {stroke: 'var(--mute)'} : {fill: 'var(--track)', opacity: .5}} isAnimationActive={false} />
        {bars.map((b, j) => <Bar key={'b' + j} dataKey={'b' + j} stackId={group ? undefined : 's'} fill={b.color} shape={barShape(j)} isAnimationActive={false} name={b.label} />)}
        {lines.map((_l, j) => <Area key={'a' + j} dataKey={'a' + j} type="monotone" stroke="none" fill={`url(#${uid}l${j})`} isAnimationActive={false} dot={false} activeDot={false} className="ar" />)}
        {lines.map((l, j) => <Line key={'l' + j} dataKey={'l' + j} type="monotone" stroke={l.color} strokeWidth={2} strokeLinecap="round" className="ln" connectNulls={false} isAnimationActive={false} name={l.label}
          dot={(p: {cx?: number, cy?: number, index?: number}) => <circle key={p.index} className="pt" cx={p.cx} cy={p.cy} r={!cut && p.index === n - 1 ? 4 : 0} fill={l.color} stroke="var(--surface)" strokeWidth={2} />}
          activeDot={{r: 5.5, fill: l.color, stroke: 'var(--surface)', strokeWidth: 2}} />)}
        {cut && lines.map((l, j) => <Line key={'t' + j} dataKey={'t' + j} type="linear" stroke={l.color} strokeWidth={2} strokeDasharray="4 4" strokeLinecap="round" className="sofar-ln" isAnimationActive={false} legendType="none"
          dot={(p: {cx?: number, cy?: number, index?: number}) => <circle key={p.index} className="pt" cx={p.cx} cy={p.cy} r={p.index === n - 1 ? 4 : 0} fill="var(--surface)" stroke={l.color} strokeWidth={2} />}
          activeDot={{r: 5.5, fill: 'var(--surface)', stroke: l.color, strokeWidth: 2}} tooltipType="none" />)}
      </ComposedChart>}
    </div>
  );
}

/* small line for a summary card: items [{v, label, title, rows}], the last point ringed */
export type SparkItem = {v: number, label: string, title: ReactNode, rows: TipRow[]};
export function Spark({items, color = 'var(--series-b)', bare, soFar}: {items: SparkItem[], color?: string, bare?: boolean, soFar?: string}) {
  const [ref, w] = useWidth(), uid = useId().replace(/:/g, '');
  const W = w || 260, H = 52, n = items.length, cut = !!soFar && n > 2, bw = W / n;
  const data = items.map((x, i) => ({k: i + '|' + x.label, v: x.v, l: cut && i === n - 1 ? null : x.v, t: cut && i >= n - 2 ? x.v : null}));
  const lo = Math.min(...items.map(x => x.v)), hi = Math.max(lo + 1, ...items.map(x => x.v)), pad = (hi - lo) * 6 / (H - 10);
  const Tick = ({x, y, payload}: {x?: number | string, y?: number | string, payload?: {value: string}}) => {
    const [si, l] = String(payload?.value).split('|'), i = Number(si);
    return bare || !(W >= 240 || n <= 6 || i % 2 === 0) ? <g /> : <text x={x} y={Number(y) + 9} textAnchor="middle" fontSize="10" fill="var(--mute)">{l}</text>;
  };
  return (
    <div ref={ref} className="chart chart--rc db-spark" style={{minHeight: H + (bare ? 4 : 16)}}>
      {w > 0 && <ComposedChart width={W} height={H + (bare ? 4 : 16)} data={data} margin={{top: 0, right: bw / 2, bottom: 0, left: bw / 2}} accessibilityLayer>
        <defs><Fade id={uid} color={color} from={.3} to={0} /></defs>
        <XAxis dataKey="k" hide={bare} axisLine={false} tickLine={false} height={bare ? 4 : 16} interval={0} tick={Tick} padding={{left: 0, right: 0}} />
        <YAxis hide domain={[lo - pad * .4, hi + pad]} />
        <Tooltip content={tipFor(i => items[i].title + (cut && i === n - 1 ? ', ' + soFar : ''), i => items[i].rows)} cursor={false} isAnimationActive={false} />
        <Area dataKey="v" type="monotone" stroke="none" fill={`url(#${uid})`} isAnimationActive={false} dot={false} activeDot={false} className="ar" tooltipType="none" />
        <Line dataKey="l" type="monotone" stroke={color} strokeWidth={2} strokeLinecap="round" className="ln" isAnimationActive={false} connectNulls={false}
          dot={(p: {cx?: number, cy?: number, index?: number}) => <circle key={p.index} className="pt" cx={p.cx} cy={p.cy} r={!cut && p.index === n - 1 ? 3.5 : 0} fill={color} stroke="var(--surface)" strokeWidth={2} />}
          activeDot={{r: 4.5, fill: color, stroke: 'var(--surface)', strokeWidth: 2}} />
        {cut && <Line dataKey="t" type="linear" stroke={color} strokeWidth={2} strokeDasharray="3 3" strokeLinecap="round" className="sofar-ln" isAnimationActive={false} tooltipType="none"
          dot={(p: {cx?: number, cy?: number, index?: number}) => <circle key={p.index} className="pt" cx={p.cx} cy={p.cy} r={p.index === n - 1 ? 3.5 : 0} fill="var(--surface)" stroke={color} strokeWidth={2} />}
          activeDot={{r: 4.5, fill: 'var(--surface)', stroke: color, strokeWidth: 2}} />}
      </ComposedChart>}
    </div>
  );
}

/* ranked progress rows: items [name, value, colour, extra] */
export type HBar = [string, number, string?, string?];
export function HBars({items, format, onPick}: {items: HBar[], format: (v: number) => string, onPick?: (i: number) => void}) {
  const list = items.filter(i => i[1] > 0);
  if (!list.length) return <p className="cc-empty">Nothing matches these filters.</p>;
  const max = Math.max(...list.map(i => i[1]), 1);
  return <div className="cc-rows">{list.map(([n, v, c, extra], i) => {
    const text = format(v) + (extra ? ' · ' + extra : ''), Tag = onPick ? 'button' : 'div';
    return <Tag key={n} className="r" style={{'--i': i} as CSSProperties} type={onPick ? 'button' : undefined} onClick={onPick && (() => onPick(items.findIndex(x => x[0] === n)))}>
      <span className="r__top"><span className="n">{n}</span><span className="v">{text}</span></span>
      <span className="cc-bar"><span style={{width: v / max * 100 + '%', '--c': c || undefined} as CSSProperties} /></span>
    </Tag>;
  })}</div>;
}
/* a half-circle of ticks, filled up to pct (0 to 100) */
export function TickGauge({pct, color, label}: {pct: number, color: string, label: string}) {
  const n = 42, r = 140, cx = 150, cy = 150;
  return <svg key={pct} className="tickg" viewBox="0 0 300 158" role="img" aria-label={label}>{Array.from({length: n}, (_, i) => {
    const a = Math.PI + (i + .5) / n * Math.PI, c = Math.cos(a), s = Math.sin(a), on = (i + .5) / n <= pct / 100;
    return <line key={i} className={on ? 'tickg__on' : undefined} style={on ? {animationDelay: `${i * 16}ms`} : undefined}
      x1={cx + c * (r - 28)} y1={cy + s * (r - 28)} x2={cx + c * r} y2={cy + s * r} stroke={on ? color : 'var(--track)'} strokeWidth="6" strokeLinecap="round" />;
  })}</svg>;
}
export const Legend = ({items}: {items: [string, string][]}) => <div className="cc-legend">{items.map(([l, c]) => <span key={l}><i className="cc-key" style={{background: c}} />{l}</span>)}</div>;
