import {useState} from 'react';
import {PageHeader, FileIcon} from '../components/ui';
import Icon from '../components/Icon';
import {useFilters} from '../lib/store';
import type {PageProps} from '../router';

/* [file, name, what it is for, size in KB, who uses it] */
type DlFile = [file: string, name: string, note: string, kb: number, who: string];
type Folder = 'panel' | 'claim' | 'cover';
const GROUPS: [Folder, string, string, DlFile[]][] = [
  ['panel', 'Panel lists', 'Where employees can be treated without paying upfront', [
    ['hospital-panel-list', 'Hospital panel list', 'Hospitals that admit employees on a pre-auth', 247, 'For employees'],
    ['lab-panel-list', 'Lab panel list', 'Labs that accept the CrescentCare health card', 773, 'For employees'],
    ['pharmacy-panel-list', 'Pharmacy panel list', 'Pharmacies that accept the CrescentCare health card', 146, 'For employees']]],
  ['claim', 'Claim forms', 'For employees to fill in when they claim', [
    ['opd-claim-form', 'OPD claim form', 'Doctor visits, medicines and lab tests, claimed back', 447, 'For employees'],
    ['ipd-claim-form', 'IPD claim form', 'Hospital stays the employee paid for, claimed back', 433, 'For employees'],
    ['claim-intimation-form', 'Claim intimation form', 'To tell us about a planned or emergency admission', 48, 'For employees']]],
  ['cover', 'Changes to cover', 'For HR to send us when a family or grade changes', [
    ['add-dependent-form', 'Add dependent form', 'Add a spouse, child or parent', 28, 'For HR'],
    ['delete-dependent-form', 'Delete dependent form', 'Remove a dependent from the policy', 40, 'For HR'],
    ['change-of-plan-form', 'Change of plan form', 'Move an employee to another plan after a grade change', 15, 'For HR']]],
];
const ICON: Record<Folder, string> = {panel: 'shield', claim: 'claim', cover: 'swap'};
const SUM: Record<Folder, string> = {panel: 'Hospital, lab and pharmacy lists', claim: 'OPD, IPD and claim intimation', cover: 'Add or delete a dependent, change a plan'};
const WHO: Record<Folder, string> = {panel: 'For employees', claim: 'For employees', cover: 'For HR'};
const ALL = GROUPS.flatMap(g => g[3]);
const size = (kb: number) => kb >= 1000 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB';
const KEY = 'hrp-downloaded';
/* the list is written only by this page, as JSON of file names; nothing saved reads as null */
const readDone = (): string[] => { try { return (JSON.parse(localStorage.getItem(KEY) ?? 'null') as string[] | null) || []; } catch { return []; } };

export default function Downloads({query}: Pick<PageProps, 'query'>) {
  const [{folder: tab}, set] = useFilters<{folder: Folder | ''}>('downloads', {folder: ''}, query && {folder: GROUPS.find(g => g[0] === query.get('folder'))?.[0] || ''});
  const setTab = (folder: Folder | '') => set({folder});
  const [done, setDone] = useState(readDone);
  const mark = (file: string) => { const next = [...new Set([...done, file])]; setDone(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: lasts this visit */ } };
  const open = GROUPS.find(g => g[0] === tab);
  const files = open ? open[3].map((f): [Folder, ...DlFile] => [open[0], ...f]) : GROUPS.flatMap(g => g[3].map((f): [Folder, ...DlFile] => [g[0], ...f]));

  return <div className="dlf">
    <PageHeader crumbs={[['Downloads', '#/downloads?all=1'], [open ? open[1] : 'All files']]} title="Downloads" sub="Panel lists and forms, as PDF." />
    <div className="dlf-folders">{GROUPS.map(([k, title, sub, list]) => {
      const got = list.filter(f => done.includes(f[0])).length;
      return <button type="button" key={k} className={`dlf-folder dlf-folder--${k}`} aria-pressed={tab === k} onClick={() => setTab(tab === k ? '' : k)} title={sub}>
        <span className="dlf-who"><span className="dlf-ic" aria-hidden="true"><Icon name={ICON[k]} /></span>
          <span><b>{title}</b><small>{WHO[k]}</small></span><span className="dlf-count">{list.length}</span></span>
        <span className="dlf-latest"><b>{SUM[k]}</b>
          <small>PDF · {size(list.reduce((t, f) => t + f[3], 0))} in all{got ? ` · ${got} downloaded` : ''}</small></span>
      </button>; })}
    </div>
    <div className="dlf-files-h"><h2 className="dlf-h">{open ? open[1] : 'All files'}</h2>
      {open && <button type="button" className="cc-btn cc-btn--ghost cc-btn--sm" onClick={() => setTab('')}>Show all {ALL.length} files</button>}</div>
    <ul className="dlf-files">{files.map(([k, file, name, note, kb]) => { const got = done.includes(file);
      return <li key={file}><a className={`dlf-file dlf-file--${k}`} href={`downloads/${file}.pdf`} download={`CrescentCare ${name}.pdf`} onClick={() => mark(file)} aria-label={`Download ${name} (PDF, ${size(kb)})`}>
        <FileIcon kind="pdf" />
        <span className="dlf-file__t"><b>{name}</b><small>{note}</small></span>
        <span className="dlf-file__d">{got ? <span className="dlf-got"><Icon name="check" />Downloaded</span> : size(kb)}</span>
        <span className="dlf-file__btn" aria-hidden="true"><Icon name="download" /></span>
      </a></li>; })}
    </ul>
  </div>;
}
