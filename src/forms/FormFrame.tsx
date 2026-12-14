/* the frame of a request form, as in the Third Party Administration System: numbered steps across the top, a card per part */
import {useRef, type FormEvent, type ReactNode} from 'react';
import {useBlocker} from '@tanstack/react-router';
import Icon from '../components/Icon';

/* steps: [label, hint]; at: the step being filled in */
export const Stepper = ({steps, at}: {steps: [string, string][], at: number}) => <ol className="stepper" aria-label="Steps">{steps.map(([l, h], i) => {
  const k = i < at ? 'done' : i === at ? 'now' : 'todo';
  return <li key={l} className={'stepper__s stepper__s--' + k} aria-current={k === 'now' ? 'step' : undefined}>
    <span className="stepper__n">{k === 'done' ? <Icon name="check" /> : '0' + (i + 1)}</span><b>{l}</b><small>{h}</small></li>; })}</ol>;

export const Part = ({title, sub, actions, children}: {title: string, sub?: ReactNode, actions?: ReactNode, children: ReactNode}) => <section className="part">
  <div className="part__head"><div><h2>{title}</h2>{sub && <p className="cc-sub">{sub}</p>}</div>{actions}</div>
  <div className="cc-card">{children}</div>
</section>;

/* asks before leaving once something was typed; call sent() just before a form that was sent moves on */
export function useLeaveGuard() {
  const typed = useRef(false);
  useBlocker({shouldBlockFn: () => typed.current && !confirm('Discard what you entered?'), enableBeforeUnload: () => typed.current});
  return {onInput: (e: FormEvent) => { if ((e.target as HTMLInputElement).type !== 'search') typed.current = true; }, sent: () => { typed.current = false; }};
}
