import {useState} from 'react';
import {PageHeader} from '../components/ui.jsx';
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
const ALL = GROUPS.flatMap(g => g[3]);
const size = kb => kb >= 1000 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB';
const KEY = 'hrp-downloaded';
const readDone = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };

export default function Downloads() {
  const [tab, setTab] = useState('');
  const [done, setDone] = useState(readDone);
  const mark = file => { const next = [...new Set([...done, file])]; setDone(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: lasts this visit */ } };
  const groups = GROUPS.filter(g => !tab || g[0] === tab);

  return <>
    <PageHeader title="Downloads" sub="Panel lists and forms, as PDF" />
    <section className="dlc-hero" aria-label="About these files">
      <span className="dlc-hero__icon" aria-hidden="true"><Icon name="download" /></span>
      <div className="dlc-hero__text"><b>{ALL.length} files ready to download</b><span>Every file is a PDF you can print or forward to employees. Lists are updated by CrescentCare when the panel changes.</span></div>
      <dl className="dlc-hero__facts">
        <div><dt>Format</dt><dd>PDF</dd></div>
        <div><dt>Total size</dt><dd>{size(ALL.reduce((s, f) => s + f[3], 0))}</dd></div>
        <div><dt>Downloaded</dt><dd>{done.filter(f => ALL.some(a => a[0] === f)).length} of {ALL.length}</dd></div>
      </dl>
    </section>
    <div className="utabs" role="group" aria-label="Show">
      <button type="button" aria-pressed={!tab} onClick={() => setTab('')}>All files<em>{ALL.length}</em></button>
      {GROUPS.map(([k, l, , files]) => <button type="button" key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}<em>{files.length}</em></button>)}
    </div>
    {groups.map(([k, title, sub, files]) => <section className="dlc-group" key={k} aria-labelledby={'dl-' + k}>
      <div className="dlc-group__head"><span className="dlc-group__icon" aria-hidden="true"><Icon name={ICON[k]} /></span><div><h2 id={'dl-' + k}>{title}</h2><p>{sub}</p></div></div>
      <div className="dlc-grid">{files.map(([file, name, note, kb, who]) => { const got = done.includes(file);
        return <article className={`dlc-file${got ? ' is-done' : ''}`} key={file}>
          <div className="dlc-file__top">
            <span className="dlc-doc" aria-hidden="true"><span>PDF</span></span>
            <span className="dlc-who">{who}</span>
          </div>
          <h3>{name}</h3>
          <p>{note}</p>
          <div className="dlc-file__meta"><span>PDF · {size(kb)}</span>{got && <span className="dlc-got"><Icon name="check" />Downloaded</span>}</div>
          <a className={`cc-btn ${got ? 'cc-btn--secondary' : 'cc-btn--primary'} dlc-btn`} href={`downloads/${file}.pdf`} download={`CrescentCare ${name}.pdf`} onClick={() => mark(file)} aria-label={`Download ${name} (PDF, ${size(kb)})`}><Icon name="download" />{got ? 'Download again' : 'Download'}</a>
        </article>; })}</div>
    </section>)}
  </>;
}
