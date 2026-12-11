import {useState} from 'react';
import Icon from '../components/Icon.jsx';
import {Field} from '../components/ui.jsx';
import mark from '../../assets/crescentcare-mark.png';
import {toast} from '../lib/store.js';

const POINTS = [['claim', 'Follow every claim', 'Cashless and reimbursement, from intimation to payment.'], ['users', 'Keep your people covered', 'Add, change and remove members without paperwork.'], ['heart', 'Spot workplace health patterns', 'Grouped diagnosis trends, with what to check.']];

export default function Login({onSignIn}) {
  const [f, set] = useState({code: '2001-004', email: 'hr@acmetextiles.example', pw: 'demo1234'});
  const bind = k => ({value: f[k], required: true, onChange: e => set({...f, [k]: e.target.value})});
  return (
    <div className="login">
      <section className="login-brand">
        <div className="cc-brand"><img className="cc-brand__mark" src={mark} alt="" width="38" height="38" /><div><b>CrescentCare</b><span>HR portal</span></div></div>
        <h1>Your team's health cover, clearly</h1>
        <ul>{POINTS.map(([i, t, s]) => <li key={t}><span className="login-icon"><Icon name={i} /></span><span><b>{t}</b><span>{s}</span></span></li>)}</ul>
        <p>HR sees the diagnosis on each claim, including who it is for. Bank details are never shown.</p>
      </section>
      <main className="login-body">
        <form className="login-form" onSubmit={e => { e.preventDefault(); onSignIn(); }}>
          <div><h2 className="cc-page-title">Sign in</h2><span className="cc-sub">Demo: the details are filled in. Press Sign in.</span></div>
          <Field label="Company code"><input {...bind('code')} autoComplete="off" /></Field>
          <Field label="Email"><input type="email" {...bind('email')} autoComplete="username" /></Field>
          <Field label="Password"><input type="password" {...bind('pw')} autoComplete="current-password" /></Field>
          <button className="cc-btn cc-btn--primary" type="submit">Sign in</button>
          <button className="cc-btn cc-btn--ghost" type="button" onClick={() => toast('Demo: a password reset link would be emailed to you.')}>Forgot your password?</button>
        </form>
      </main>
    </div>
  );
}
