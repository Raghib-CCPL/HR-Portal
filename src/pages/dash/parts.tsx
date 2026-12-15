/* pieces the Dashboard and Reports share: the filters, small charts and the analytics cards */
import {startTransition, useEffect, useState, type ReactNode} from 'react';
import Icon from '../../components/Icon';
import {Card, ChipSelect, DownloadMenu, Seg, useSlidePill} from '../../components/ui';
import {Combo} from '../../components/charts';
import {POL, MONTHS, yr, exportCsv, type DashF, type Period} from './data';

const PERIODS: [Period, string][] = [['ytd', 'Year to date'], ['quarter', 'Quarter'], ['mtd', 'Month to date'], ['all', 'All time'], ['custom', 'Custom']];
/* the filters for the whole page; inline puts each label beside its select, as in the dashboard's top row */
export function DashFilters({f: given, set: apply, inline}: {f: DashF, set: (patch: Partial<DashF>) => void, inline?: boolean}) {
  /* the chosen value shows at once; the page's figures follow in a background render that a new click can interrupt */
  const [f, setF] = useState(given);
  useEffect(() => setF(given), [given]);
  const set = (patch: Partial<DashF>) => { setF(old => ({...old, ...patch})); startTransition(() => apply(patch)); };
  const monthOpts = MONTHS.map((m, i) => [i, yr(m)] as const);
  const pills = <div className="fchip-box dfilters__per"><span className="fchip__l" aria-hidden="true">Period</span><Seg<Period> label="Period" value={f.period} onChange={period => set({period})} options={PERIODS} /></div>;
  return <div className={`dfilters${inline ? ' dfilters--inline' : ''}`} role="group" aria-label="Filters for the whole page">
    <ChipSelect<DashF['pol']> label="Policy" value={f.pol} onChange={pol => set({pol})} options={[['', 'All policies'], ...POL.map(p => [p.id, p.name] as const)]} />
    <ChipSelect<DashF['plan']> label="Plan" value={f.plan} onChange={plan => set({plan})} options={[['', 'All plans'], ['A', 'Plan A'], ['B', 'Plan B'], ['C', 'Plan C']]} />
    {/* the dashboard shows a dropdown on a wide screen and the pills on a phone; CSS shows one of the two */}
    {inline && <div className="per-wide"><ChipSelect<Period> label="Period" value={f.period} onChange={period => set({period})} options={PERIODS} /></div>}
    {pills}
    {f.period === 'custom' && <><ChipSelect label="From" value={f.from} onChange={v => set({from: +v})} options={monthOpts} /><ChipSelect label="To" value={f.to} onChange={v => set({to: +v})} options={monthOpts} /></>}
  </div>;
}
export const ExportButton = ({f}: {f: DashF}) => <DownloadMenu items={[['CSV', 'This page\'s figures as a spreadsheet', () => exportCsv(f), 'csv']]} />;

/* small columns under a figure: the first month holds everyone already there, so it is the dark one */
export const MiniBars = ({values, label}: {values: number[], label: string}) => { const max = Math.max(1, ...values);
  return <span className="minib" role="img" aria-label={`${label}: ${values.join(', ')}`}>{values.map((v, i) => <i key={i} className={i ? undefined : 'on'} style={{height: Math.max(6, v / max * 100) + '%'}} />)}</span>; };

/* three quarters of a circle, filled up to pct */
export function GaugeArc({pct, label, sub}: {pct: number, label: string, sub: string}) {
  const r = 50, c = 2 * Math.PI * r, arc = c * .75;
  return <svg className="garc" viewBox="0 0 120 120" role="img" aria-label={label}>
    <g transform="rotate(135 60 60)" fill="none" strokeWidth="11"><circle cx="60" cy="60" r={r} stroke="var(--gauge-track)" strokeDasharray={`${arc} ${c}`} />
      <circle className="garc__v" cx="60" cy="60" r={r} stroke="var(--series-a)" strokeDasharray={`${arc * Math.min(100, pct) / 100} ${c}`} /></g>
    <text x="60" y="62" textAnchor="middle" className="garc__n">{pct}%</text><text x="60" y="80" textAnchor="middle" className="garc__s">{sub}</text></svg>;
}

/* Policy analytics: one card shape and one bar chart for every figure; the highest bar is the coloured one */
export function AnSeg<V extends string>({label, value, onChange, options}: {label: string, value: V, onChange: (v: V) => void, options: readonly (readonly [V, ReactNode])[]}) {
  const ref = useSlidePill(value);
  return <div className="an-seg" role="group" aria-label={label} ref={ref}><span className="slide-pill" aria-hidden="true" />
    {options.map(([v, l]) => <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>;
}
export type ChartView = 'line' | 'bar';
export function ViewSwitch({value, onChange}: {value: ChartView, onChange: (v: ChartView) => void}) {
  const ref = useSlidePill(value);
  return <div className="mf-view" role="group" aria-label="Chart style" ref={ref}><span className="slide-pill" aria-hidden="true" />
    {([['line', 'Lines'], ['bar', 'Bars']] as const).map(([v, l]) => <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>;
}
export function AnShell({eyebrow, title, chip, seg, note, children}: {eyebrow: ReactNode, title: ReactNode, chip?: ReactNode, seg?: ReactNode, note?: ReactNode, children?: ReactNode}) {
  return <Card className="an-card" eyebrow={eyebrow} title={title} actions={chip}>
    {seg}<div className="an-body">{children}</div>
    {note && <span className="an-note">{note}</span>}
  </Card>;
}
export function AnCard({eyebrow, title, chip, seg, labels, values, int, axis, tt, unit, what, note, soFar}: {
  eyebrow: string, title: ReactNode, chip?: ReactNode, seg?: ReactNode, labels: string[], values: number[], int?: boolean,
  axis: (v: number) => string, tt?: (i: number) => ReactNode, unit: (v: number) => string, what: string, note?: ReactNode, soFar?: string,
}) {
  const top = values.lastIndexOf(Math.max(...values));
  return <Card className="an-card" eyebrow={eyebrow} title={title} actions={chip}>
    {seg}
    <Combo key={values.join()} soFar={soFar} int={int} height={170} label={eyebrow} labels={labels} axis={axis} title={tt || (i => labels[i])}
      bars={[{color: 'var(--series-a)', values: values.map((v, i) => i === top ? v : 0)}, {color: 'var(--bar-dim)', values: values.map((v, i) => i === top ? 0 : v)}]}
      rows={i => [[i === top ? 'var(--series-a)' : 'var(--bar-dim)', what, unit(values[i])]]} />
    {note && <span className="an-note">{note}</span>}
  </Card>;
}


export const Arrow = ({href, label}: {href: string, label: string}) => <a className="arrow-btn" href={href} aria-label={label}><Icon name="arrowUpRight" /></a>;
