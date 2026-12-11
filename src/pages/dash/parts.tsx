/* pieces Home and Reports share: the filter bar, the rings and the analytics cards */
import type {ReactNode} from 'react';
import Icon from '../../components/Icon';
import {Card, ChipSelect, DownloadMenu, useSlidePill} from '../../components/ui';
import {Combo} from '../../components/charts';
import * as S from '../../data/seed';
import {POL, MONTHS, yr, exportCsv, type DashF} from './data';

/* a ring that shows what share of a figure something is; the words beside it say what the share means */
export function Ring({value, total, text, tone}: {value: number, total: number, text: ReactNode, tone: string}) {
  const r = 34, c = 2 * Math.PI * r, p = total ? Math.min(1, value / total) : 0;
  return <svg className={`ring8 ring8--${tone}`} viewBox="0 0 84 84" aria-hidden="true">
    <circle className="ring8__track" cx="42" cy="42" r={r} />
    <circle className="ring8__val" cx="42" cy="42" r={r} strokeDasharray={`${(c * p).toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 42 42)" />
    <text x="42" y="47" textAnchor="middle">{text}</text>
  </svg>;
}

/* a filter that looks like a small chip: its name, then the chosen value */
export const FilterChip = ChipSelect;


/* the filters for the whole page, with the CSV download on the right */
export function DashFilters({f, set}: {f: DashF, set: (patch: Partial<DashF>) => void}) {
  const monthOpts = MONTHS.map((m, i) => [i, yr(m)] as const);
  return <>
    <div className="r8-bar" role="group" aria-label="Filters for the whole page">
      <FilterChip<DashF['period']> label="Period" value={f.period} onChange={period => set({period})} options={S.DPERIODS} />
      <FilterChip<DashF['pol']> label="Policy" value={f.pol} onChange={pol => set({pol})} options={[['', 'All policies'], ...POL.map(p => [p.id, p.name] as const)]} />
      <FilterChip<DashF['plan']> label="Plan" value={f.plan} onChange={plan => set({plan})} options={[['', 'All plans'], ['A', 'Plan A'], ['B', 'Plan B'], ['C', 'Plan C']]} />
      {f.period === 'custom' && <><FilterChip label="From" value={f.from} onChange={v => set({from: +v})} options={monthOpts} /><FilterChip label="To" value={f.to} onChange={v => set({to: +v})} options={monthOpts} /></>}
      <span className="cc-spacer" />
      <DownloadMenu items={[['CSV', 'This page\'s figures as a spreadsheet', () => exportCsv(f), 'csv']]} />
    </div>

  </>;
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
      bars={[{color: 'var(--series-b)', values: values.map((v, i) => i === top ? v : 0)}, {color: 'var(--bar-dim)', values: values.map((v, i) => i === top ? 0 : v)}]}
      rows={i => [[i === top ? 'var(--series-b)' : 'var(--bar-dim)', what, unit(values[i])]]} />
    {note && <span className="an-note">{note}</span>}
  </Card>;
}


export const Arrow = ({href, label}: {href: string, label: string}) => <a className="arrow-btn" href={href} aria-label={label}><Icon name="arrowUpRight" /></a>;
