import {Card, PageHeader} from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';

const GROUPS = [
  ['Panel lists', 'Where employees can be treated without paying upfront', [
    ['hospital-panel-list', 'Hospital panel list', 'Hospitals that admit employees on a pre-auth'], ['lab-panel-list', 'Lab panel list', 'Labs that accept the CrescentCare health card'], ['pharmacy-panel-list', 'Pharmacy panel list', 'Pharmacies that accept the CrescentCare health card']]],
  ['Claim forms', 'For employees to fill in when they claim', [
    ['opd-claim-form', 'OPD claim form', 'Doctor visits, medicines and lab tests, claimed back'], ['ipd-claim-form', 'IPD claim form', 'Hospital stays the employee paid for, claimed back'], ['claim-intimation-form', 'Claim intimation form', 'To tell us about a planned or emergency admission']]],
  ['Changes to cover', 'For HR to send us when a family or grade changes', [
    ['add-dependent-form', 'Add dependent form', 'Add a spouse, child or parent'], ['delete-dependent-form', 'Delete dependent form', 'Remove a dependent from the policy'], ['change-of-plan-form', 'Change of plan form', 'Move an employee to another plan after a grade change']]],
];

export default function Downloads() {
  return <>
    <PageHeader title="Downloads" sub="Panel lists and forms, as PDF" />
    <div className="dl-grid">{GROUPS.map(([title, sub, files]) => <Card key={title} title={title} sub={sub}>
      <div className="dl-list">{files.map(([file, name, note]) => <div className="dl-row" key={file}>
        <span className="dlicon" aria-hidden="true"><Icon name="file" /></span>
        <span className="cc-item__text"><span className="cc-item__title">{name}</span><span className="cc-sub">{note} · PDF</span></span>
        <a className="cc-btn cc-btn--secondary cc-btn--sm" href={`downloads/${file}.pdf`} download={`CrescentCare ${name}.pdf`} aria-label={`Download ${name} (PDF)`}>Download</a>
      </div>)}</div>
    </Card>)}</div>
  </>;
}
