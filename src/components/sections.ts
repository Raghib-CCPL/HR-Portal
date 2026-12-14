/* The tabs across the top, and each section's own side menu. A menu entry is a saved view of that section:
   its address carries the filters, and `on` says whether the filters in use now are that view. */
import {POL} from '../data/seed';
import {EN_ST, BR_ST} from '../data/requests';

export const TABS: [id: string, label: string][] = [
  ['overview', 'Dashboard'], ['insured', 'Employees'], ['claims', 'Claims'], ['requests', 'Requests'],
  ['policy', 'Policy and benefits'], ['wellbeing', 'Wellbeing'], ['reports', 'Reports'], ['downloads', 'Downloads'],
];

type F = Record<string, unknown>;
export type MenuItem = {label: string, icon: string, href: string, on?: (f: F) => boolean};
export type Menu = {title: string, groups: [string, MenuItem[]][]};

const is = (want: F) => (f: F) => Object.entries(want).every(([k, v]) => (f[k] ?? '') === v);
const claim = (label: string, icon: string, st: string, type = ''): MenuItem =>
  ({label, icon, href: '#/claims?' + (st ? 'st=' + st : type ? 'type=' + type : 'all=1'), on: is({st, type})});

const REQ_ICON: Record<string, string> = {
  'Sent': 'mail', 'Under review': 'hourglass', 'Information needed': 'alert', 'Endorsed': 'checkCircle', 'Rejected': 'crossCircle', 'Withdrawn': 'trash',
  'Sent to insurer': 'mail', 'Documents required': 'file', 'Approved': 'checkCircle', 'Decided': 'check',
};

/* f: the filters the section is showing now */
export function menuOf(section: string, f: F): Menu | null {
  switch (section) {
    case 'insured': return {title: 'Employees', groups: [
      ['Employees', [
        {label: 'All employees', icon: 'users', href: '#/insured?all=1', on: is({show: 'all', pol: '', plan: ''})},
        {label: 'Near their yearly limit', icon: 'alert', href: '#/insured?near=1', on: is({show: 'near'})},
        {label: 'Add employee', icon: 'userPlus', href: '#/new-endorsement?type=add'}]],
      ['By policy', POL.map((p): MenuItem => ({label: p.short, icon: 'shield', href: '#/insured?pol=' + p.id, on: is({show: 'all', pol: p.id, plan: ''})}))],
      ['By plan', ['A', 'B', 'C'].map((p): MenuItem => ({label: 'Plan ' + p, icon: 'layers', href: '#/insured?plan=' + p, on: is({show: 'all', pol: '', plan: p})}))],
    ]};
    case 'claims': return {title: 'Claims', groups: [
      ['Claims', [claim('All claims', 'grid', '')]],
      ['By status', [claim('Being processed', 'hourglass', 'moving'), claim('Documents pending', 'file', 'Documents pending'), claim('Approved, not paid', 'checkCircle', 'Approved'), claim('Paid', 'money', 'Paid'), claim('Rejected', 'crossCircle', 'Rejected')]],
      ['By type', [claim('Pre-auth (cashless)', 'building', '', 'Pre-auth'), claim('Reimbursement', 'swap', '', 'Reimbursement')]],
    ]};
    case 'requests': {
      const sec = f.sec === 'benefit' ? 'benefit' : 'endorse';
      return {title: 'Requests', groups: [
        ['Requests', [
          {label: 'Endorsements', icon: 'grid', href: '#/requests?sec=endorse', on: is({sec: 'endorse', st: ''})},
          {label: 'Claim revisions', icon: 'claim', href: '#/requests?sec=benefit', on: is({sec: 'benefit', st: ''})}]],
        ['Start a request', [
          {label: 'New endorsement', icon: 'filePlus', href: '#/new-endorsement'},
          {label: 'New claim revision', icon: 'filePlus', href: '#/new-revision'}]],
        [sec === 'endorse' ? 'Endorsements by status' : 'Revisions by status', Object.keys(sec === 'endorse' ? EN_ST : BR_ST)
          .map((st): MenuItem => ({label: st, icon: REQ_ICON[st] || 'file', href: `#/requests?sec=${sec}&st=${st}`, on: is({sec, st})}))],
      ]};
    }
    case 'policy': return {title: 'Policies', groups: [
      ['Policies', POL.map((p): MenuItem => ({label: p.short, icon: 'shield', href: `#/policy?pol=${p.id}&plan=${f.plan || 'B'}`, on: is({pol: p.id})}))],
      ['Plans', ['A', 'B', 'C'].map((pl): MenuItem => ({label: 'Plan ' + pl, icon: 'layers', href: `#/policy?pol=${f.pol || 'fam'}&plan=${pl}`, on: is({plan: pl})}))],
    ]};
    case 'downloads': return {title: 'Downloads', groups: [
      ['Files', [{label: 'All files', icon: 'grid', href: '#/downloads?all=1', on: is({folder: ''})}]],
      ['Folders', [['panel', 'Panel lists', 'shield'], ['claim', 'Claim forms', 'claim'], ['cover', 'Changes to cover', 'swap']]
        .map(([folder, label, icon]): MenuItem => ({label, icon, href: '#/downloads?folder=' + folder, on: is({folder})}))],
    ]};
    default: return null;
  }
}
