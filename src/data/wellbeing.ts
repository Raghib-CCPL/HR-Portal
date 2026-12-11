/* What causes the claims (ICD-10 groups) and the employee-against-family workplace signal. */
import type {Claim} from '../api/schema';
import {CLAIMS, EMP, MEMBERS, MONTHS, notifs} from './seed';
export type WbGroup = {n: string, icd: [string, string][], prog: string, tips: string[]};
export type WbIcd = {code: string, name: string, n: number, amt: number};
export type WbCause = {k: string, n: number, amt: number, m: number[], ab: Record<string, number>, icd: Record<string, WbIcd>};
export type WbSignal = {k: string, emp: number, fam: number, n: number, er: number, fr: number, ratio: number, lives: number, deps: number, fires: boolean};
import './requests'; /* its seeded notifications come first */
export const WB_GROUPS: Record<string, WbGroup> = {
  resp:{n:'Chest and breathing', icd:[['J06.9','Acute upper respiratory infection'],['J20.9','Acute bronchitis'],['J18.9','Pneumonia'],['J45.909','Asthma']],
    prog:'Winter chest-care programme', tips:['Offer a flu vaccination drive in the office before the cold months.','Check ventilation and air filters in closed work areas; keep dust and fumes low.','Run a short talk on stopping smoking and a sick-day rule so people stay home when unwell.']},
  infect:{n:'Fever and infections', icd:[['A09','Infectious gastroenteritis'],['A90','Dengue fever'],['A01.00','Typhoid fever'],['B34.9','Viral infection']],
    prog:'Safe food and water drive', tips:['Test the drinking water and clean the dispensers and tanks every month.','Check hygiene in the canteen and kitchen; put hand-washing reminders near the washrooms.','Before the monsoon, send a dengue awareness note and clear standing water around the office.']},
  digest:{n:'Stomach and gut', icd:[['K29.70','Gastritis'],['K21.9','Acid reflux (GERD)'],['K35.80','Appendicitis'],['K80.20','Gallstones']],
    prog:'Healthy canteen programme', tips:['Add lighter, less oily options to the canteen menu and cut late-night fried food at events.','Share a short note on regular meal times and acidity triggers.','Offer a stomach-health check-up day for people who often report acidity.']},
  circ:{n:'Heart and blood pressure', icd:[['I10','High blood pressure'],['I20.9','Angina'],['I25.10','Coronary artery disease']],
    prog:'Heart health programme', tips:['Hold a blood pressure and ECG screening camp during work hours.','Start a 10,000-steps team challenge and a walking break after lunch.','Move the canteen to low-salt cooking and show calories on the menu.']},
  endo:{n:'Diabetes and thyroid', icd:[['E11.9','Type 2 diabetes'],['E03.9','Underactive thyroid']],
    prog:'Sugar and thyroid screening', tips:['Run a blood sugar screening camp for everyone over 30.','Offer healthy snack choices and reduce sugary drinks in the pantry.','Share a simple guide on managing diabetes at work, including meal timing.']},
  msk:{n:'Bones, joints and back', icd:[['M54.50','Low back pain'],['M17.9','Knee arthritis'],['M51.9','Disc disorder']],
    prog:'Back and posture programme', tips:['Do an ergonomic check of chairs, desks and screen height.','Remind desk staff to stand and stretch every hour; share a 5-minute stretching video.','For floor staff, train safe lifting and give back supports where needed.']},
  gu:{n:'Kidney and urinary', icd:[['N39.0','Urinary tract infection'],['N20.0','Kidney stone']],
    prog:'Drink-more-water campaign', tips:['Put water points on each floor and encourage 8 glasses a day, especially in summer.','Share a note on early signs of urine infection and stones so people see a doctor sooner.','Keep clean washrooms and allow bathroom breaks on shop-floor shifts.']},
  preg:{n:'Pregnancy and childbirth', icd:[['O80','Normal delivery'],['O82','Delivery by C-section']],
    prog:'Maternity support programme', tips:['Share an antenatal care guide and the maternity benefit limits with expecting employees.','Encourage regular check-ups through the pregnancy to avoid emergency admissions.','Offer flexible hours or a comfortable seat and rest area in the later months.']},
  inj:{n:'Injuries and accidents', icd:[['S72.90XA','Fracture of the thigh bone'],['S52.90XA','Fracture of the forearm'],['T14.90XA','Injury, unspecified']],
    prog:'Safety and road-safety drive', tips:['Review safety rules and protective gear on the shop floor.','Run a road-safety session on helmets, seat belts and speed for people who commute by bike.','Keep walkways dry and well lit; put first-aid kits and trained first-aiders on each floor.']},
  eye:{n:'Eyes and ears', icd:[['H25.9','Cataract'],['H66.90','Ear infection']],
    prog:'Eye-care programme', tips:['Offer a free eye test day, especially for people who use screens all day.','Share the 20-20-20 rule: every 20 minutes look at something 20 feet away for 20 seconds.','Check lighting and screen glare in work areas.']},
  other:{n:'Symptoms without a clear diagnosis', icd:[['R10.9','Abdominal pain'],['R50.9','Fever'],['R51.9','Headache']],
    prog:'General check-up day', tips:['Offer an annual health check so problems are found early.','Share a simple sleep, water and screen-break guide.','Keep a quiet rest area for people who feel unwell.']}
};
export const WB_CH: Record<string, string> = {resp:'10, respiratory system', infect:'1, infectious and parasitic diseases', digest:'11, digestive system', circ:'9, circulatory system', endo:'4, endocrine and metabolic', msk:'13, musculoskeletal system', gu:'14, genitourinary system', preg:'15, pregnancy and childbirth', inj:'19, injury and poisoning', eye:'7 and 8, eye and ear', other:'18, symptoms and abnormal findings (no definite diagnosis)'};
export const wbBand = (a: number) => a <= 17 ? '0-17' : a <= 29 ? '18-29' : a <= 39 ? '30-39' : a <= 49 ? '40-49' : a <= 59 ? '50-59' : '60 and over';
export const WB_BANDS = ['0-17','18-29','30-39','40-49','50-59','60 and over'];
export const WB_BY_CARE: Record<string, [string, number][]> = {
  'Doctor visits and medicines': [['resp',30],['infect',22],['digest',14],['msk',10],['circ',6],['endo',6],['other',8],['gu',4]],
  'Hospital stays': [['digest',20],['infect',14],['resp',10],['circ',14],['msk',14],['gu',12],['endo',6],['eye',4],['inj',6]],
  'Day-care procedures': [['eye',20],['digest',20],['gu',20],['msk',20],['circ',10],['endo',10]],
  'Births': [['preg',1]], 'Other maternity care': [['preg',1]], 'Accidents': [['inj',1]]};
