import {useState} from 'react';
import {PageHeader, FileIcon} from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';

/* [file, name, what it is for, size in KB, who uses it] */
const GROUPS = [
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
const ICON = {panel: 'shield', claim: 'claim', cover: 'swap'};
const SUM = {panel: 'Hospital, lab and pharmacy lists', claim: 'OPD, IPD and claim intimation', cover: 'Add or delete a dependent, change a plan'};
const WHO = {panel: 'For employees', claim: 'For employees', cover: 'For HR'};
const ALL = GROUPS.flatMap(g => g[3]);
const size = kb => kb >= 1000 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB';
const KEY = 'hrp-downloaded';
const readDone = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };

export default function Downloads() {
  const [tab, setTab] = useState('');
  const [done, setDone] = useState(readDone);
  const mark = file => { const next = [...new Set([...done, file])]; setDone(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: lasts this visit */ } };
  const open = GROUPS.find(g => g[0] === tab);
  const files = open ? open[3].map(f => [open[0], ...f]) : GROUPS.flatMap(g => g[3].map(f => [g[0], ...f]));

  return <div className="dlf">
    <PageHeader title="Downloads" sub="Panel lists and forms, as PDF" />
    <h2 className="dlf-h">Folders</h2>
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
