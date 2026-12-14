import {useState, type ChangeEvent} from 'react';
import Icon from '../components/Icon';
import mark from '../../assets/crescentcare-mark.png';
import {toast, useDemo} from '../lib/store';

/* sign-in, look 4 (2026-12-11), in the TPA look since 2026-12-14: light split; a faint large logo, the headline, the three points as small cards and the privacy note as a card */
const POINTS: [string, string, string, string][] = [['claim', 'blue', 'Every claim', 'Cashless and reimbursement, intimation to payment'], ['users', 'teal', 'Every member', 'Add, change and remove without paperwork'], ['heart', 'green', 'Health patterns', 'Grouped diagnosis trends, with what to check']];
const COMPANIES: Record<string, string> = {'2001-004': 'Acme Textiles'}; // demo: the company a code belongs to

type Fields = {code: string, email: string, pw: string};

export default function Login({onSignIn}: {onSignIn: () => void}) {
  const demoOn = useDemo();
  const [f, set] = useState<Fields>({code: '2001-004', email: 'hr@acmetextiles.example', pw: 'demo1234'});
  const [show, setShow] = useState(false);
  const bind = (k: keyof Fields) => ({id: 'lg-' + k, value: f[k], required: true, onChange: (e: ChangeEvent<HTMLInputElement>) => set({...f, [k]: e.target.value})});
  const company = COMPANIES[f.code.trim()];
  return (
    <div className="login">
      <div className="cc-strip login-top" aria-hidden="true"><i /><i /><i /></div>
      <section className="login-brand">
        <img className="login-wm" src={mark} alt="" />
        <div className="cc-brand"><img className="cc-brand__mark" src={mark} alt="" width="38" height="38" /><div><b>CrescentCare</b><span>HR portal</span></div></div>
        <div className="login-lead">
          <h1>Your team's health cover, clearly.</h1>
          <p>One place for HR to follow claims, manage who is covered and understand workplace health.</p>
        </div>
        <ul className="login-points">{POINTS.map(([i, tone, t, s]) => <li key={t}><span className={`login-pi login-pi--${tone}`}><Icon name={i} /></span><b>{t}</b><span>{s}</span></li>)}</ul>
        <p className="login-note"><Icon name="shield" /><span>HR sees the diagnosis on each claim, including who it is for. <b>Bank details are never shown.</b></span></p>
      </section>
      <main className="login-body">
        <form className="login-form" onSubmit={e => { e.preventDefault(); onSignIn(); }}>
          <div><h2 className="cc-page-title">Sign in</h2><span className="cc-sub">{demoOn ? 'Demo: the details are filled in. Press Sign in.' : 'Use the details from your welcome email.'}</span></div>
          <div className="lg-f"><label htmlFor="lg-code">Company code</label>
            <span className="lg-in"><Icon name="building" /><input {...bind('code')} autoComplete="off" aria-describedby={company ? 'lg-co' : undefined} />
              {company && <span className="lg-co" id="lg-co"><Icon name="check" />{company}</span>}</span></div>
          <div className="lg-f"><label htmlFor="lg-email">Email</label>
            <span className="lg-in"><Icon name="mail" /><input type="email" {...bind('email')} autoComplete="username" /></span></div>
          <div className="lg-f"><label htmlFor="lg-pw">Password</label>
            <span className="lg-in"><Icon name="lock" /><input type={show ? 'text' : 'password'} {...bind('pw')} autoComplete="current-password" />
              <button type="button" className="lg-eye" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}><Icon name={show ? 'eyeOff' : 'eye'} /></button></span></div>
          <button className="lg-forgot" type="button" onClick={() => toast('Demo: a password reset link would be emailed to you.')}>Forgot password?</button>
          <button className="cc-btn cc-btn--primary lg-go" type="submit">Sign in<Icon name="arrowRight" /></button>
        </form>
        <p className="login-foot">© 2026 Crescent Care Pvt Ltd</p>
      </main>
    </div>
  );
}