export const wbHash = (s: string) => { let x = 7; for (const ch of s) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
export function wbDx(c: Claim): NonNullable<Claim["wb"]> {
  if (c.wb) return c.wb;
  const opts = WB_BY_CARE[c.care] || WB_BY_CARE['Hospital stays'], tot = opts.reduce((s, o) => s + o[1], 0), h = wbHash(c.no);
  if (c.rel === 'Self' && opts.length > 1 && (h >>> 3) % 100 < 38) { const rl = WB_GROUPS.resp.icd, ri = (h >>> 7) % rl.length; return c.wb = {g:'resp', code:rl[ri][0], name:rl[ri][1]}; }
  let r = h % tot, g = opts[0][0]; for (const [k, w] of opts) { if (r < w) { g = k; break; } r -= w; }
  const list = WB_GROUPS[g].icd, i = g === 'preg' ? (c.care === 'Births' && (h >>> 5) % 100 < 60 ? 0 : 1) : (h >>> 7) % list.length;
  return c.wb = {g, code: list[i][0], name: list[i][1]};
}
export const wb = {sel:''};
export function wbData(): WbCause[] {
  const G: Record<string, WbCause> = {};
  CLAIMS.forEach(c => { const d = wbDx(c), x = G[d.g] || (G[d.g] = {k:d.g, n:0, amt:0, m:Array(MONTHS.length).fill(0), ab:{}, icd:{}}); x.n++; x.amt += c.appr; x.m[c.m]++; const ab = wbBand(c.age); x.ab[ab] = (x.ab[ab] || 0) + 1; const e = x.icd[d.code] || (x.icd[d.code] = {code:d.code, name:d.name, n:0, amt:0}); e.n++; e.amt += c.appr; });
  return Object.values(G);
}
/* Workplace signal: claims per 100 employees against claims per 100 family members, for each cause.
   It fires when employees run at least WB_RATIO times the family rate and the cause has at least WB_FLOOR claims. Maternity and unclear symptoms are never compared. */
export const WB_FLOOR = 5, WB_RATIO = 2, WB_SKIP: string[] = ['preg', 'other'];
export function wbSignals(): WbSignal[] {
  const lives = Math.max(1, EMP.length), deps = Math.max(1, MEMBERS.length - EMP.length), G: Record<string, {k: string, emp: number, fam: number}> = {};
  CLAIMS.forEach(c => { const g = wbDx(c).g, x = G[g] || (G[g] = {k:g, emp:0, fam:0}); if (c.rel === 'Self') x.emp++; else x.fam++; });
  return Object.values(G).map(x => { const n = x.emp + x.fam, er = x.emp / lives * 100, fr = x.fam / deps * 100, ratio = fr ? er / fr : Infinity;
    return {...x, n, er, fr, ratio, lives, deps, fires: !WB_SKIP.includes(x.k) && n >= WB_FLOOR && ratio >= WB_RATIO}; });
}
export const wbHits = () => wbSignals().filter(x => x.fires).sort((a, b) => (b.ratio === a.ratio ? b.n - a.n : b.ratio - a.ratio));
export const wbAttn = (): [string, string, string, number, string][] => { const h = wbHits(); return h.length ? [['attention', 'Workplace health pattern worth checking', `${WB_GROUPS[h[0].k].n}: employees' claims run well above their families'`, h.length, '#/wellbeing']] : []; };
export const MFULL_W = ['April','May','June','July','August','September','October','November','December'];
{ const top = wbHits()[0]; if (top) notifs.unshift({t: `A pattern worth checking: ${WB_GROUPS[top.k].n.toLowerCase()} claims are higher among employees than their families`, go: '#/wellbeing', read: false}); }
